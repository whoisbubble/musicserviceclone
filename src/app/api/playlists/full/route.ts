import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

function getHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN || '';

  const headers: HeadersInit = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
    Connection: 'keep-alive',
  };

  if (token) {
    headers.Authorization = `Token ${token}`;
    headers.Cookie = `token=${token}`;
  }

  return headers;
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  const limit = request.nextUrl.searchParams.get('limit');

  if (!id || !/^[1-9]\d{0,8}$/.test(id)) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const query = new URLSearchParams();
  if (limit) query.set('limit', String(Math.max(1, Math.min(Number(limit) || 50, 5000))));

  const url = `${MUZVIZOR_API}/playlists/${id}/${query.toString() ? `?${query.toString()}` : ''}`;

  try {
    const response = await fetch(url, {
      headers: getHeaders(),
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to load playlist', status: response.status },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Full playlist API error:', error);
    return NextResponse.json({ error: 'Failed to fetch playlist' }, { status: 502 });
  }
}
