import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';
const AUTH_TOKEN = process.env.MUZVIZOR_TOKEN || '';

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Edg/133.0.0.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 Edg/132.0.0.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:147.0) Gecko/20100101 Firefox/147.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36',
];

const ACCEPT_LANGUAGES = [
  'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
  'ru-RU,ru;q=0.9,en;q=0.8,uk;q=0.7',
  'ru,en-US;q=0.9,en;q=0.8',
  'en-US,en;q=0.9,ru;q=0.8',
  'en-GB,en;q=0.9,ru-RU;q=0.8,ru;q=0.7',
  'ru-RU,ru;q=0.9,uk;q=0.8,en;q=0.7',
];

const ACCEPTS = [
  'application/json, text/plain, */*',
  'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'application/json, text/javascript, */*; q=0.01',
  'application/json, text/plain, */*',
  '*/*',
];

const CONNECTIONS = ['keep-alive', 'Keep-Alive'];
const SEC_FETCH_DESTS = ['empty', 'document', 'iframe', 'script'];
const SEC_FETCH_MODES = ['cors', 'navigate', 'no-cors', 'same-origin'];
const SEC_FETCH_SITES = ['same-origin', 'same-site', 'cross-site', 'none'];

function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateRandomHeaders() {
  const headers: HeadersInit = {
    'User-Agent': getRandomElement(USER_AGENTS),
    Accept: getRandomElement(ACCEPTS),
    'Accept-Language': getRandomElement(ACCEPT_LANGUAGES),
    'Accept-Encoding': 'gzip, deflate, br, zstd',
    Connection: getRandomElement(CONNECTIONS),
  };

  if (Math.random() < 0.8) {
    headers['Sec-Fetch-Dest'] = getRandomElement(SEC_FETCH_DESTS);
    headers['Sec-Fetch-Mode'] = getRandomElement(SEC_FETCH_MODES);
    headers['Sec-Fetch-Site'] = getRandomElement(SEC_FETCH_SITES);
  }

  if (Math.random() < 0.3) {
    headers['Sec-GPC'] = '1';
  }

  if (Math.random() < 0.2) {
    headers.Priority = getRandomElement(['u=0', 'u=1', 'u=2', 'u=3, i']);
  }

  if (Math.random() < 0.1) {
    headers['Cache-Control'] = getRandomElement(['max-age=0', 'no-cache', '']);
  }

  return headers;
}

async function fetchJson(url: string, headers: HeadersInit) {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    const error = new Error(`API error ${response.status}`) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const path = searchParams.get('path');

  if (!path) {
    return NextResponse.json({ error: 'Path required' }, { status: 400 });
  }

  const params = new URLSearchParams(searchParams);
  params.delete('path');

  try {
    const url = `${MUZVIZOR_API}/${path}${params.toString() ? `?${params.toString()}` : ''}`;
    const headers = generateRandomHeaders();

    if (path.includes('check_archive') && AUTH_TOKEN) {
      headers.Authorization = `Token ${AUTH_TOKEN}`;
      headers.Cookie = `token=${AUTH_TOKEN}`;
    }

    const data = await fetchJson(url, headers);
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof Error && 'status' in error ? Number(error.status) || 502 : 502;
    return NextResponse.json({ error: 'Failed to fetch' }, { status });
  }
}

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const path = searchParams.get('path');

  if (!path) {
    return NextResponse.json({ error: 'Path required' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const headers = generateRandomHeaders();
    headers['Content-Type'] = 'application/json';

    if (AUTH_TOKEN) {
      headers.Authorization = `Token ${AUTH_TOKEN}`;
      headers.Cookie = `token=${AUTH_TOKEN}`;
    }

    const response = await fetch(`${MUZVIZOR_API}/${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 502 });
  }
}
