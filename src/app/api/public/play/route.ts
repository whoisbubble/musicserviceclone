import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

function getHeaders(): HeadersInit {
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

export async function GET(request: NextRequest) {
  const audioId = request.nextUrl.searchParams.get('audioId');
  if (!audioId) {
    return NextResponse.json({ error: 'audioId is required' }, { status: 400 });
  }

  try {
    const response = await fetch(`${MUZVIZOR_API}/audios/${audioId}/play/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ audio_id: audioId }),
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to resolve audio url' },
        { status: response.status || 502 }
      );
    }

    const data = (await response.json()) as { url?: unknown };
    if (typeof data.url !== 'string' || !data.url) {
      return NextResponse.json({ error: 'Audio url not found' }, { status: 404 });
    }

    return NextResponse.redirect(data.url);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch audio url' }, { status: 502 });
  }
}
