import Link from "next/link";

export default function Failed() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/85 p-7 shadow-2xl backdrop-blur">
        <div className="mb-5 inline-flex rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-300">
          Ошибка оплаты
        </div>

        <h1 className="text-3xl font-semibold text-slate-100">Оплата не прошла</h1>
        <p className="mt-2 text-sm text-slate-400">
          Платёж отменён или не был завершён. Попробуйте ещё раз.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-5 py-3 font-medium text-slate-900"
            href="/pay"
          >
            Попробовать снова
          </Link>
          <Link
            className="inline-flex items-center justify-center rounded-xl border border-slate-600 px-5 py-3 font-medium text-slate-200"
            href="/login"
          >
            Войти
          </Link>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Если деньги списались, но доступ не открылся, подождите минуту и обновите страницу.
        </p>
      </div>
    </div>
  );
}
