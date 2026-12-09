'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Disc3, Heart, Sparkles, Waves } from 'lucide-react';
import SearchBar from '@/app/components/ui/SearchBar';
import TrackFilters from '@/app/components/tracks/TrackFilters';
import TrackCard from '@/app/components/tracks/TrackCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import { useTracks } from '@/app/hooks/useTracks';
import type { TrackFilterState } from '@/app/lib/types';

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

const quickSearches = ['house', 'afro', 'latin', 'edit', 'female vocal', 'drum and bass'];

export default function TracksPage() {
  const access = useAccessState();
  const [filters, setFilters] = useState<TrackFilterState>(initialFilters);
  const { data, isLoading, error } = useTracks(filters);

  const totalPages = data ? Math.ceil(data.count / ITEMS_PER_PAGE) : 0;

  const handleSearch = (query: string) => {
    setFilters((prev) => ({ ...prev, search: query, page: 1 }));
  };

  const handleFilterChange = (newFilters: Partial<TrackFilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
  };

  return (
    <div className="space-y-7">
      <section className="hero-panel p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="section-kicker">bostoncrew archive</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-6xl">
              Каталог для быстрых решений по сету
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Ищите треки по артисту, настроению, BPM и ключу, слушайте предпрослушку и складывайте лучшие находки в личную коллекцию.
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


        </div>
      </section>

      <SearchBar
        onSearch={handleSearch}
        initialValue={filters.search}
        placeholder="Например: artist, title, vocal house, afro remix..."
      />

      <TrackFilters filters={filters} onChange={handleFilterChange} />

      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="text-sm text-[var(--text-muted)]">Найдено треков: {data.count}</div>
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
            page {filters.page} / {Math.max(totalPages, 1)}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {isLoading && <Loader />}

        {error && <div className="empty-state text-[var(--danger)]">Ошибка загрузки каталога.</div>}

        {data?.tracks?.length === 0 && !isLoading && (
          <div className="empty-state">Ничего не найдено. Попробуйте другой запрос или ослабьте фильтры.</div>
        )}

        {data?.tracks?.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>

      {data && data.count > ITEMS_PER_PAGE && (
        <Pagination
          currentPage={filters.page}
          totalPages={totalPages}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        />
      )}
    </div>
  );
}
