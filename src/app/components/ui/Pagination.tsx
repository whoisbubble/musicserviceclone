interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const getPages = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, 4, 5];
    }

    if (currentPage >= totalPages - 2) {
      return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }

    return [currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2];
  };

  const pages = getPages();

  return (
    <div className="panel-card mt-2 flex flex-wrap items-center justify-center gap-2 p-4">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="secondary-button px-4 py-3"
      >
        Назад
      </button>

      {pages[0] > 1 && (
        <>
          <button onClick={() => onPageChange(1)} className="secondary-button px-4 py-3">
            1
          </button>
          {pages[0] > 2 && <span className="px-2 text-sm text-[var(--text-soft)]">...</span>}
        </>
      )}

      {pages.map((page) => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={currentPage === page ? 'primary-button px-4 py-3' : 'secondary-button px-4 py-3'}
        >
          {page}
        </button>
      ))}

      {pages[pages.length - 1] < totalPages && (
        <>
          {pages[pages.length - 1] < totalPages - 1 && (
            <span className="px-2 text-sm text-[var(--text-soft)]">...</span>
          )}
          <button onClick={() => onPageChange(totalPages)} className="secondary-button px-4 py-3">
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="secondary-button px-4 py-3"
      >
        Вперёд
      </button>
    </div>
  );
}
