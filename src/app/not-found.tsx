import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-3xl border border-slate-700 bg-slate-900/90 p-8 shadow-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-100">Страница не найдена</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Такой страницы нет. Возможно, ссылка устарела или была введена с ошибкой.
        </p>

        <Link
          href="/tracks"
          className="mt-6 inline-flex rounded-xl bg-slate-100 px-5 py-3 text-sm font-medium text-slate-900 transition hover:bg-white"
        >
          Перейти к трекам
        </Link>
      </div>
    </div>
  );
}
