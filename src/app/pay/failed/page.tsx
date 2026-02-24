import Link from 'next/link';

export default function Failed() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/90 p-7 shadow-2xl">
        <h1 className="text-3xl font-semibold text-slate-100">Сбор не завершён</h1>
        <p className="mt-2 text-sm text-slate-300">Если хотите, можно попробовать снова чуть позже.</p>

        <div className="mt-6 flex gap-3">
          <Link className="rounded-xl bg-purple-600 px-5 py-3 font-medium text-white" href="/pay">
            Вернуться к донату
          </Link>
          <Link className="rounded-xl border border-slate-600 px-5 py-3 font-medium text-slate-200" href="/tracks">
            К сайту
          </Link>
        </div>
      </div>
    </div>
  );
}
