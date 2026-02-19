"use client";

import { useState } from "react";

export default function PayPage() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const days = Number(process.env.NEXT_PUBLIC_SUBSCRIPTION_DAYS ?? "30");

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

  const price = Number(process.env.NEXT_PUBLIC_PRICE_RUB ?? "299");

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-900">
            <b>ДОСТУП К ТРЕКАМ И ПЛЕЙЛИСТАМ ЗА {price} рублей!</b>
            <div className="mt-1 text-xs text-gray-500">Подписка на {days} дней. Продлевается при повторной оплате.</div>
          </div>

          <h1 className="text-2xl font-semibold text-gray-900">Открыть доступ</h1>
          <p className="mt-2 text-sm text-gray-500">
            После оплаты доступ откроется на {days} дней.
          </p>

          <button
            onClick={buy}
            disabled={loading}
            className="mt-5 w-full rounded-xl bg-amber-400 py-3 font-medium text-white disabled:opacity-60"
          >
            {loading ? "Перенаправляем..." : `Купить за ${price} ₽`}
          </button>

          {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

          <p className="mt-4 text-xs text-gray-500">
            После оплаты вернёшься на страницу успеха. Если доступ не открылся сразу — обнови страницу.
          </p>
        </div>
      </div>
    </div>
  );
}
