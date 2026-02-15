export default function NotFound() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900">Страница не найдена</h1>
          <p className="mt-2 text-sm text-gray-500">
            Такой страницы нет. Возможно, ссылка устарела или была введена с ошибкой.
          </p>
          <a
            href="/tracks"
            className="mt-6 inline-block rounded-xl bg-gray-900 px-5 py-3 text-white font-medium"
          >
            Перейти к трекам
          </a>
        </div>
      </div>
    </div>
  );
}
