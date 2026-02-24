'use client';

import { useState } from 'react';

export default function PayPage() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function donate() {
    setErr(null);
    setLoading(true);
    try {
      const r = await fetch('/api/platega/checkout', { method: 'POST' });
      const data = await r.json().catch(() => ({}));

      if (!r.ok || !data.ok || !data.redirectUrl) {
        const details = [data?.error, data?.details].filter(Boolean).join(': ');
        setErr(`Не удалось создать ссылку оплаты.${details ? ` ${details}` : ''}`);
        return;
      }

      window.location.href = data.redirectUrl;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/90 p-7 shadow-2xl">
        <p className="mb-4 text-xs uppercase tracking-[0.2em] text-slate-400">Donate</p>
        <h1 className="text-3xl font-semibold text-slate-100">Поддержать проект</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Этот сайт работает на чистом энтузиазме, без подпитки он угасает. Я имею ввиду, что без донатов
          сервис умрёт и перестанет работать, поэтому всё зависит только от вас. Кто задонатит 100 рублей,
          тот вносит свой вклад.
        </p>

        <button
          onClick={donate}
          disabled={loading}
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-purple-600 py-3 font-medium text-white transition hover:bg-purple-700 disabled:opacity-60"
        >
          {loading ? 'Переход к оплате...' : 'Задонатить 100 ₽'}
        </button>

        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
      </div>
    </div>
  );
}
