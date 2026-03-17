import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

function getHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN;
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

export async function GET(request: NextRequest) {
  const audioId = request.nextUrl.searchParams.get('audioId');
  if (!audioId) {
    return NextResponse.json({ error: 'audioId is required' }, { status: 400 });
  }

  try {
    const response = await fetch(`${MUZVIZOR_API}/audios/${audioId}/download_link/`, {
      method: 'GET',
      headers: getHeaders(),
      cache: 'no-store',
      redirect: 'manual',
    });

    const location = response.headers.get('location');
    if (location) {
      return NextResponse.redirect(location);
    }

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: 'Failed to download audio' },
        { status: response.status || 502 }
      );
    }

    const headers = new Headers();
    const contentType = response.headers.get('content-type');
    const contentLength = response.headers.get('content-length');
    const contentDisposition = response.headers.get('content-disposition');

    if (contentType) headers.set('Content-Type', contentType);
    if (contentLength) headers.set('Content-Length', contentLength);
    if (contentDisposition) {
      headers.set('Content-Disposition', contentDisposition);
    } else {
      headers.set('Content-Disposition', `attachment; filename="${audioId}.mp3"`);
    }

    headers.set('Cache-Control', 'no-store');

    return new NextResponse(response.body, {
      status: response.status,
      headers,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch audio download' }, { status: 502 });
  }
}
