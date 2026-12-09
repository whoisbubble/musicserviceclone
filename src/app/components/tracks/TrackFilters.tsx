'use client';

import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useGenres } from '@/app/hooks/useGenres';
import { BPM_RANGE, KEYS, LANGUAGES, STAGES } from '@/app/lib/constants';
import type { TrackFilterState } from '@/app/lib/types';

interface TrackFiltersProps {
  filters: TrackFilterState;
  onChange: (filters: Partial<TrackFilterState>) => void;
}

export default function TrackFilters({ filters, onChange }: TrackFiltersProps) {
  const [isOpen, setIsOpen] = useState(true);
  const { data: genres = [], isLoading: genresLoading } = useGenres();

  const toggleGenre = (genreId: number) => {
    const newGenres = filters.genres.includes(genreId)
      ? filters.genres.filter((id) => id !== genreId)
      : [...filters.genres, genreId];

    onChange({ genres: newGenres });
  };

  const toggleStage = (stage: string) => {
    const newStages = filters.stage.includes(stage)
      ? filters.stage.filter((value) => value !== stage)
      : [...filters.stage, stage];

    onChange({ stage: newStages });
  };

  const toggleKey = (key: string) => {
    const newKeys = filters.key.includes(key)
      ? filters.key.filter((value) => value !== key)
      : [...filters.key, key];

    onChange({ key: newKeys });
  };

  const toggleLanguage = (lang: string) => {
    const newLangs = filters.language.includes(lang)
      ? filters.language.filter((value) => value !== lang)
      : [...filters.language, lang];

    onChange({ language: newLangs });
  };

  const filterButtonClass = (selected: boolean) =>
    selected ? 'primary-button px-4 py-3 text-sm' : 'secondary-button px-4 py-3 text-sm';

  return (
    <div className="panel-card p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-kicker">filters</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Сузьте выдачу под сет или настроение</h2>
          <p className="mt-2 text-sm text-[var(--text-soft)]">
            Стадия, жанр, BPM, ключ, язык и подборки по хитам.
          </p>
        </div>

        <button onClick={() => setIsOpen((value) => !value)} className="secondary-button">
          <SlidersHorizontal className="h-4 w-4" />
          {isOpen ? 'Скрыть фильтры' : 'Показать фильтры'}
        </button>
      </div>

      {isOpen && (
        <div className="mt-6 space-y-6 border-t border-white/8 pt-6">
          <section className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">stage</p>
            <div className="flex flex-wrap gap-2">
              {STAGES.map((stage) => (
                <button
                  key={stage.value}
                  onClick={() => toggleStage(stage.value)}
                  className={filterButtonClass(filters.stage.includes(stage.value))}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">genres</p>
            {genresLoading ? (
              <div className="text-sm text-[var(--text-soft)]">Загружаем жанры...</div>
            ) : (
              <div className="flex max-h-52 flex-wrap gap-2 overflow-y-auto pr-1">
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    onClick={() => toggleGenre(genre.id)}
                    className={filterButtonClass(filters.genres.includes(genre.id))}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">bpm min</p>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMin || ''}
                onChange={(event) => onChange({ bpmMin: Number(event.target.value) })}
                className="field-input"
                placeholder={String(BPM_RANGE.min)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">bpm max</p>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMax || ''}
                onChange={(event) => onChange({ bpmMax: Number(event.target.value) })}
                className="field-input"
                placeholder={String(BPM_RANGE.max)}
              />
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">key</p>
            <div className="flex flex-wrap gap-2">
              {KEYS.map((key) => (
                <button
                  key={key}
                  onClick={() => toggleKey(key)}
                  className={filterButtonClass(filters.key.includes(key))}
                >
                  {key}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">language</p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.value}
                  onClick={() => toggleLanguage(lang.value)}
                  className={filterButtonClass(filters.language.includes(lang.value))}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">extras</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onChange({ hits: !filters.hits, page: 1 })}
                className={filterButtonClass(filters.hits)}
              >
                Только хиты
              </button>
              <button
                onClick={() => onChange({ top: !filters.top, page: 1 })}
                className={filterButtonClass(filters.top)}
              >
                Только топ
              </button>
            </div>
          </section>

          <button
            onClick={() =>
              onChange({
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
              })
            }
            className="ascii-link text-sm uppercase tracking-[0.18em]"
          >
            Сбросить все фильтры
          </button>
        </div>
      )}
    </div>
  );
}
