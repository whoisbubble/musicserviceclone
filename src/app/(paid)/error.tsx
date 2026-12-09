'use client';
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <div className="error-state" role="alert">
      <div>
        <h2>Не удалось открыть раздел</h2>
        <p>Плеер и скачивания продолжают работать. Попробуйте ещё раз.</p>
      </div>
      <button className="secondary-button" onClick={reset}>
        Повторить
      </button>
    </div>
  );
}
