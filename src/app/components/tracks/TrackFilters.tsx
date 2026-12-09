'use client';
import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useGenres } from '@/app/hooks/useGenres';
import { KEYS, STAGES } from '@/app/lib/constants';
import type { TrackFilterState } from '@/app/lib/types';
export default function TrackFilters({
  filters,
  onChange,
}: {
  filters: TrackFilterState;
  onChange: (filters: Partial<TrackFilterState>) => void;
}) {
  const [open, setOpen] = useState(false);
  const { data: genres = [], error, refetch } = useGenres();
  const count =
    filters.genres.length +
    filters.stage.length +
    filters.key.length +
    filters.language.length +
    Number(!!filters.bpmMin) +
    Number(!!filters.bpmMax);
  return (
    <div className="filters">
      <div className="filter-toolbar">
        <div className="filter-chips">
          <button
            className={`chip ${!filters.stage.length ? 'selected' : ''}`}
            onClick={() => onChange({ stage: [] })}
          >
            Любая энергия
          </button>
          {STAGES.map((stage) => (
            <button
              key={stage.value}
              className={`chip ${filters.stage.includes(stage.value) ? 'selected' : ''}`}
              aria-pressed={filters.stage.includes(stage.value)}
              onClick={() =>
                onChange({ stage: filters.stage.includes(stage.value) ? [] : [stage.value] })
              }
            >
              {stage.label}
            </button>
          ))}
        </div>
        <button
          className={`secondary-button ${count ? 'has-filters' : ''}`}
          aria-expanded={open}
          aria-controls="advanced-filters"
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal size={16} />
          Фильтры{count > 0 && <span className="count-badge">{count}</span>}
        </button>
      </div>
      {open && (
        <div id="advanced-filters" className="advanced-filters">
          <label>
            Жанр
            <select
              value={filters.genres[0] || ''}
              onChange={(e) => onChange({ genres: e.target.value ? [Number(e.target.value)] : [] })}
            >
              <option value="">Все жанры</option>
              {genres.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            BPM от
            <input
              type="number"
              min="1"
              max="300"
              placeholder="Любой"
              value={filters.bpmMin || ''}
              onChange={(e) =>
                onChange({ bpmMin: Math.max(0, Math.min(300, Number(e.target.value))) })
              }
            />
          </label>
          <label>
            BPM до
            <input
              type="number"
              min={filters.bpmMin || 1}
              max="300"
              placeholder="Любой"
              value={filters.bpmMax || ''}
              onChange={(e) =>
                onChange({ bpmMax: Math.max(0, Math.min(300, Number(e.target.value))) })
              }
            />
          </label>
          <label>
            Тональность
            <select
              value={filters.key[0] || ''}
              onChange={(e) => onChange({ key: e.target.value ? [e.target.value] : [] })}
            >
              <option value="">Любая</option>
              {KEYS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Язык
            <select
              value={filters.language[0] || ''}
              onChange={(e) => onChange({ language: e.target.value ? [e.target.value] : [] })}
            >
              <option value="">Любой</option>
              <option value="RUS">Русский</option>
              <option value="ENG">English</option>
            </select>
          </label>
          <button
            className="text-button"
            onClick={() =>
              onChange({ genres: [], stage: [], key: [], language: [], bpmMin: 0, bpmMax: 0 })
            }
          >
            <X size={15} />
            Сбросить
          </button>
          {error && (
            <button className="text-button" onClick={() => refetch()}>
              Не загрузились жанры. Повторить
            </button>
          )}
          {filters.bpmMin > 0 && filters.bpmMax > 0 && filters.bpmMin > filters.bpmMax && (
            <p className="field-error">Минимальный BPM должен быть меньше максимального.</p>
          )}
        </div>
      )}
    </div>
  );
}
