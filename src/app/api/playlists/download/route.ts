import { NextRequest, NextResponse } from 'next/server';
import { Readable, PassThrough } from 'stream';

// Fix for Turbopack: archiver is a CommonJS module
const archiver = require('archiver');

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';
const MUZVIZOR_ORIGIN = 'https://muzvizor.com';

// Глобальный счетчик одновременных загрузок
let activeDownloads = 0;
const MAX_DOWNLOADS = 2;

function getApiHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN || '';
  const headers: HeadersInit = {
    Accept: 'application/json, text/plain, */*',
    'Content-Type': 'application/json',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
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
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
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

  if (!playResponse.ok) {
    return null;
  }

  const data = await playResponse.json();
  if (typeof data.url !== 'string' || !data.url) {
    return null;
  }

  return resolvePlaybackUrl(data.url);
}

// Из-за того что стриминг и архивирование может занять долгое время,
// мы не можем использовать edge runtime, нужен node runtime.
export const maxDuration = 300; // 5 минут (если поддерживается сервером/хостингом)
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  if (activeDownloads >= MAX_DOWNLOADS) {
    return NextResponse.json(
      { error: 'Сервер сейчас занят скачиванием архивов. Пожалуйста, попробуйте через пару минут.' },
      { status: 429 }
    );
  }

  try {
    // Увеличиваем счетчик
    activeDownloads++;

    // 1. Получаем плейлист
    const playlistResponse = await fetch(`${MUZVIZOR_API}/playlists/${id}/?limit=1000`, {
      headers: getApiHeaders(),
      cache: 'no-store',
    });

    if (!playlistResponse.ok) {
      activeDownloads--;
      return NextResponse.json({ error: 'Failed to load playlist' }, { status: playlistResponse.status });
    }

    const playlistData = await playlistResponse.json();
    const tracks = playlistData.tracks || [];
    const playlistTitle = playlistData.title || `Playlist_${id}`;

    // 2. Настраиваем archiver
    const archiverModule = require('archiver');
    const createArchive = typeof archiverModule === 'function' ? archiverModule : archiverModule.default || archiverModule.create;
    
    const archive = createArchive('zip', {
      zlib: { level: 0 }, // level 0 - без сжатия (просто упаковка mp3, так как mp3 уже сжаты, это ускоряет процесс)
    });

    const passThrough = new PassThrough();
    archive.pipe(passThrough);

    // 3. Запускаем фоновый процесс сборки архива
    // Важно: мы не ждем окончания `archive.finalize()`, чтобы сразу начать отдавать поток клиенту
    (async () => {
      try {
        for (let i = 0; i < tracks.length; i++) {
          const track = tracks[i];
          const audioId = track.audios?.[0]?.audio_id;
          
          if (!audioId) continue;

          // Резолвим прямой URL для трека
          const playbackUrl = await resolveFullPlaybackUrl(audioId);
          if (!playbackUrl) continue;

          // Скачиваем аудио
          const streamResponse = await fetch(playbackUrl.toString(), {
            method: 'GET',
            headers: getStreamHeaders(),
            cache: 'no-store',
            redirect: 'follow',
          });

          if (!streamResponse.ok || !streamResponse.body) continue;

          // Получаем поток как Node.js Readable
          // Web API ReadableStream -> Node.js Readable
          const nodeReadable = Readable.fromWeb(streamResponse.body as any);

          // Имя файла
          const artist = (track.artist || 'Unknown Artist').replace(/[/\\?%*:|"<>]/g, '-');
          const title = (track.title || 'Unknown Title').replace(/[/\\?%*:|"<>]/g, '-');
          const fileName = `${artist} - ${title}.mp3`;

          archive.append(nodeReadable, { name: fileName });
        }
      } catch (err) {
        console.error('Error while building archive:', err);
      } finally {
        await archive.finalize();
        // Уменьшаем счетчик по завершении стрима
        activeDownloads--;
      }
    })();

    // 4. Отдаем поток клиенту
    const webStream = new ReadableStream({
      start(controller) {
        passThrough.on('data', (chunk) => controller.enqueue(chunk));
        passThrough.on('end', () => controller.close());
        passThrough.on('error', (err) => controller.error(err));
      },
      cancel() {
        passThrough.destroy();
      }
    });
    // Формируем безопасное имя файла для Content-Disposition
    const safeTitle = encodeURIComponent(playlistTitle.replace(/[/\\?%*:|"<>]/g, ''));
    
    return new NextResponse(webStream as any, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename*=UTF-8''${safeTitle}.zip`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });

  } catch (error: any) {
    activeDownloads--;
    console.error('Playlist download error:', error);
    return NextResponse.json({ error: 'Failed to download playlist', details: error?.message || String(error) }, { status: 500 });
  }
}
