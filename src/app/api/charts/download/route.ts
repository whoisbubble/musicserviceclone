import { NextRequest, NextResponse } from 'next/server';
import { Readable } from 'stream';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import AdmZip from 'adm-zip';
import { pipeline } from 'stream/promises';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';
const MUZVIZOR_ORIGIN = 'https://muzvizor.com';

interface DownloadJob {
  id: string;
  status: 'starting' | 'downloading' | 'zipping' | 'ready' | 'error';
  progress: number;
  total: number;
  error?: string;
  zipPath?: string;
  tempDir?: string;
  chartTitle?: string;
}

// Глобальное хранилище джобов (работает в Node.js / PM2)
const jobs = new Map<string, DownloadJob>();
let activeDownloads = 0;
const MAX_DOWNLOADS = 1;

function getApiHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN || '';
  const headers: HeadersInit = {
    Accept: 'application/json, text/plain, */*',
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
  };
  if (token) {
    headers.Authorization = `Token ${token}`;
    headers.Cookie = `token=${token}`;
  }
  return headers;
}

function getStreamHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN || '';
  const headers: HeadersInit = {
    Accept: '*/*',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
  };
  if (token) {
    headers.Authorization = `Token ${token}`;
    headers.Cookie = `token=${token}`;
  }
  return headers;
}

function resolvePlaybackUrl(url: string) {
  try {
    return new URL(url);
  } catch {
    return new URL(url, MUZVIZOR_ORIGIN);
  }
}

async function resolveFullPlaybackUrl(audioId: string) {
  const playResponse = await fetch(`${MUZVIZOR_API}/audios/${audioId}/play/`, {
    method: 'POST',
    headers: getApiHeaders(),
    body: JSON.stringify({ audio_id: audioId }),
    cache: 'no-store',
  });
  if (!playResponse.ok) return null;
  const data = await playResponse.json();
  if (typeof data.url !== 'string' || !data.url) return null;
  return resolvePlaybackUrl(data.url);
}

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

// 1. Инициализация джоба
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { period } = body;

  if (!period) {
    return NextResponse.json({ error: 'period is required' }, { status: 400 });
  }

  if (activeDownloads >= MAX_DOWNLOADS) {
    return NextResponse.json(
      { error: 'Сервер сейчас занят скачиванием архива. Пожалуйста, подождите завершения текущей загрузки.' },
      { status: 429 }
    );
  }

  activeDownloads++;
  const jobId = randomUUID();
  const tempDir = path.join(process.cwd(), 'data', 'temp_downloads', jobId);
  const zipPath = `${tempDir}.zip`;

  const job: DownloadJob = {
    id: jobId,
    status: 'starting',
    progress: 0,
    total: 0,
    tempDir,
    zipPath,
  };
  jobs.set(jobId, job);

  // Запускаем фоновую задачу сборки
  processJob(jobId, period).catch((err) => {
    console.error('Job error:', err);
  });

  return NextResponse.json({ jobId });
}

