'use client';
import { useState } from 'react';
import { Search, X } from 'lucide-react';
export default function SearchBar({
  onSearch,
  initialValue = '',
  placeholder = 'Название трека или исполнитель',
}: {
  onSearch: (query: string) => void;
  initialValue?: string;
  placeholder?: string;
}) {
  const [query, setQuery] = useState(initialValue);
  const [previous, setPrevious] = useState(initialValue);
  if (previous !== initialValue) {
    setPrevious(initialValue);
    setQuery(initialValue);
  }
  return (
    <form
      className="search-form"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(query.trim());
      }}
    >
      <Search size={20} aria-hidden="true" />
      <input
        aria-label="Поиск"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
      />
      {query && (
        <button
          type="button"
          className="icon-button"
          aria-label="Очистить поиск"
          onClick={() => {
            setQuery('');
            onSearch('');
          }}
        >
          <X size={17} />
        </button>
      )}
      <button type="submit" className="search-submit">
        Найти
      </button>
    </form>
  );
}
