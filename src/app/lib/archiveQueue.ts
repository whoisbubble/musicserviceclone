import fs from 'node:fs/promises';
import path from 'node:path';
import type { Track, ChartItem } from './types';
import { SourceError, getSourceJson, withRetries } from './audioSource';
import { type ArchiveFile, downloadAudio, fileSize, writeZip } from './archiveFiles';
import { retryFileOperation, writeJsonAtomic } from './storage';

export type Source =
  | { kind: 'playlist'; id: string }
  | { kind: 'chart'; period: 'month' | 'week' }
  | { kind: 'collection'; tracks: Track[] };
export type Job = {
  id: string;
  source: Source;
  title: string;
  status: 'queued' | 'starting' | 'downloading' | 'zipping' | 'ready' | 'error';
  progress: number;
  total: number;
  failed: number;
  previews?: string[];
  sourceTotal?: number;
  error?: string;
  updatedAt: number;
  tracks?: Track[];
  previous?: Pick<Job, 'failed' | 'progress' | 'previews'>;
};
const worker = globalThis as typeof globalThis & {
  archiveWorker?: Promise<void>;
  archiveRequested?: boolean;
  archiveUnsaved?: Map<string, Job>;
  archiveLockPendingRelease?: boolean;
};
const unsaved = (worker.archiveUnsaved ??= new Map<string, Job>());
const root = path.resolve(
  process.env.PLAYLIST_DATA_DIR || path.join(process.cwd(), 'data'),
  'archives',
);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const folder = (id: string) => path.join(root, id);
export const archivePath = (id: string) => path.join(folder(id), 'archive.zip');
export const pending = (job: Job) => job.status !== 'ready' && job.status !== 'error';

