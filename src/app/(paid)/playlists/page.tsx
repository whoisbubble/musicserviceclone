'use client';
import { Suspense } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { RefreshCw, Check, Radio, List, LayoutGrid } from 'lucide-react';
import { usePlaylists } from '@/app/hooks/usePlaylists';
import { useGenres } from '@/app/hooks/useGenres';
import { useLibraryParams } from '@/app/hooks/useLibraryParams';
import PlaylistRow from '@/app/components/playlists/PlaylistRow';
import PlaylistCard from '@/app/components/playlists/PlaylistCard';
import SearchBar from '@/app/components/ui/SearchBar';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import type { PlaylistFilterState } from '@/app/lib/types';
import type { SyncState } from '@/app/lib/playlistDb';
function PlaylistsContent() {
  const { params, update } = useLibraryParams();
  const client = useQueryClient();
  const filters: PlaylistFilterState = {
    search: params.get('q') || '',
    genres: params.getAll('genre').map(Number),
    page: Math.max(1, Number(params.get('page')) || 1),
    sort: (params.get('sort') || undefined) as PlaylistFilterState['sort'],
  };
  const { data, isLoading, error, refetch } = usePlaylists(filters);
  const { data: genres = [] } = useGenres();
  const status = useQuery<SyncState & { isSyncing: boolean }>({
    queryKey: ['playlist-sync'],
    queryFn: async () => {
      const r = await fetch('/api/playlists/db?action=status');
      if (!r.ok) throw new Error('Не удалось проверить обновление');
      const s = await r.json();
      void client.invalidateQueries({ queryKey: ['playlists'] });
      return s;
    },
    refetchInterval: 5000,
  });
  const sync = useMutation({
    mutationFn: async () => {
      const r = await fetch('/api/playlists/db', { method: 'POST' });
      if (!r.ok) throw new Error('Не удалось начать обновление');
      return r.json();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['playlist-sync'] }),
  });
  const working = status.data?.isSyncing || sync.isPending;
  return (
    <div className="library-page">
      <div className="page-heading">
        <div>
          <h1>
            Плейлисты<span className="heading-dot">.</span>
          </h1>
          <p>Готовые подборки. Больше времени на музыку.</p>
        </div>
        <button className="secondary-button" disabled={working} onClick={() => sync.mutate()}>
          <RefreshCw size={16} className={working ? 'animate-spin' : ''} />
          {working ? 'Обновляем' : 'Проверить новые'}
        </button>
      </div>
      <div className="sync-strip" role="status">
        {working ? <Radio size={16} /> : <Check size={16} />}
        <span>
          {status.data?.error ||
            (working
              ? `Ищем новые подборки. Уже в каталоге: ${status.data?.total || 0}`
              : status.data?.lastCompletedAt
                ? `Каталог обновлён ${new Date(status.data.lastCompletedAt).toLocaleString('ru-RU')}`
                : 'Каталог пополняется автоматически. Можно пользоваться во время обновления.')}{' '}
          {(sync.error || status.error) &&
            'Не удалось проверить обновление. Повторим автоматически.'}
        </span>
      </div>
      <div className="playlist-toolbar">
        <SearchBar
          initialValue={filters.search}
          onSearch={(q) => update({ q, page: 1 })}
          placeholder="Поиск по названию или настроению…"
        />
        <label className="sr-only" htmlFor="playlist-sort">
          Сортировка
        </label>
        <select
          id="playlist-sort"
          value={filters.sort || ''}
          onChange={(e) => update({ sort: e.target.value, page: 1 })}
        >
          <option value="">Сначала новые</option>
          <option value="date_desc">Недавно обновлены</option>
          <option value="tracks_desc">Больше треков</option>
          <option value="tracks_asc">Меньше треков</option>
          <option value="date_asc">Сначала старые</option>
        </select>
        <label className="sr-only" htmlFor="playlist-genre">
          Жанр плейлиста
        </label>
        <select
          id="playlist-genre"
          value={filters.genres[0] || ''}
          onChange={(e) => update({ genre: e.target.value, page: 1 })}
        >
          <option value="">Все жанры</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <div className="list-toolbar">
        <span>{data ? `${data.count.toLocaleString('ru-RU')} подборок` : 'Подборки'}</span>
        <div className="view-toggle">
          <button
            className="icon-button"
            aria-label="Плейлисты списком"
            aria-pressed={params.get('view') !== 'grid'}
            onClick={() => update({ view: undefined })}
          >
            <List size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Плейлисты карточками"
            aria-pressed={params.get('view') === 'grid'}
            onClick={() => update({ view: 'grid' })}
          >
            <LayoutGrid size={17} />
          </button>
        </div>
      </div>
      {error && (
        <div className="error-state" role="alert">
          Не удалось загрузить каталог.
          <button className="secondary-button" onClick={() => refetch()}>
            Повторить
          </button>
        </div>
      )}
      {isLoading ? (
        <Loader />
      ) : (
        <div className={params.get('view') === 'grid' ? 'playlist-grid' : 'playlist-list'}>
          {data?.results.map((playlist) =>
            params.get('view') === 'grid' ? (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ) : (
              <PlaylistRow key={playlist.id} playlist={playlist} />
            ),
          )}
        </div>
      )}
      {!isLoading && !error && !data?.results.length && (
        <div className="empty-state">
          <h2>
            {filters.search || filters.genres.length ? 'Подборки не найдены' : 'Собираем каталог'}
          </h2>
          <p>
            {filters.search || filters.genres.length
              ? 'Попробуйте другой запрос или жанр.'
              : 'Первые плейлисты появятся автоматически. Обновлять страницу не нужно.'}
          </p>
        </div>
      )}
      <Pagination
        currentPage={data?.page || filters.page}
        totalPages={Math.ceil((data?.count || 0) / 20)}
        onPageChange={(page) => {
          update({ page });
          window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}
export default function PlaylistsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <PlaylistsContent />
    </Suspense>
  );
}
