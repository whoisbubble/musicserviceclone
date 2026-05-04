'use client';

import { useState } from 'react';
import { useGenres } from '@/app/hooks/useGenres';
import { TrackFilterState } from '@/app/lib/types';
import { STAGES, KEYS, LANGUAGES, BPM_RANGE } from '@/app/lib/constants';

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
    `ascii-button px-3 py-2 ${selected ? 'ascii-button--solid' : 'ascii-button--ghost'}`;

  return (
    <div className="ascii-panel p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="ascii-kicker">filters</p>
          <p className="mt-1 text-sm uppercase tracking-[0.16em] text-[var(--text-muted)]">
            stage / genre / bpm / key / language / hits
          </p>
        </div>

        <button
          onClick={() => setIsOpen((value) => !value)}
          className="ascii-button ascii-button--ghost"
        >
          {isOpen ? '[-] collapse' : '[+] expand'}
        </button>
      </div>

      {isOpen && (
        <div className="mt-5 space-y-6 border-t border-[var(--line-main)] pt-5">
          <section className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ stage</p>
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

          <section className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ genre</p>
            {genresLoading ? (
              <div className="text-sm text-[var(--text-soft)]">loading genres...</div>
            ) : (
              <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto pr-1">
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
              <p className="mb-2 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ bpm min</p>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMin || ''}
                onChange={(e) => onChange({ bpmMin: Number(e.target.value) })}
                className="ascii-input"
                placeholder={String(BPM_RANGE.min)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ bpm max</p>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMax || ''}
                onChange={(e) => onChange({ bpmMax: Number(e.target.value) })}
                className="ascii-input"
                placeholder={String(BPM_RANGE.max)}
              />
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ key</p>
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

          <section className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ language</p>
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

          <section className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ extras</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onChange({ hits: !filters.hits, page: 1 })}
                className={filterButtonClass(filters.hits)}
              >
                hits {filters.hits ? '[on]' : '[off]'}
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
            className="ascii-link text-sm uppercase tracking-[0.16em]"
          >
            [ reset all filters ]
          </button>
        </div>
      )}
    </div>
  );
}
