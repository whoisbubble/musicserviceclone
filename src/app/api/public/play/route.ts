import { NextRequest, NextResponse } from 'next/server';
import { getUserAccess } from '@/app/lib/access';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';
const MUZVIZOR_ORIGIN = 'https://muzvizor.com';

function getApiHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN;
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

function getStreamHeaders(rangeHeader?: string | null): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN;
  const headers: HeadersInit = {
    Accept: '*/*',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
  };

  if (rangeHeader) {
    headers.Range = rangeHeader;
  }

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

function toContentDisposition(
  sourceHeaders: Headers,
  mode: 'inline' | 'attachment',
  fallbackName: string
) {
  const sourceDisposition = sourceHeaders.get('content-disposition');

  if (!sourceDisposition) {
    return `${mode}; filename="${fallbackName}"`;
  }

  if (/^(inline|attachment)/i.test(sourceDisposition)) {
    return sourceDisposition.replace(/^(inline|attachment)/i, mode);
  }

  return `${mode}; filename="${fallbackName}"`;
}

function buildPlaybackHeaders(
  sourceHeaders: Headers,
  mode: 'inline' | 'attachment',
  fallbackName: string
) {
  const headers = new Headers();
  const contentType = sourceHeaders.get('content-type');
  const contentLength = sourceHeaders.get('content-length');
  const contentRange = sourceHeaders.get('content-range');
  const acceptRanges = sourceHeaders.get('accept-ranges');

  if (contentType) headers.set('Content-Type', contentType);
  if (contentLength) headers.set('Content-Length', contentLength);
  if (contentRange) headers.set('Content-Range', contentRange);
  if (acceptRanges) headers.set('Accept-Ranges', acceptRanges);

  headers.set(
    'Content-Disposition',
    toContentDisposition(sourceHeaders, mode, fallbackName)
  );
  headers.set('Cache-Control', 'no-store');

  return headers;
}

async function resolveFullPlaybackUrl(audioId: string) {
  const playResponse = await fetch(`${MUZVIZOR_API}/audios/${audioId}/play/`, {
    method: 'POST',
    headers: getApiHeaders(),
    body: JSON.stringify({ audio_id: audioId }),
    cache: 'no-store',
  });

  if (!playResponse.ok) {
    return NextResponse.json(
      { error: 'Failed to resolve audio url' },
      { status: playResponse.status || 502 }
    );
  }

  const data = (await playResponse.json()) as { url?: unknown };
  if (typeof data.url !== 'string' || !data.url) {
    return NextResponse.json({ error: 'Audio url not found' }, { status: 404 });
  }

  return resolvePlaybackUrl(data.url);
}

function resolvePreviewUrl(audioId: string) {
  return new URL(`${MUZVIZOR_API}/audios/${audioId}/download_link/`);
}

export async function GET(request: NextRequest) {
  const audioId = request.nextUrl.searchParams.get('audioId');
  const downloadRequested = request.nextUrl.searchParams.get('download') === '1';
  if (!audioId) {
    return NextResponse.json({ error: 'audioId is required' }, { status: 400 });
  }

  const access = await getUserAccess();

  if (downloadRequested && !access.hasAccess) {
    return NextResponse.json(
      { error: 'subscription_required', message: 'Download is available only with subscription' },
      { status: 403 }
    );
  }

  try {
    const playbackUrlOrResponse = access.hasAccess
      ? await resolveFullPlaybackUrl(audioId)
      : resolvePreviewUrl(audioId);

    if (playbackUrlOrResponse instanceof NextResponse) {
      return playbackUrlOrResponse;
    }

    const playbackUrl = playbackUrlOrResponse;
    if (downloadRequested) {
      playbackUrl.searchParams.set('disposition', 'attachment');
    }

    const streamResponse = await fetch(playbackUrl, {
      method: 'GET',
      headers: getStreamHeaders(request.headers.get('range')),
      cache: 'no-store',
      redirect: 'manual',
    });

    const location = streamResponse.headers.get('location');
    if (location) {
      return NextResponse.redirect(location);
    }

    if (!streamResponse.ok || !streamResponse.body) {
      return NextResponse.json(
        { error: 'Failed to fetch audio stream' },
        { status: streamResponse.status || 502 }
      );
    }

    return new NextResponse(streamResponse.body, {
      status: streamResponse.status,
      headers: buildPlaybackHeaders(
        streamResponse.headers,
        downloadRequested ? 'attachment' : 'inline',
        `${audioId}.mp3`
      ),
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch audio stream' }, { status: 502 });
  }
}
