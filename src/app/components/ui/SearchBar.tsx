'use client';

import { useState } from 'react';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <form onSubmit={handleSubmit} className="ascii-panel w-full p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="ascii-kicker">music search prompt</p>
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
          root@bostoncrew:~$
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="flex items-center border border-[var(--line-strong)] bg-[var(--bg-panel-3)]">
          <span className="border-r border-[var(--line-main)] px-4 text-sm uppercase tracking-[0.18em] text-[var(--accent)]">
            &gt;
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="ascii-input border-0 bg-transparent px-4 shadow-none"
          />
        </div>

        <button type="submit" className="ascii-button ascii-button--solid min-w-[152px]">
          [ scan ]
        </button>
      </div>
    </form>
  );
}
