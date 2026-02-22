"use client";

import { useState } from "react";

export default function PayPage() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const days = Number(process.env.NEXT_PUBLIC_SUBSCRIPTION_DAYS ?? "30");
  const price = Number(process.env.NEXT_PUBLIC_PRICE_RUB ?? "299");

  async function buy() {
    setErr(null);
    setLoading(true);
    try {
      const r = await fetch("/api/platega/checkout", { method: "POST" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok || !data.redirectUrl) {
        setErr("Не удалось создать оплату.");
        return;
      }
      window.location.href = data.redirectUrl;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/85 p-7 shadow-2xl backdrop-blur">
        <div className="mb-5 inline-flex rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
          Подписка
        </div>

        <h1 className="text-3xl font-semibold text-slate-100">Открыть доступ</h1>
        <p className="mt-2 text-sm text-slate-400">
          Полный доступ к трекам и плейлистам на {days} дней.
        </p>

        <div className="mt-4 rounded-2xl border border-slate-600 bg-slate-800/70 p-4 text-sm text-slate-300">
          <p className="font-semibold text-slate-100">Стоимость: {price} ₽</p>
          <p className="mt-1 text-xs text-slate-400">
            Доступ продлевается при повторной оплате.
          </p>
        </div>

        <button
          onClick={buy}
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-amber-500 py-3 font-medium text-white transition hover:bg-amber-600 disabled:opacity-60"
        >
          {loading ? "Перенаправляем..." : `Купить за ${price} ₽`}
        </button>

        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}

        <p className="mt-4 text-xs text-slate-500">
          После оплаты вы вернётесь на страницу успеха. Если доступ не открылся сразу, обновите страницу.
        </p>
      </div>
    </div>
  );
}
