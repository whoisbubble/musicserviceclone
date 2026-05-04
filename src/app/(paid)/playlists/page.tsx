'use client';

import { useState } from 'react';
import { Filter } from 'lucide-react';
import { usePlaylists } from '@/app/hooks/usePlaylists';
import { useGenres } from '@/app/hooks/useGenres';
import { PlaylistFilterState } from '@/app/lib/types';
import SearchBar from '@/app/components/ui/SearchBar';
import PlaylistCard from '@/app/components/playlists/PlaylistCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const ITEMS_PER_PAGE = 20;

export default function PlaylistsPage() {
  const access = useAccessState();
  const [filters, setFilters] = useState<PlaylistFilterState>({
    search: '',
    genres: [],
    page: 1,
  });
  const [showGenreFilter, setShowGenreFilter] = useState(false);

  const { data, isLoading, error } = usePlaylists(filters);
  const { data: genres = [] } = useGenres();

  const totalCount = data?.count || 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const playlists = data?.results || [];

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="Плейлисты доступны по подписке"
        description="Плейлисты, готовые подборки и связанные архивы открываются после оплаты. Бесплатный режим оставляет открытым только основной каталог."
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

  return (
    <div className="space-y-6">
      <h1 className="text-xl">Плейлисты</h1>
      <p>Быстрый запрос:</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {['pop', 'hip hop', 'house', 'techno', 'bass', 'rnb', 'disco', 'blend', 'mtv'].map(
          (term) => (
            <button
              key={term}
              onClick={() => handleSearch(term)}
              className="rounded-full bg-gray-100 px-3 py-1 text-sm transition hover:bg-gray-200"
            >
              {term}
            </button>
          )
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <SearchBar
            onSearch={handleSearch}
            initialValue={filters.search}
            placeholder="Введите более 3-х символов..."
          />
        </div>
      </div>

      {showGenreFilter && (
        <div className="rounded-xl border bg-white p-4">
          <h3 className="mb-3 font-medium">Фильтр по жанрам</h3>
        </div>
      )}

      {isLoading && <Loader />}

      {error && <div className="py-12 text-center text-red-600">Ошибка загрузки плейлистов</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {playlists.map((playlist) => (
          <PlaylistCard key={playlist.id} playlist={playlist} />
        ))}
      </div>

      {playlists.length === 0 && !isLoading && (
        <div className="py-12 text-center text-gray-500">Плейлисты не найдены</div>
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
