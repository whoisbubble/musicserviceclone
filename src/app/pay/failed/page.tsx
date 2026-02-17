export default function Failed() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900">Оплата не прошла ❌</h1>
          <p className="mt-2 text-sm text-gray-500">
            Платёж отменён или не был завершён. Попробуй ещё раз.
          </p>

          <div className="mt-5 flex gap-3">
            <a
              className="inline-flex items-center justify-center rounded-xl bg-gray-900 px-5 py-3 text-white font-medium"
              href="/pay"
            >
              Попробовать снова
            </a>
            <a
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-5 py-3 text-gray-900 font-medium"
              href="/login"
            >
              Войти
            </a>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Если деньги списались, но доступ не открылся — подожди минуту и обнови /tracks.
          </p>
        </div>
      </div>
    </div>
  );
}