// Фоновая функция сборки
async function processJob(jobId: string, period: string) {
  const job = jobs.get(jobId);
  if (!job) return;
  const activeJob = job;

  try {
    const chartResponse = await fetch(`${MUZVIZOR_API}/chart/?model=tracks&period=${period}&limit=100`, {
      headers: getApiHeaders(),
      cache: 'no-store',
    });

    if (!chartResponse.ok) {
      throw new Error(`Failed to load chart: ${chartResponse.status}`);
    }

    const data = await chartResponse.json();
    let chartItems: any[] = [];
    
    if (Array.isArray(data)) {
      chartItems = data;
    } else if (Array.isArray(data.results)) {
      chartItems = data.results;
    }
    
    const chartTitle = `Chart_Top100_${period === 'month' ? 'Month' : 'Week'}`;
    
    activeJob.chartTitle = chartTitle;
    activeJob.total = chartItems.length;
    activeJob.status = 'downloading';

    fs.mkdirSync(activeJob.tempDir!, { recursive: true });

    const CONCURRENCY = 10;
    const queue = chartItems.map((item, index) => ({ item, index: index + 1 }));

    async function processQueue() {
      while (queue.length > 0) {
        const queueItem = queue.shift();
        if (!queueItem) break;
        
        const { item, index: trackIndex } = queueItem;
        const track = item.track;
        
        if (!track) {
          activeJob.progress++;
          continue;
        }

        const audioId = track.audios?.[0]?.audio_id;
        if (!audioId) {
          activeJob.progress++;
          continue;
        }

        try {
          const artist = (track.artist || 'Unknown Artist').replace(/[/\\?%*:|"<>]/g, '_');
          const title = (track.title || 'Unknown Title').replace(/[/\\?%*:|"<>]/g, '_');
          const trackNumber = String(trackIndex).padStart(3, '0');
          const fileName = `${trackNumber} - ${artist} - ${title}.mp3`;
          const trackPath = path.join(activeJob.tempDir!, fileName);

          const playbackUrl = await resolveFullPlaybackUrl(audioId);
          if (!playbackUrl) {
            continue;
          }

          const streamResponse = await fetch(playbackUrl.toString(), {
            method: 'GET',
            headers: getStreamHeaders(),
            cache: 'no-store',
            redirect: 'follow',
            signal: AbortSignal.timeout(60000),
          });

          if (!streamResponse.ok || !streamResponse.body) {
            continue;
          }

          const nodeReadable = Readable.fromWeb(streamResponse.body as any);
          const writeStream = fs.createWriteStream(trackPath);
          await pipeline(nodeReadable, writeStream);
        } catch (e) {
          console.error('Error downloading track', e);
        } finally {
          activeJob.progress++;
        }
      }
    }

    const workers = Array.from({ length: CONCURRENCY }, () => processQueue());
    await Promise.all(workers);

    job.status = 'zipping';

    const zip = new AdmZip();
    zip.addLocalFolder(job.tempDir!);
    zip.writeZip(job.zipPath!);

    job.status = 'ready';

  } catch (error: any) {
    if (fs.existsSync(job.tempDir!)) fs.rmSync(job.tempDir!, { recursive: true, force: true });
    if (fs.existsSync(job.zipPath!)) fs.rmSync(job.zipPath!, { force: true });
    job.status = 'error';
    job.error = error.message;
    activeDownloads--;
  }
}

// 2. Статус и скачивание
export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get('jobId');
  const action = request.nextUrl.searchParams.get('action');

  if (!jobId) {
    return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
  }

  const job = jobs.get(jobId);
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  // Запрос статуса
  if (action === 'status') {
    return NextResponse.json({
      status: job.status,
      progress: job.progress,
      total: job.total,
      error: job.error,
    });
  }

  // Если запрос на скачивание архива
  if (job.status !== 'ready') {
    return NextResponse.json({ error: 'Archive is not ready' }, { status: 400 });
  }

  try {
    const stat = fs.statSync(job.zipPath!);
    const fileStream = fs.createReadStream(job.zipPath!);
    const readable = Readable.toWeb(fileStream);

    const cleanupStream = new ReadableStream({
      async start(controller) {
        const reader = readable.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        } finally {
          // Чистка
          fs.rmSync(job.tempDir!, { recursive: true, force: true });
          fs.rmSync(job.zipPath!, { force: true });
          jobs.delete(jobId);
          activeDownloads--;
        }
      },
      cancel() {
        fs.rmSync(job.tempDir!, { recursive: true, force: true });
        fs.rmSync(job.zipPath!, { force: true });
        jobs.delete(jobId);
        activeDownloads--;
      }
    });

    const safeTitle = encodeURIComponent(job.chartTitle || 'Chart');

    return new NextResponse(cleanupStream as any, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename*=UTF-8''${safeTitle}.zip`,
        'Content-Length': stat.size.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error: any) {
    fs.rmSync(job.tempDir!, { recursive: true, force: true });
    if (fs.existsSync(job.zipPath!)) fs.rmSync(job.zipPath!, { force: true });
    jobs.delete(jobId);
    activeDownloads--;
    return NextResponse.json({ error: 'Stream error', details: error.message }, { status: 500 });
  }
}
