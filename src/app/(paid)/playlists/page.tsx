'use client';

import { useState, useEffect } from 'react';
import { Disc3, Sparkles, DatabaseZap } from 'lucide-react';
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

export default function PlaylistsPage() {
  const access = useAccessState();
  const [filters, setFilters] = useState<PlaylistFilterState>({
    search: '',
    genres: [],
    page: 1,
  });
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
      <section className="hero-panel p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="section-kicker">ready-made selections</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
              Плейлисты для быстрых подборок и настроений
            </h1>
            <p className="mt-4 text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Готовые связки треков для открытия, пика, afterhours и тематических музыкальных проходов.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {quickSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => handleSearch(term)}
                  className="secondary-button px-4 py-3 text-sm"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center gap-3">
              <Disc3 className="h-5 w-5 text-[var(--accent-strong)]" />
              <span className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">curation</span>
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-white">
              Сохраняем отобранные сценарии для выступлений
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Используйте быстрый поиск и фильтр по жанрам, чтобы найти подборку ближе к нужной площадке или вайбу.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {genres.slice(0, 8).map((genre) => (
                <button
                  key={genre.id}
                  onClick={() => toggleGenre(genre.id)}
                  className={filters.genres.includes(genre.id) ? 'primary-button px-4 py-3 text-sm' : 'secondary-button px-4 py-3 text-sm'}
                >
                  <Sparkles className="h-4 w-4" />
                  {genre.name}
                </button>
              ))}
            </div>
          </div>
        </div>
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
          className="secondary-button flex items-center gap-2 whitespace-nowrap px-4 py-[14px] text-sm font-medium h-[48px] rounded-full"
        >
          <DatabaseZap className="h-4 w-4" />
          {isSyncing ? `Обновление... (${syncStatus.currentId}/${syncStatus.maxId || '?'})` : 'Обновить базу'}
        </button>
      </div>
      
      {isSyncing && (
        <div className="text-sm text-[var(--accent-strong)] animate-pulse">
          Идет парсинг плейлистов... Сохранено/обновлено: {syncStatus.addedOrUpdated}. Пожалуйста, не закрывайте страницу, по завершении страница обновится автоматически.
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
