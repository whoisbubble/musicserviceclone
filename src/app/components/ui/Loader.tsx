export default function Loader() {
  return (
    <div className="skeleton-list" role="status" aria-label="Загрузка музыки">
      {Array.from({ length: 8 }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <span />
          <div />
          <span />
          <span />
        </div>
      ))}
      <span className="sr-only">Загрузка…</span>
    </div>
  );
}
