"use client";

import { useState } from 'react';

export default function LoginPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      const r = await fetch('/api/access/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) {
        setErr('Неверный код доступа');
        return;
      }

      window.location.href = '/tracks';
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] w-full max-w-5xl items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/90 p-7 shadow-2xl">
        <p className="mb-4 text-xs uppercase tracking-[0.2em] text-slate-400">Private Access</p>
        <h1 className="text-3xl font-semibold text-slate-100">Сервис только для друзей.</h1>
        <p className="mt-2 text-sm text-slate-400">Введите код доступа, чтобы открыть сайт.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <input
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-slate-100 outline-none transition focus:border-purple-500"
            placeholder="Код доступа"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
          />
          <button
            className="w-full rounded-xl bg-slate-100 py-3 font-medium text-slate-900 transition hover:bg-white disabled:opacity-60"
            disabled={loading}
          >
            {loading ? 'Проверяем...' : 'Открыть'}
          </button>
        </form>

        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
      </div>
    </div>
  );
}
