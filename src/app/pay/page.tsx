'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAccessState } from '@/app/components/providers/AccessProvider';

export default function PayPage() {
  const access = useAccessState();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function subscribe() {
    setErr(null);
    setLoading(true);
    try {
      const r = await fetch('/api/platega/checkout', { method: 'POST' });
      const data = await r.json().catch(() => ({}));

      if (!r.ok || !data.ok || !data.redirectUrl) {
        if (data?.error === 'auth_required') {
          setErr('Сначала войди в аккаунт, потом можно оформлять подписку.');
        } else {
          const details = [data?.error, data?.details].filter(Boolean).join(': ');
          setErr(`Не удалось создать ссылку оплаты.${details ? ` ${details}` : ''}`);
        }
        return;
      }

      window.location.href = data.redirectUrl;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="panel-card p-8">
        <p className="section-kicker">Подписка BostonCrew</p>
        <h1 className="mt-3 text-4xl font-semibold text-white">300 ₽ в месяц</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          Это не просто донат, а нормальный доступ через личный кабинет. Без общего кода, без
          ручной раздачи каждому подряд.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="font-medium text-white">Бесплатно</p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Поиск треков, просмотр карточек и предпрослушка.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="font-medium text-white">Подписка</p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Полное прослушивание, скачивание и все дополнительные разделы.
            </p>
          </div>
        </div>
      </section>

      <section className="panel-card p-8">
        <p className="section-kicker">Оформление</p>
        <p className="mt-3 text-lg font-medium text-white">
          {access.isAuthenticated ? access.email : 'Войдите, чтобы оплатить подписку'}
        </p>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          После подтверждения платежа доступ автоматически привяжется к твоему аккаунту и
          продлится на 30 дней.
        </p>

        <div className="mt-6 space-y-3">
          {access.isAuthenticated ? (
            <button onClick={subscribe} disabled={loading} className="primary-button w-full justify-center">
              {loading ? 'Переход к оплате...' : 'Оформить подписку 300 ₽'}
            </button>
          ) : (
            <Link href="/login" className="primary-button w-full justify-center">
              Войти или зарегистрироваться
            </Link>
          )}

          <Link href="/account" className="secondary-button w-full justify-center">
            Открыть кабинет
          </Link>
        </div>

        {err && <p className="mt-4 text-sm text-red-400">{err}</p>}
      </section>
    </div>
  );
}
