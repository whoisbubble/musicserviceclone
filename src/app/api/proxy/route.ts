import { NextRequest, NextResponse } from 'next/server';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

// Кеш для плейлистов
const cache = new Map();
const CACHE_TTL = 2 * 60 * 1000; // 2 минуты

// Токен из .env.local (один и тот же для обоих заголовков)
const AUTH_TOKEN = process.env.MUZVIZOR_TOKEN || '';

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

    // Базовые заголовки
    const headers: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'Connection': 'keep-alive',
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
      'Priority': 'u=0'
    };
    
    // Для check_archive добавляем ОБА заголовка авторизации
    if (isCheckArchive) {
      if (AUTH_TOKEN) {
        headers['Authorization'] = `Token ${AUTH_TOKEN}`;
        headers['Cookie'] = `token=${AUTH_TOKEN}`; // Тот же токен в куки
        console.log('🔑 Added auth headers for archive check');
      } else {
        console.log('⚠️ No AUTH_TOKEN in .env, archive check may fail');
      }
    } else {
      console.log('🌐 No auth for regular request');
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      // Для 401/403 не кешируем ошибку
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
    
    const headers: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
      'Content-Type': 'application/json',
      'Connection': 'keep-alive',
    };

    // Для POST тоже может понадобиться авторизация (например, логин)
    if (AUTH_TOKEN) {
      headers['Authorization'] = `Token ${AUTH_TOKEN}`;
      headers['Cookie'] = `token=${AUTH_TOKEN}`;
    }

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