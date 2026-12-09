'use client';

import { useState, useEffect, Suspense } from 'react';
import { DatabaseZap } from 'lucide-react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { usePlaylists } from '@/app/hooks/usePlaylists';
import { useGenres } from '@/app/hooks/useGenres';
import type { PlaylistFilterState } from '@/app/lib/types';
import SearchBar from '@/app/components/ui/SearchBar';
import PlaylistCard from '@/app/components/playlists/PlaylistCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const ITEMS_PER_PAGE = 20;
const quickSearches = ['pop', 'hip hop', 'house', 'techno', 'bass', 'rnb', 'blend', 'mtv'];

function PlaylistsContent() {
  const access = useAccessState();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<PlaylistFilterState>(() => {
    const pageStr = searchParams.get('page');
    const search = searchParams.get('search') || '';
    const genresStr = searchParams.get('genres');
    const sort = searchParams.get('sort') as any || '';
    return {
      search,
      genres: genresStr ? genresStr.split(',').map(Number) : [],
      page: pageStr ? parseInt(pageStr, 10) : 1,
      sort,
    };
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.page > 1) params.set('page', filters.page.toString());
    if (filters.genres.length > 0) params.set('genres', filters.genres.join(','));
    if (filters.sort) params.set('sort', filters.sort);
    
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [filters, pathname, router]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState({ currentId: 0, maxId: 0, addedOrUpdated: 0 });

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/playlists/db?action=status');
        if (res.ok) {
          const data = await res.json();
          if (data.isSyncing) {
            setIsSyncing(true);
            setSyncStatus(data);
          }
        }
      } catch (err) {}
    };
    checkStatus();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSyncing) {
      interval = setInterval(async () => {
        try {
          const res = await fetch('/api/playlists/db?action=status');
          if (res.ok) {
            const data = await res.json();
            setSyncStatus(data);
            if (!data.isSyncing) {
              setIsSyncing(false);
              window.location.reload();
            }
          }
        } catch (err) {}
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isSyncing]);

  const { data, isLoading, error } = usePlaylists(filters);
  const { data: genres = [] } = useGenres();

  const totalCount = data?.count || 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const playlists = data?.results || [];

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="Плейлисты доступны по подписке"
        description="Готовые подборки, связанные архивы и полные тематические разборы открываются после оплаты."
      />
    );
  }

  const handleSearch = (query: string) => {
    setFilters((prev) => ({ ...prev, search: query, page: 1 }));
  };

  const toggleGenre = (genreId: number) => {
    const newGenres = filters.genres.includes(genreId)
      ? filters.genres.filter((id) => id !== genreId)
      : [...filters.genres, genreId];

    setFilters((prev) => ({ ...prev, genres: newGenres, page: 1 }));
  };

  const handleUpdateDb = async () => {
    try {
      setIsSyncing(true);
      const res = await fetch('/api/playlists/db', { method: 'POST' });
      if (res.ok || res.status === 400) {
        // 400 means already syncing
      } else {
        alert('Ошибка при запуске обновления базы плейлистов.');
        setIsSyncing(false);
      }
    } catch (err) {
      alert('Ошибка соединения при запуске обновления.');
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-6 mb-4 mt-2">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">
            Плейлисты.
          </h1>
          <p className="text-[var(--text-muted)] text-lg">Готовые подборки для поиска и выступлений.</p>
        </div>

        {genres.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {genres.slice(0, 12).map((genre) => (
              <button
                key={genre.id}
                onClick={() => toggleGenre(genre.id)}
                className={filters.genres.includes(genre.id) ? 'primary-button px-4 py-2.5 text-sm rounded-full' : 'secondary-button px-4 py-2.5 text-sm rounded-full'}
              >
                {genre.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="flex-1 w-full">
          <SearchBar
            onSearch={handleSearch}
            initialValue={filters.search}
            placeholder="Например: afro, warm up, peak time, vocal edits..."
          />
        </div>
        
        <select
          value={filters.sort || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, sort: e.target.value as PlaylistFilterState['sort'], page: 1 }))}
          className="secondary-button px-4 py-[14px] text-sm outline-none appearance-none cursor-pointer bg-transparent border border-[var(--border-color)] text-white h-[48px] rounded-full"
        >
          <option value="">По умолчанию (Новые)</option>
          <option value="date_desc">Сначала обновленные</option>
          <option value="date_asc">Сначала старые</option>
          <option value="tracks_desc">Больше треков</option>
          <option value="tracks_asc">Меньше треков</option>
        </select>

        <button
          onClick={handleUpdateDb}
          disabled={isSyncing}
          className={`secondary-button flex items-center gap-2 whitespace-nowrap px-4 py-[14px] text-sm font-medium h-[48px] rounded-full ${isSyncing ? 'opacity-50 cursor-wait' : ''}`}
          title="Обновить базу плейлистов"
        >
          <DatabaseZap className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Синхронизация...' : 'Обновить базу'}
        </button>
      </div>
      
      {isSyncing && (
        <div className="text-sm text-[var(--accent-strong)] animate-pulse">
          Проверка новых плейлистов... (ID: {syncStatus.currentId || '...'}). Добавлено/обновлено: {syncStatus.addedOrUpdated}. По завершении страница обновится автоматически.
        </div>
      )}

      {isLoading && <Loader />}

      {error && <div className="empty-state text-[var(--danger)]">Ошибка загрузки плейлистов.</div>}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {playlists.map((playlist) => (
          <PlaylistCard key={playlist.id} playlist={playlist} />
        ))}
      </div>

      {playlists.length === 0 && !isLoading && (
        <div className="empty-state">Плейлисты не найдены. Попробуйте другой запрос.</div>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={filters.page}
          totalPages={totalPages}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        />
      )}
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
