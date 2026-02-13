'use client';

import { useState } from 'react';
import { usePlaylists } from '@/app/hooks/usePlaylists';
import { useGenres } from '@/app/hooks/useGenres';
import { PlaylistFilterState } from '@/app/lib/types';
import SearchBar from '@/app/components/ui/SearchBar';
import PlaylistCard from '@/app/components/playlists/PlaylistCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import { Filter } from 'lucide-react';

const ITEMS_PER_PAGE = 20;

export default function PlaylistsPage() {
  const [filters, setFilters] = useState<PlaylistFilterState>({
    search: '',
    genres: [],
    page: 1,
  });
  const [showGenreFilter, setShowGenreFilter] = useState(false);
  
  const { data, isLoading, error } = usePlaylists(filters);
  const { data: genres = [] } = useGenres();
  
  // data теперь имеет тип { count, results }
  const totalCount = data?.count || 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const playlists = data?.results || [];

  const handleSearch = (query: string) => {
    setFilters(prev => ({ ...prev, search: query, page: 1 }));
  };

  const toggleGenre = (genreId: number) => {
    const newGenres = filters.genres.includes(genreId)
      ? filters.genres.filter(id => id !== genreId)
      : [...filters.genres, genreId];
    setFilters(prev => ({ ...prev, genres: newGenres, page: 1 }));
  };

  return (
    <div className="space-y-6">
                {/* Популярные запросы */}
        <h1 className="text-xl">Плейлисты (пробные версии)</h1>
        <p>Быстрый запрос по жанру:</p>
        <div className="flex flex-wrap items-center gap-2 mt-2">
        {['pop', 'hip hop', 'house', 'techno', 'bass', 'rnb', 'disco'].map((term) => (
            <button
            key={term}
            onClick={() => handleSearch(term)}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-sm transition"
            >
            {term}
            </button>
        ))}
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
        <div className="bg-white border rounded-xl p-4">
          <h3 className="font-medium mb-3">Фильтр по жанрам</h3>
          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
            {genres.map((genre) => (
              <button
                key={genre.id}
                onClick={() => toggleGenre(genre.id)}
                className={`px-3 py-1.5 rounded-full text-xs transition
                  ${filters.genres.includes(genre.id)
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
              >
                {genre.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading && <Loader />}
      
      {error && (
        <div className="text-center py-12 text-red-600">
          Ошибка загрузки плейлистов
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {playlists.map((playlist) => (
          <PlaylistCard key={playlist.id} playlist={playlist} />
        ))}
      </div>

      {playlists.length === 0 && !isLoading && (
        <div className="text-center py-12 text-gray-500">
          Плейлисты не найдены или вы не ввели запрос
        </div>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={filters.page}
          totalPages={totalPages}
          onPageChange={(page) => setFilters(prev => ({ ...prev, page }))}
        />
      )}
    </div>
  );
}