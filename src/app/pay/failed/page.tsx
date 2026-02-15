export default function Success() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900">Оплата принята ✅</h1>
          <p className="mt-2 text-sm text-gray-500">
            Если доступ ещё не открылся — подожди пару секунд и обнови страницу.
          </p>
          <a className="mt-5 inline-block font-medium text-gray-900 underline" href="/tracks">
            Перейти в приложение
          </a>
        </div>
      </div>
    </div>
  );
}
