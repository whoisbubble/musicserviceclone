'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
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
  console.log('Genres loaded in filters:', genres); // Проверь, есть ли жанры

  

// Функция toggleGenre (уже должна быть такой)
// Убедись, что функция выглядит так:
const toggleGenre = (genreId: number) => {
  console.log('Toggling genre ID:', genreId);
  console.log('Current genres:', filters.genres);
  
  const newGenres = filters.genres.includes(genreId)
    ? filters.genres.filter(id => id !== genreId)
    : [...filters.genres, genreId];
  
  console.log('New genres:', newGenres);
  onChange({ genres: newGenres });
};

// В JSX, при рендере кнопок:
{genres.map((genre) => (
<div>
  <label className="text-sm font-medium text-gray-700">Жанр</label>
  {genresLoading ? (
    <div className="mt-2 text-sm text-gray-400">Загрузка жанров...</div>
  ) : (
    <div className="flex flex-wrap gap-2 mt-2 max-h-40 overflow-y-auto p-1">
      {genres.map((genre) => (
        <button
          key={genre.id}
          onClick={() => {
            console.log('Clicked genre:', genre.id, genre.name);
            toggleGenre(genre.id);
          }}
          className={`px-3 py-1.5 rounded-full text-xs transition whitespace-nowrap
            ${filters.genres.includes(genre.id)
              ? 'bg-purple-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
        >
          {genre.name}
        </button>
      ))}
    </div>
  )}
</div>
))}

  const toggleStage = (stage: string) => {
    const newStages = filters.stage.includes(stage)
      ? filters.stage.filter(s => s !== stage)
      : [...filters.stage, stage];
    onChange({ stage: newStages });
  };

  const toggleKey = (key: string) => {
    const newKeys = filters.key.includes(key)
      ? filters.key.filter(k => k !== key)
      : [...filters.key, key];
    onChange({ key: newKeys });
  };

  const toggleLanguage = (lang: string) => {
    const newLangs = filters.language.includes(lang)
      ? filters.language.filter(l => l !== lang)
      : [...filters.language, lang];
    onChange({ language: newLangs });
  };

  return (
    <div className="bg-white rounded-xl border p-4 space-y-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full text-left font-medium"
      >
        <span>🎛️ Фильтры</span>
        {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
      </button>

      {isOpen && (
        <div className="space-y-6 pt-4 border-t">
          <div>
            <label className="text-sm font-medium text-gray-700">Стадия</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {STAGES.map(stage => (
                <button
                  key={stage.value}
                  onClick={() => toggleStage(stage.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition
                    ${filters.stage.includes(stage.value)
                      ? stage.color
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Жанр</label>
            <div className="flex flex-wrap gap-2 mt-2 max-h-40 overflow-y-auto p-1">
              {genres.map((genre) => (
                <button
                  key={genre.id}
                  onClick={() => toggleGenre(genre.id)}
                  className={`px-3 py-1.5 rounded-full text-xs transition whitespace-nowrap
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">BPM от</label>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMin || ''}
                onChange={(e) => onChange({ bpmMin: Number(e.target.value) })}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-sm"
                placeholder={String(BPM_RANGE.min)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">BPM до</label>
              <input
                type="number"
                min={BPM_RANGE.min}
                max={BPM_RANGE.max}
                value={filters.bpmMax || ''}
                onChange={(e) => onChange({ bpmMax: Number(e.target.value) })}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-sm"
                placeholder={String(BPM_RANGE.max)}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Тональность</label>
            <div className="flex flex-wrap gap-1 mt-2">
              {KEYS.map(key => (
                <button
                  key={key}
                  onClick={() => toggleKey(key)}
                  className={`w-12 h-8 rounded text-xs font-mono transition
                    ${filters.key.includes(key)
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Язык</label>
            <div className="flex gap-2 mt-2">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.value}
                  onClick={() => toggleLanguage(lang.value)}
                  className={`px-4 py-2 rounded-lg text-sm transition
                    ${filters.language.includes(lang.value)
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onChange({ hits: !filters.hits, page: 1 })}
              className={`px-3 py-1.5 rounded-full text-xs transition flex items-center gap-1
                ${filters.hits 
                  ? 'bg-purple-600 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              🏆 Хиты {filters.hits && '✓'}
            </button>
            
            {/* <button
              onClick={() => onChange({ top: !filters.top, page: 1 })}
              className={`px-3 py-1.5 rounded-full text-xs transition flex items-center gap-1
                ${filters.top 
                  ? 'bg-purple-600 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              🔥 ТОП {filters.top && '✓'}
            </button> */}
          </div>

          <button
            onClick={() => onChange({
              search: '',
              stage: [],
              genres: [],
              bpmMin: 0,
              bpmMax: 0,
              key: [],
              language: [],
              hits: false,
              top: false,
              page: 1
            })}
            className="text-sm text-red-600 hover:text-red-800 transition"
          >
            Сбросить все фильтры
          </button>
        </div>
      )}
    </div>
  );
}