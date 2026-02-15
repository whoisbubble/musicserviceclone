export default function Success() {
  return (
    <div className="min-h-screen grid place-items-center p-6 bg-zinc-950 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-2xl font-semibold">Оплата принята ✅</h1>
        <p className="mt-2 text-white/80">Если доступ ещё не открылся — подожди пару секунд и обнови страницу.</p>
        <a className="mt-4 inline-block underline" href="/">Перейти в приложение</a>
      </div>
    </div>
  );
}
