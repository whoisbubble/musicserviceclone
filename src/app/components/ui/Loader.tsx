export default function Loader() {
  return (
    <div className="flex justify-center py-14">
      <div className="flex items-center gap-4 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm text-[var(--text-muted)]">
        <span className="h-3 w-3 animate-pulse rounded-full bg-[var(--accent)]" />
        Загружаем данные...
      </div>
    </div>
  );
}
