'use client';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Play } from 'lucide-react';
import SearchBar from '@/app/components/ui/SearchBar';
import TrackFilters from '@/app/components/tracks/TrackFilters';
import TrackCard, { TrackTableHead } from '@/app/components/tracks/TrackCard';
import Pagination from '@/app/components/ui/Pagination';
import Loader from '@/app/components/ui/Loader';
import { useTracks } from '@/app/hooks/useTracks';
import { trackNoun } from '@/app/components/playlists/trackNoun';
import { useLibraryParams } from '@/app/hooks/useLibraryParams';
import { usePlayer } from '@/app/components/providers/PlayerProvider';
import type { TrackFilterState } from '@/app/lib/types';
function TracksContent() {
  const { params, update } = useLibraryParams();
  const player = usePlayer();
  const filters: TrackFilterState = {
    search: params.get('q') || '',
    stage: params.getAll('stage'),
    genres: params.getAll('genre').map(Number),
    bpmMin: Number(params.get('min')) || 0,
    bpmMax: Number(params.get('max')) || 0,
    key: params.getAll('key'),
    language: params.getAll('lang'),
    hits: params.get('tab') === 'hits',
    top: params.get('tab') === 'top',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const { data, isLoading, isFetching, error, refetch } = useTracks(filters);
  const invertedBpm = filters.bpmMax > 0 && filters.bpmMin > filters.bpmMax;
  const tracks = data?.tracks || [];
  const pages = Math.ceil((data?.count || 0) / 50);
  function change(next: Partial<TrackFilterState>) {
    const values: Record<string, string | number> = { page: 1 };
    const names: Record<string, string> = {
      genres: 'genre',
      stage: 'stage',
      key: 'key',
      language: 'lang',
      bpmMin: 'min',
      bpmMax: 'max',
    };
    for (const [key, value] of Object.entries(next))
      values[names[key] || key] = Array.isArray(value) ? value.join(',') : String(value || '');
    update(values);
  }
  return (
    <div className="library-page">
      <div className="page-heading">
        <div>
          <h1>
            Обзор музыки<span className="heading-dot">.</span>
          </h1>
          <p>Найди звук. Собери свой сет.</p>
        </div>
        <Link href="/playlists" className="text-button">
          Готовые подборки
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <SearchBar
        onSearch={(q) => update({ q, page: 1 })}
        initialValue={filters.search}
        placeholder="Поиск по треку или исполнителю…"
      />
      <div className="catalog-tabs" aria-label="Раздел каталога">
        {[
          { id: '', label: 'Новые поступления' },
          { id: 'top', label: 'В топе' },
          { id: 'hits', label: 'Хиты' },
        ].map((tab) => (
          <button
            key={tab.id}
            aria-pressed={(params.get('tab') || '') === tab.id}
            onClick={() => update({ tab: tab.id, page: 1 })}
          >
            {tab.label}
          </button>
        ))}
        <span className="catalog-count" aria-live="polite">
          {isFetching
            ? 'Обновляем…'
            : data
              ? `${data.count.toLocaleString('ru-RU')} ${trackNoun(data.count)}`
              : ''}
        </span>
      </div>
      <TrackFilters filters={filters} onChange={change} />
      {invertedBpm && (
        <div className="error-state" role="alert">
          Минимальный BPM выше максимального.
          <button
            className="secondary-button"
            onClick={() => change({ bpmMin: filters.bpmMax, bpmMax: filters.bpmMin })}
          >
            Поменять местами
          </button>
        </div>
      )}
      <div className="list-toolbar">
        <span>
          {filters.search ? `Результаты: «${filters.search}»` : 'Треки для твоего следующего сета'}
        </span>
        <button
          className="text-button"
          disabled={!tracks.length}
          onClick={() => player.play(tracks[0], tracks)}
        >
          <Play size={14} />
          Слушать список
        </button>
      </div>
      {error && (
        <div className="error-state" role="alert">
          <div>
            <strong>Не удалось загрузить треки</strong>
            <p>Поиск и фильтры сохранены. Попробуйте ещё раз.</p>
          </div>
          <button className="secondary-button" onClick={() => refetch()}>
            Повторить
          </button>
        </div>
      )}
      {isLoading ? (
        <Loader />
      ) : (
        <div className="track-table">
          <TrackTableHead />
          {tracks.map((track, i) => (
            <TrackCard
              key={track.id}
              track={track}
              queue={tracks}
              index={(filters.page - 1) * 50 + i}
            />
          ))}
        </div>
      )}
      {!invertedBpm && !isLoading && !error && !tracks.length && (
        <div className="empty-state">
          <h2>Пока ничего не нашлось</h2>
          <p>Измените запрос или уберите часть фильтров.</p>
          <button
            className="secondary-button"
            onClick={() => window.history.pushState(null, '', '/tracks')}
          >
            Очистить фильтры
          </button>
        </div>
      )}
      {pages > 1 && (
        <Pagination
          currentPage={filters.page}
          totalPages={pages}
          onPageChange={(page) => {
            update({ page });
            document.getElementById('main-content')?.scrollIntoView();
          }}
        />
      )}
      <p className="catalog-hint">
        Пробел — пауза / воспроизведение. Поиск и фильтры сохраняются в адресе страницы.
      </p>
    </div>
  );
}
export default function TracksPage() {
  return (
    <Suspense fallback={<Loader />}>
      <TracksContent />
    </Suspense>
  );
}
