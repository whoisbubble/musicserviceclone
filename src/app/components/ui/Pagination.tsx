import { ChevronLeft, ChevronRight } from 'lucide-react';
export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages = [
    ...new Set([
      1,
      ...Array.from({ length: 5 }, (_, i) => currentPage - 2 + i).filter(
        (n) => n > 1 && n < totalPages,
      ),
      totalPages,
    ]),
  ];
  return (
    <nav className="pagination" aria-label="Страницы каталога">
      <span>
        Страница {currentPage} из {totalPages}
      </span>
      <div>
        <button
          className="icon-button"
          aria-label="Предыдущая страница"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        {pages.map((page, i) => (
          <span className="page-number" key={page}>
            {i > 0 && page - pages[i - 1] > 1 && <span className="page-gap">…</span>}
            <button
              aria-label={`Страница ${page}`}
              aria-current={page === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          </span>
        ))}
        <button
          className="icon-button"
          aria-label="Следующая страница"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  );
}
