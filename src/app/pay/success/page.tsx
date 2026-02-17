export default function Success() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900">Оплата принята ✅</h1>
          <p className="mt-2 text-sm text-gray-500">
            Мы получили подтверждение. Если доступ ещё не открылся — подожди пару секунд и обнови страницу.
          </p>

          <div className="mt-5 flex gap-3">
            <a
              className="inline-flex items-center justify-center rounded-xl bg-gray-900 px-5 py-3 text-white font-medium"
              href="/tracks"
            >
              Перейти в приложение
            </a>
            <a
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-5 py-3 text-gray-900 font-medium"
              href="/pay"
            >
              К оплате
            </a>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Важно: доступ выдаётся после webhook от Platega. Страница успеха сама по себе ничего не “включает”.
          </p>
        </div>
      </div>
    </div>
  );
}
