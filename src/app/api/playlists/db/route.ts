import { after, NextRequest, NextResponse } from 'next/server';
import { getLocalPlaylists, syncPlaylistsInBackground, getSyncStatus } from '@/app/lib/playlistDb';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const status = await getSyncStatus();
    if (
      process.env.PLAYLIST_AUTO_SYNC !== 'false' &&
      !status.isSyncing &&
      (!status.nextRunAt || Date.parse(status.nextRunAt) <= Date.now())
    ) {
      after(async () => {
        await syncPlaylistsInBackground();
      });
    }
    if (params.get('action') === 'status') return NextResponse.json(status);
    const playlists = await getLocalPlaylists();
    const query = (params.get('query') || '').trim().toLocaleLowerCase('ru');
    const genres = params.getAll('genre').map(Number).filter(Number.isFinite);
    const filtered = playlists.filter(
      (p) =>
        (!query || `${p.title} ${p.description}`.toLocaleLowerCase('ru').includes(query)) &&
        (!genres.length || p.genres.some((g) => genres.includes(g))),
    );
    const sort = params.get('sort');
    const date = (p: (typeof playlists)[number]) => Date.parse(p.date_updated) || 0;
    filtered.sort((a, b) =>
      sort === 'date_desc'
        ? date(b) - date(a)
        : sort === 'date_asc'
          ? date(a) - date(b)
          : sort === 'tracks_desc'
            ? b.count - a.count
            : sort === 'tracks_asc'
              ? a.count - b.count
              : b.id - a.id,
    );
    const count = filtered.length;
    const page = Math.max(
      1,
      Math.min(Math.floor(Number(params.get('page')) || 1), Math.ceil(count / 20) || 1),
    );
    return NextResponse.json({
      count,
      page,
      result: filtered.slice((page - 1) * 20, page * 20),
      status,
    });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось прочитать каталог. Проверьте хранилище сервера.' },
      { status: 500 },
    );
  }
}
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin)
    return NextResponse.json({ error: 'Недопустимый источник запроса' }, { status: 403 });
  const status = await getSyncStatus();
  if (
    status.isSyncing ||
    (status.nextRunAt && Date.parse(status.nextRunAt) > Date.now() && status.error)
  )
    return NextResponse.json(status, { status: 202 });
  if (status.lastStartedAt && Date.now() - Date.parse(status.lastStartedAt) < 30_000)
    return NextResponse.json(status, { status: 202 });
  after(async () => {
    await syncPlaylistsInBackground({ force: true });
  });
  return NextResponse.json({ ...status, isSyncing: true }, { status: 202 });
}
