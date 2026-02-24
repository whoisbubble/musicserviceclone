import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

// Кеш для плейлистов
const cache = new Map();
const CACHE_TTL = 2 * 60 * 1000; // 2 минуты

// Токен из .env.local
const AUTH_TOKEN = process.env.MUZVIZOR_TOKEN || '';

// Массив разных User-Agent (реальные браузеры)
const USER_AGENTS = [
  // Firefox на Windows
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0',
  
  // Chrome на Windows
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  
  // Edge на Windows
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Edg/133.0.0.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 Edg/132.0.0.0',
  
  // Safari на Mac
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
  
  // Firefox на Mac
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:147.0) Gecko/20100101 Firefox/147.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0',
  
  // Мобильные браузеры (для разнообразия)
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36',
];

// Разные Accept-Language
const ACCEPT_LANGUAGES = [
  'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
  'ru-RU,ru;q=0.9,en;q=0.8,uk;q=0.7',
  'ru,en-US;q=0.9,en;q=0.8',
  'en-US,en;q=0.9,ru;q=0.8',
  'en-GB,en;q=0.9,ru-RU;q=0.8,ru;q=0.7',
  'ru-RU,ru;q=0.9,uk;q=0.8,en;q=0.7',
];

// Разные Accept
const ACCEPTS = [
  'application/json, text/plain, */*',
  'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'application/json, text/javascript, */*; q=0.01',
  'application/json, text/plain, */*',
  '*/*',
];

// Разные Connection
const CONNECTIONS = ['keep-alive', 'Keep-Alive'];

// Разные Sec-Fetch-* заголовки (разные комбинации)
const SEC_FETCH_DESTS = ['empty', 'document', 'iframe', 'script'];
const SEC_FETCH_MODES = ['cors', 'navigate', 'no-cors', 'same-origin'];
const SEC_FETCH_SITES = ['same-origin', 'same-site', 'cross-site', 'none'];

// Функция для получения случайного элемента из массива
function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Функция для генерации случайных заголовков
function generateRandomHeaders() {
  const headers: HeadersInit = {
    'User-Agent': getRandomElement(USER_AGENTS),
    'Accept': getRandomElement(ACCEPTS),
    'Accept-Language': getRandomElement(ACCEPT_LANGUAGES),
    'Accept-Encoding': 'gzip, deflate, br, zstd', // это обычно стабильно
    'Connection': getRandomElement(CONNECTIONS),
  };

  // Добавляем Sec-Fetch заголовки с вероятностью 80% (как в реальных браузерах)
  if (Math.random() < 0.8) {
    headers['Sec-Fetch-Dest'] = getRandomElement(SEC_FETCH_DESTS);
    headers['Sec-Fetch-Mode'] = getRandomElement(SEC_FETCH_MODES);
    headers['Sec-Fetch-Site'] = getRandomElement(SEC_FETCH_SITES);
  }

  // Иногда добавляем дополнительные заголовки
  if (Math.random() < 0.3) {
    headers['Sec-GPC'] = '1'; // Do Not Track аналог
  }

  if (Math.random() < 0.2) {
    headers['Priority'] = getRandomElement(['u=0', 'u=1', 'u=2', 'u=3, i']);
  }

  if (Math.random() < 0.1) {
    headers['Cache-Control'] = getRandomElement(['max-age=0', 'no-cache', '']);
  }

  return headers;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const path = searchParams.get('path');
  
  if (!path) {
    return NextResponse.json({ error: 'Path required' }, { status: 400 });
  }

  const params = new URLSearchParams(searchParams);
  params.delete('path');
  
  // Определяем тип запроса
  const isCheckArchive = path.includes('check_archive');
  const shouldCache = path.includes('playlists/') && !isCheckArchive;
  const cacheKey = shouldCache ? `${path}?${params.toString()}` : '';

  // Проверяем кеш только для обычных плейлистов
  if (shouldCache) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      console.log('✅ Cache HIT:', path);
      return NextResponse.json(cached.data);
    }
  }

  try {
    const url = `${MUZVIZOR_API}/${path}${params.toString() ? '?' + params.toString() : ''}`;
    console.log('Proxying GET:', url);

    // Генерируем случайные заголовки
    const headers = generateRandomHeaders();
    
    // Для check_archive добавляем ОБА заголовка авторизации
    if (isCheckArchive) {
      if (AUTH_TOKEN) {
        headers['Authorization'] = `Token ${AUTH_TOKEN}`;
        headers['Cookie'] = `token=${AUTH_TOKEN}`;
        console.log('🔑 Added auth headers for archive check');
      } else {
        console.log('⚠️ No AUTH_TOKEN in .env, archive check may fail');
      }
    } else {
      console.log('🌐 No auth for regular request');
    }

    // Добавляем небольшую случайную задержку (от 100 до 500 мс)
    // чтобы имитировать реального пользователя
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 400));

    const response = await fetch(url, { headers });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'API error', status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Сохраняем в кеш (только обычные плейлисты)
    if (shouldCache && response.ok) {
      cache.set(cacheKey, {
        data,
        expires: Date.now() + CACHE_TTL
      });
      
      // Очистка старых записей
      if (Math.random() < 0.1) {
        const now = Date.now();
        for (const [key, value] of cache.entries()) {
          if (value.expires < now) {
            cache.delete(key);
          }
        }
      }
    }

    return NextResponse.json(data);
    
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch' },
      { status: 502 }
    );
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
    
    // Генерируем случайные заголовки для POST
    const headers = generateRandomHeaders();
    headers['Content-Type'] = 'application/json';

    // Для POST тоже может понадобиться авторизация
    if (AUTH_TOKEN) {
      headers['Authorization'] = `Token ${AUTH_TOKEN}`;
      headers['Cookie'] = `token=${AUTH_TOKEN}`;
    }

    // Добавляем случайную задержку
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 400));

    const response = await fetch(`${MUZVIZOR_API}/${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch' },
      { status: 502 }
    );
  }
}