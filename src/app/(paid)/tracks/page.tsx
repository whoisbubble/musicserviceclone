'use client';

import { useState } from 'react';
import SearchBar from '@/app/components/ui/SearchBar';
import TrackFilters from '@/app/components/tracks/TrackFilters';
import TrackCard from '@/app/components/tracks/TrackCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import { useTracks } from '@/app/hooks/useTracks';
import { TrackFilterState } from '@/app/lib/types';
import Link from 'next/link';
import { useAccessState } from '@/app/components/providers/AccessProvider';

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
  const access = useAccessState();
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
      <div className="panel-card p-5">
        <p className="section-kicker">Режим доступа</p>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">
              {access.hasAccess ? 'Полный доступ активен' : 'Бесплатный режим просмотра'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {access.hasAccess
                ? 'Можно слушать полные версии, скачивать треки и открывать все разделы.'
                : 'Сейчас доступны каталог, поиск и предпрослушка. Для полного доступа нужна подписка.'}
            </p>
          </div>

          {!access.hasAccess && (
            <div className="flex flex-wrap gap-3">
              {!access.isAuthenticated && (
                <Link href="/login" className="secondary-button">
                  Войти
                </Link>
              )}
              <Link href="/pay" className="primary-button">
                Подписка 300 ₽
              </Link>
            </div>
          )}
        </div>
      </div>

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
