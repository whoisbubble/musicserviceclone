import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { after, NextRequest, NextResponse } from 'next/server';
import {
  type Job,
  type Source,
  archivePath,
  pending,
  readJob,
  runArchiveQueue,
  saveJob,
} from './archiveQueue';
import { disposition } from './audioSource';
import { sameOrigin } from './requestOrigin';
import type { Track } from './types';

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function wakeWorker() {
  after(async () => {
    await runArchiveQueue();
  });
}

export async function archivePost(request: NextRequest, kind: Source['kind']) {
  if (!sameOrigin(request)) return error('Недопустимый источник запроса', 403);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return error('Некорректный запрос', 400);
  let job: Job;
  try {
    if (body.jobId) {
      const existing = await readJob(String(body.jobId));
      if (!existing || existing.source.kind !== kind) return error('Задание не найдено', 404);
      job = existing;
      if (pending(job)) {
        wakeWorker();
        return NextResponse.json({ jobId: job.id }, { status: 202 });
      }
      if (job.status === 'ready' && !(body.retryFailed === true && job.failed)) {
        return NextResponse.json({ jobId: job.id });
      }
      if (job.status === 'ready') {
        job.previous = { progress: job.progress, failed: job.failed, previews: job.previews };
      }
      job.status = 'queued';
      job.error = undefined;
    } else {
      let source: Source;
      if (kind === 'playlist' && /^[1-9]\d{0,8}$/.test(String(body.id)))
        source = { kind, id: String(body.id) };
      else if (kind === 'chart' && ['month', 'week'].includes(body.period))
        source = { kind, period: body.period };
      else if (
        kind === 'collection' &&
        Array.isArray(body.tracks) &&
        body.tracks.length > 0 &&
        body.tracks.length <= 500 &&
        body.tracks.every(
          (t: Track) =>
            t &&
            typeof t.title === 'string' &&
            typeof t.artist === 'string' &&
            Array.isArray(t.audios) &&
            t.audios.every(
              (a) =>
                a && typeof a.audio_id === 'string' && /^[a-zA-Z0-9-]{1,100}$/.test(a.audio_id),
            ),
        )
      )
        source = { kind, tracks: body.tracks };
      else return error('Некорректные параметры подборки', 400);
      job = {
        id: randomUUID(),
        source,
        title:
          kind === 'chart'
            ? 'Топ 100'
            : kind === 'collection'
              ? 'Моя коллекция'
              : `Плейлист ${body.id}`,
        status: 'queued',
        progress: 0,
        total: 0,
        failed: 0,
        updatedAt: Date.now(),
      };
    }
    await saveJob(job);
  } catch {
    return error('Не удалось сохранить задание. Проверьте свободное место и права записи.', 503);
  }
  wakeWorker();
  return NextResponse.json({ jobId: job.id }, { status: 202 });
}

export function parseRange(range: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

async function serveZip(request: NextRequest, job: Job) {
  const file = await fs.open(archivePath(job.id), 'r');
  try {
    const stat = await file.stat();
    const size = stat.size;
    const etag = `"${job.id}-${size}-${stat.mtimeMs}"`;
    const validator = request.headers.get('if-range');
    const range = (!validator || validator === etag) && request.headers.get('range');
    const bounds = range ? parseRange(range, size) : { start: 0, end: size - 1 };
    if (!bounds) {
      await file.close();
      return new NextResponse(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${size}` },
      });
    }
    const { start, end } = bounds;
    const headers = new Headers({
      'Content-Type': 'application/zip',
      'Content-Length': String(end - start + 1),
      'Content-Disposition': disposition(job.title, '.zip'),
      'Cache-Control': 'private, no-store',
      'Accept-Ranges': 'bytes',
      ETag: etag,
    });
    if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    if (request.method === 'HEAD') await file.close();
    const body =
      request.method === 'HEAD'
        ? null
        : (Readable.toWeb(file.createReadStream({ start, end }), {
            strategy: { highWaterMark: 256 * 1024, size: (chunk: Buffer) => chunk.byteLength },
          }) as ReadableStream);
    return new NextResponse(body, { status: range ? 206 : 200, headers });
  } catch (cause) {
    await file.close();
    throw cause;
  }
}

export async function archiveGet(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const job = await readJob(params.get('jobId') || '');
    if (!job) return error('Задание не найдено', 404);
    if (params.get('action') === 'status') {
      if (job.status === 'ready' && !(await fs.stat(archivePath(job.id))).size)
        return error('Архив повреждён.', 410);
      if (pending(job)) wakeWorker();
      return NextResponse.json(
        {
          status: job.status,
          progress: job.progress,
          total: job.total,
          sourceTotal: job.sourceTotal,
          failed: job.failed,
          previews: job.previews?.length || 0,
          error: job.error,
          title: job.title,
        },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (job.status !== 'ready') return error('Архив ещё не готов', 409);
    return await serveZip(request, job);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT')
      return error('Архив удалён. Создайте новый.', 410);
    return error('Не удалось прочитать архив. Повторите попытку.', 503);
  }
}
