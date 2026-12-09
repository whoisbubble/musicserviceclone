import fs from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import AdmZip from 'adm-zip';
import { after, NextRequest, NextResponse } from 'next/server';
import type { Track, ChartItem } from './types';

type Source =
  | { kind: 'playlist'; id: string }
  | { kind: 'chart'; period: 'month' | 'week' }
  | { kind: 'collection'; tracks: Track[] };
type Job = {
  id: string;
  source: Source;
  title: string;
  status: 'starting' | 'downloading' | 'zipping' | 'ready' | 'error';
  progress: number;
  total: number;
  failed: number;
  previews?: string[];
  sourceTotal?: number;
  error?: string;
  updatedAt: number;
  tracks?: Track[];
};
const root = path.resolve(
  process.env.PLAYLIST_DATA_DIR || path.join(process.cwd(), 'data'),
  'archives',
);
const api = 'https://muzvizor.com/api/v1/';
const uuid = /^[a-f0-9-]{36}$/i;
function headers() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(process.env.MUZVIZOR_TOKEN ? { Authorization: `Token ${process.env.MUZVIZOR_TOKEN}` } : {}),
  };
}
const folder = (id: string) => path.join(root, id);
async function save(job: Job) {
  job.updatedAt = Date.now();
  const file = path.join(folder(job.id), 'job.json');
  await fs.writeFile(file + '.tmp', JSON.stringify(job));
  await fs.rename(file + '.tmp', file);
}
async function read(id: string): Promise<Job | null> {
  if (!uuid.test(id)) return null;
  try {
    return JSON.parse(await fs.readFile(path.join(folder(id), 'job.json'), 'utf8'));
  } catch {
    return null;
  }
}
async function getJson(endpoint: string) {
  const response = await fetch(api + endpoint, {
    headers: headers(),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Источник вернул ${response.status}`);
  return response.json();
}
async function run(job: Job) {
  // Cross-process lease. Stale leases recover after a server crash.
  const lock = path.join(root, 'worker.lock');
  try {
    const stat = await fs.stat(lock);
    if (Date.now() - stat.mtimeMs > 180000) await fs.unlink(lock);
  } catch {}
  let lease;
  try {
    lease = await fs.open(lock, 'wx');
  } catch {
    job.status = 'error';
    job.error = 'Сейчас собирается другой архив. Нажмите «Продолжить» позже.';
    await save(job);
    return;
  }
  try {
    job.status = 'starting';
    job.error = undefined;
    job.failed = 0;
    await save(job);
    if (!job.tracks) {
      if (job.source.kind === 'playlist') {
        let data = await getJson(`playlists/${job.source.id}/`);
        if (Number(data.count) > Number(data.tracks?.length || 0))
          data = await getJson(
            `playlists/${job.source.id}/?limit=${Math.min(Number(data.count), 5000)}`,
          );
        job.sourceTotal = Number(data.count) || 0;
        job.tracks = data.tracks;
        job.title = data.title || job.title;
      } else if (job.source.kind === 'chart') {
        const data = await getJson(`chart/?model=tracks&period=${job.source.period}&limit=100`);
        job.tracks = (Array.isArray(data) ? data : data.results || []).map(
          (item: ChartItem) => item.track,
        );
      } else job.tracks = job.source.tracks;
    }
    if (!job.tracks?.length) throw new Error('В подборке нет доступных треков.');
    const audioDir = path.join(folder(job.id), 'audio');
    await fs.mkdir(audioDir, { recursive: true });
    job.total = job.tracks.length;
    job.progress = 0;
    job.status = 'downloading';
    await save(job);
    const failures: string[] = [];
    for (let i = 0; i < job.tracks.length; i++) {
      const track = job.tracks[i];
      const file = path.join(
        audioDir,
        `${String(i + 1).padStart(3, '0')} - ${`${track.artist} - ${track.title}`.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 120)}.mp3`,
      );
      try {
        try {
          const stat = await fs.stat(file);
          if (stat.size > 0) {
            job.progress++;
            await save(job);
            continue;
          }
        } catch {}
        const audioId = track.audios?.[0]?.audio_id;
        if (!audioId) throw new Error('Нет аудио');
        const response = await fetch(`${api}audios/${encodeURIComponent(audioId)}/play/`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ audio_id: audioId }),
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (data.is_cropped) job.previews = [...new Set([...(job.previews || []), track.id])];
        if (typeof data.url !== 'string') throw new Error('Нет ссылки');
        const url = new URL(data.url, 'https://muzvizor.com');
        if (url.protocol !== 'https:') throw new Error('Неподдерживаемая ссылка');
        // Never forward the API token to a storage/CDN URL.
        const stream = await fetch(url, {
          headers: url.origin === 'https://muzvizor.com' ? headers() : {},
          signal: AbortSignal.timeout(60000),
        });
        if (!stream.ok || !stream.body) throw new Error(`HTTP ${stream.status}`);
        await pipeline(
          Readable.fromWeb(stream.body as import('node:stream/web').ReadableStream),
          createWriteStream(file + '.part'),
        );
        await fs.rename(file + '.part', file);
      } catch (error) {
        job.failed++;
        failures.push(
          `${track.artist} - ${track.title}: ${error instanceof Error ? error.message : 'Ошибка'}`,
        );
        await fs.unlink(file + '.part').catch(() => undefined);
      }
      job.progress++;
      await save(job);
      const now = new Date();
      await fs.utimes(lock, now, now);
    }
    if (job.failed === job.total)
      throw new Error('Источник не отдал ни одного трека. Проверьте доступ к аудио и повторите.');
    job.status = 'zipping';
    await save(job);
    const zip = new AdmZip();
    zip.addLocalFolder(audioDir);
    if (job.sourceTotal && job.sourceTotal > job.total)
      zip.addFile(
        'INCOMPLETE.txt',
        Buffer.from(
          `Источник предоставил ${job.total} из ${job.sourceTotal} треков. Для полной подборки проверьте доступ к API.`,
          'utf8',
        ),
      );
    if (job.previews?.length)
      zip.addFile(
        'PREVIEWS.txt',
        Buffer.from(
          'Источник отдал сокращённые версии. Для полных треков настройте действующий MUZVIZOR_TOKEN.\n' +
            job.tracks
              .filter((t) => job.previews?.includes(t.id))
              .map((t) => `${t.artist} - ${t.title}`)
              .join('\n'),
          'utf8',
        ),
      );
    if (failures.length) zip.addFile('FAILED.txt', Buffer.from(failures.join('\n'), 'utf8'));
    await new Promise<void>((resolve, reject) =>
      zip.writeZip(path.join(folder(job.id), 'archive.zip'), (error) =>
        error ? reject(error) : resolve(),
      ),
    );
    job.status = 'ready';
    await save(job);
  } catch (error) {
    job.status = 'error';
    job.error = error instanceof Error ? error.message : 'Ошибка сборки';
    await save(job);
  } finally {
    await lease.close();
    await fs.unlink(lock).catch(() => undefined);
  }
}
export async function archivePost(request: NextRequest, kind: Source['kind']) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin)
    return NextResponse.json({ error: 'Недопустимый источник запроса' }, { status: 403 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 });
  }
  let job: Job;
  if (body.jobId) {
    const existing = await read(String(body.jobId));
    if (!existing) return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
    job = existing;
    if (job.status === 'ready' || (job.status !== 'error' && Date.now() - job.updatedAt < 180000))
      return NextResponse.json({ jobId: job.id });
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
          typeof t.title === 'string' &&
          typeof t.artist === 'string' &&
          t.audios?.every(
            (a) => typeof a.audio_id === 'string' && /^[a-zA-Z0-9-]+$/.test(a.audio_id),
          ),
      )
    )
      source = { kind, tracks: body.tracks };
    else return NextResponse.json({ error: 'Некорректные параметры подборки' }, { status: 400 });
    job = {
      id: randomUUID(),
      source,
      title:
        kind === 'chart'
          ? 'Топ 100'
          : kind === 'collection'
            ? 'Моя коллекция'
            : `Плейлист ${body.id}`,
      status: 'starting',
      progress: 0,
      total: 0,
      failed: 0,
      updatedAt: Date.now(),
    };
    await fs.mkdir(folder(job.id), { recursive: true });
    await save(job);
  }
  after(() => run(job));
  return NextResponse.json({ jobId: job.id }, { status: 202 });
}
export async function archiveGet(request: NextRequest) {
  const job = await read(request.nextUrl.searchParams.get('jobId') || '');
  if (!job) return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
  if (request.nextUrl.searchParams.get('action') === 'status') {
    const interrupted =
      !['ready', 'error'].includes(job.status) && Date.now() - job.updatedAt > 180000;
    return NextResponse.json({
      status: interrupted ? 'error' : job.status,
      progress: job.progress,
      total: job.total,
      sourceTotal: job.sourceTotal,
      failed: job.failed,
      previews: job.previews?.length || 0,
      error: interrupted ? 'Сборка прервалась. Продолжите с сохранённого места.' : job.error,
      title: job.title,
    });
  }
  if (job.status !== 'ready')
    return NextResponse.json({ error: 'Архив ещё не готов' }, { status: 409 });
  const zipPath = path.join(folder(job.id), 'archive.zip');
  try {
    const stat = await fs.stat(zipPath);
    return new NextResponse(Readable.toWeb(createReadStream(zipPath)) as ReadableStream, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Length': String(stat.size),
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(job.title)}.zip`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Архив удалён. Создайте новый.' }, { status: 410 });
  }
}
