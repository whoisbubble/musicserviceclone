import { NextRequest, NextResponse } from 'next/server';
import { getLocalPlaylists, syncPlaylistsInBackground, getSyncStatus } from '@/app/lib/playlistDb';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  if (searchParams.get('action') === 'status') {
    return NextResponse.json(getSyncStatus());
  }

  const page = parseInt(searchParams.get('page') || '1', 10);
  const query = searchParams.get('query') || '';
  const genresParam = searchParams.getAll('genre'); // genre=1&genre=2...
  
  // Достаём БД
  const playlists = getLocalPlaylists();

  if (!playlists) {
    return NextResponse.json({
      count: 0,
      page: 1,
      result: [],
      message: 'База данных пуста. Нажмите кнопку "Обновить базу плейлистов", чтобы сформировать её.',
    });
  }

  // Фильтруем
  let filtered = playlists;

  if (query) {
    const q = query.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  if (genresParam && genresParam.length > 0) {
    const genreIds = genresParam.map((g) => parseInt(g, 10)).filter((g) => !isNaN(g));
    if (genreIds.length > 0) {
      filtered = filtered.filter((p) =>
        p.genres.some((g) => genreIds.includes(g))
      );
    }
  }

  // Пагинация (на странице по умолчанию 20 элементов)
  const LIMIT = 20;
  const count = filtered.length;
  
  // Сортировка
  const sort = searchParams.get('sort');
  if (sort === 'date_desc') {
    filtered.sort((a, b) => new Date(b.date_updated).getTime() - new Date(a.date_updated).getTime());
  } else if (sort === 'date_asc') {
    filtered.sort((a, b) => new Date(a.date_updated).getTime() - new Date(b.date_updated).getTime());
  } else if (sort === 'tracks_desc') {
    filtered.sort((a, b) => b.count - a.count);
  } else if (sort === 'tracks_asc') {
    filtered.sort((a, b) => a.count - b.count);
  } else {
    // По умолчанию самые новые по id
    filtered.sort((a, b) => b.id - a.id);
  }

  const start = (page - 1) * LIMIT;
  const end = start + LIMIT;
  const paginatedResult = filtered.slice(start, end);

  return NextResponse.json({
    count,
    page,
    result: paginatedResult,
  });
}

export async function POST(request: NextRequest) {
  const status = getSyncStatus();
  if (status.isSyncing) {
    return NextResponse.json({ message: 'Синхронизация уже идет', status }, { status: 400 });
  }

  const searchParams = request.nextUrl.searchParams;
  const full = searchParams.get('full') === 'true';

  // Принудительный запуск синхронизации (по умолчанию инкрементальный поиск)
  syncPlaylistsInBackground({ full });
  return NextResponse.json({ message: 'Синхронизация запущена в фоновом режиме.' });
}