export async function saveJob(job: Job) {
  job.updatedAt = Date.now();
  await fs.mkdir(folder(job.id), { recursive: true });
  await writeJsonAtomic(path.join(folder(job.id), 'job.json'), job);
  unsaved.delete(job.id);
}
export async function readJob(id: string): Promise<Job | null> {
  if (!uuid.test(id)) return null;
  if (unsaved.has(id)) return { ...unsaved.get(id)! };
  try {
    const job = JSON.parse(await fs.readFile(path.join(folder(id), 'job.json'), 'utf8'));
    return job.id === id ? job : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function resolveTracks(job: Job) {
  if (job.tracks?.length) return job.tracks;
  const source = job.source;
  if (source.kind === 'playlist') {
    const endpoint = `playlists/${source.id}/`;
    let data = await withRetries(() => getSourceJson(endpoint));
    const total = Number(data.count) || 0;
    if (total > Number(data.tracks?.length || 0))
      data = await withRetries(() => getSourceJson(`${endpoint}?limit=${Math.min(total, 5000)}`));
    job.sourceTotal = Math.max(total, Number(data.count) || 0);
    job.title = data.title || job.title;
    return data.tracks as Track[];
  }
  if (source.kind === 'chart') {
    const data = await withRetries(() =>
      getSourceJson(`chart/?model=tracks&period=${source.period}&limit=100`),
    );
    return (Array.isArray(data) ? data : data.results || []).map(
      (item: ChartItem) => item.track,
    ) as Track[];
  }
  return source.tracks;
}

function jobError(error: unknown) {
  if (error instanceof SourceError) return error.message;
  switch ((error as NodeJS.ErrnoException)?.code) {
    case 'ENOSPC':
      return 'На диске нет места. Освободите место и продолжите сборку.';
    case 'EBUSY':
    case 'EPERM':
    case 'EACCES':
      return 'Файл занят или закрыт для записи. Закройте его и продолжите сборку.';
    default:
      return 'Сбой загрузки или записи файла. Продолжите сборку с сохранённого места.';
  }
}

async function run(job: Job) {
  try {
    job.status = 'starting';
    job.error = undefined;
    job.failed = 0;
    await saveJob(job);
    job.tracks = await resolveTracks(job);
    if (!job.tracks?.length) throw new SourceError(404, 'В подборке нет доступных треков.');
    const audioDir = path.join(folder(job.id), 'audio');
    await fs.mkdir(audioDir, { recursive: true });
    job.total = job.tracks.length;
    job.progress = 0;
    job.status = 'downloading';
    await saveJob(job);
    const files: ArchiveFile[] = [];
    const failures: string[] = [];
    const previews = new Set(job.previews);
    let lastFailure = '';
    for (const [i, track] of job.tracks.entries()) {
      const index = String(i + 1).padStart(3, '0');
      const label = `${track.artist} - ${track.title}`;
      const clean = label.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
      const legacy = path.join(audioDir, `${index} - ${clean.slice(0, 120)}.mp3`);
      let file = path.join(audioDir, index + '.mp3');
      try {
        if (!(await fileSize(file))) {
          // Reuse completed tracks from the previous desktop version.
          if (Buffer.byteLength(path.basename(legacy)) <= 255 && (await fileSize(legacy))) {
            file = legacy;
          } else {
            const audioId = track.audios?.[0]?.audio_id;
            if (!audioId) throw new SourceError(404, 'Нет доступной версии аудио.');
            if (await downloadAudio(audioId, file)) previews.add(track.id);
            else previews.delete(track.id);
            job.previews = Array.from(previews);
          }
        }
        let name = Array.from(clean).slice(0, 120).join('');
        while (Buffer.byteLength(name) > 236) name = Array.from(name).slice(0, -1).join('');
        files.push({ path: file, name: `${index} - ${name}.mp3` });
      } catch (error) {
        if (
          ['ENOSPC', 'EPERM', 'EACCES', 'EBUSY', 'EROFS'].includes(
            (error as NodeJS.ErrnoException)?.code || '',
          )
        )
          throw error;
        job.failed++;
        lastFailure = jobError(error);
        failures.push(`${label}: ${lastFailure}`);
      }
      job.progress++;
      await saveJob(job);
    }
    if (!files.length)
      throw new SourceError(502, lastFailure || 'Источник не отдал ни одного трека.');
    job.status = 'zipping';
    await saveJob(job);
    const notes: Record<string, string> = {};
    if (job.sourceTotal && job.sourceTotal > job.total)
      notes['INCOMPLETE.txt'] =
        `Источник предоставил ${job.total} из ${job.sourceTotal} треков. Для полной подборки проверьте доступ к API.`;
    if (previews.size)
      notes['PREVIEWS.txt'] =
        'Источник отдал сокращённые версии. Для полных треков проверьте доступ к аудио.\n' +
        job.tracks
          .filter((t) => previews.has(t.id))
          .map((t) => `${t.artist} - ${t.title}`)
          .join('\n');
    if (failures.length) notes['FAILED.txt'] = failures.join('\n');
    await writeZip(archivePath(job.id), files, notes);
    job.status = 'ready';
    job.previous = undefined;
    await saveJob(job);
  } catch (error) {
    if (job.previous) {
      Object.assign(job, job.previous);
      job.previous = undefined;
      job.status = 'ready';
      job.error = 'Обновление не удалось. Доступен предыдущий архив. ' + jobError(error);
    } else if (job.status !== 'ready') {
      job.status = 'error';
      job.error = jobError(error);
    }
    await saveJob(job);
  }
}

// One worker for the web process and any other local process sharing this directory.
// An active long stream is not a stale lock. Check the owner, not the age of the track.
async function lease() {
  const file = path.join(root, 'worker.lock');
  try {
    const stat = await fs.stat(file);
    const pid = Number(await fs.readFile(file, 'utf8'));
    if (pid === process.pid && worker.archiveLockPendingRelease) {
      // The preceding worker finished, but Windows refused to release its lock.
    } else if (Number.isSafeInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        return;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ESRCH') return;
      }
    } else if (Date.now() - stat.mtimeMs < 180000) return;
    await retryFileOperation(() => fs.unlink(file));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  try {
    await fs.writeFile(file, String(process.pid), { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return;
    throw error;
  }
  worker.archiveLockPendingRelease = false;
  return async () => {
    worker.archiveLockPendingRelease = true;
    await retryFileOperation(async () => {
      if ((await fs.readFile(file, 'utf8')) === String(process.pid)) await fs.unlink(file);
    });
    worker.archiveLockPendingRelease = false;
  };
}

async function drain() {
  await fs.mkdir(root, { recursive: true });
  const release = await lease();
  if (!release) return;
  try {
    for (;;) {
      const jobs: Job[] = [];
      for (const id of await fs.readdir(root)) {
        try {
          const job = await readJob(id);
          if (job && pending(job)) jobs.push(job);
        } catch {
          console.warn('Cannot read archive job', id);
        }
      }
      if (!jobs.length) return;
      jobs.sort((a, b) => a.updatedAt - b.updatedAt);
      for (const job of jobs) {
        try {
          await run(job);
        } catch (error) {
          // A locked job.json must not keep this job at the front of the queue.
          if (job.status !== 'ready') {
            job.status = 'error';
            job.error = jobError(error);
          }
          unsaved.set(job.id, job);
          console.warn('Cannot update archive status', job.id);
        }
      }
    }
  } finally {
    await release();
  }
}

export function runArchiveQueue() {
  worker.archiveRequested = true;
  if (!worker.archiveWorker) {
    worker.archiveWorker = (async () => {
      try {
        while (worker.archiveRequested) {
          worker.archiveRequested = false;
          await drain();
        }
      } finally {
        worker.archiveWorker = undefined;
      }
    })();
  }
  return worker.archiveWorker;
}
