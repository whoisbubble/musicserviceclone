'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialValue?: string;
  placeholder?: string;
}

export default function SearchBar({
  onSearch,
  initialValue = '',
  placeholder = 'поиск...',
}: SearchBarProps) {
  const [query, setQuery] = useState(initialValue);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <form onSubmit={handleSubmit} className="panel-card w-full p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-kicker">search console</p>
          <p className="mt-1 text-sm text-[var(--text-soft)]">
            Найдите трек по названию, артисту или быстрому запросу.
          </p>
        </div>
        <div className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
          instant query
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <label className="flex items-center gap-3 rounded-[1.35rem] border border-white/10 bg-white/5 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--accent-strong)]" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            className="w-full border-0 bg-transparent p-0 shadow-none"
          />
        </label>

        <button type="submit" className="primary-button min-w-[154px]">
          Искать
        </button>
      </div>
    </form>
  );
}
