'use client';

import { useState } from 'react';
import SearchBar from '@/app/components/ui/SearchBar';
import TrackFilters from '@/app/components/tracks/TrackFilters';
import TrackCard from '@/app/components/tracks/TrackCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import { useTracks } from '@/app/hooks/useTracks';
import { TrackFilterState } from '@/app/lib/types';

const ITEMS_PER_PAGE = 50;

const initialFilters: TrackFilterState = {
  search: '',
  stage: [],
  genres: [],
  bpmMin: 0,
  bpmMax: 0,
  key: [],
  language: [],
  hits: false,
  top: false,
  page: 1,
};

export default function TracksPage() {
  const [filters, setFilters] = useState<TrackFilterState>(initialFilters);
  const { data, isLoading, error } = useTracks(filters);
  
  const totalPages = data ? Math.ceil(data.count / ITEMS_PER_PAGE) : 0;

  const handleSearch = (query: string) => {
    setFilters(prev => ({ ...prev, search: query, page: 1 }));
  };

  const handleFilterChange = (newFilters: Partial<TrackFilterState>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  return (
    <div className="space-y-6">
      <SearchBar 
        onSearch={handleSearch} 
        initialValue={filters.search}
        placeholder="Поиск по названию или исполнителю..."
      />

      <TrackFilters filters={filters} onChange={handleFilterChange} />

      {data && (
        <div className="text-sm text-gray-500">
          Найдено треков: {data.count}
        </div>
      )}

      <div className="space-y-4">
        {isLoading && <Loader />}
        
        {error && (
          <div className="text-center py-12 text-red-600">
            Ошибка загрузки
          </div>
        )}

        {data?.tracks?.length === 0 && !isLoading && (
          <div className="text-center py-12 text-gray-500">
            Ничего не найдено
          </div>
        )}

        {data?.tracks?.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>

      {data && data.count > ITEMS_PER_PAGE && (
        <Pagination
          currentPage={filters.page}
          totalPages={totalPages}
          onPageChange={(page) => setFilters(prev => ({ ...prev, page }))}
        />
      )}
    </div>
  );
}