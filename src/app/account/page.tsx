'use client';

import Link from 'next/link';
import { useAccessState } from '@/app/components/providers/AccessProvider';

function formatDate(value: string | null) {
  if (!value) return 'нет активной даты';
  return new Date(value).toLocaleString('ru-RU');
}

export default function AccountPage() {
  const access = useAccessState();

  if (!access.isAuthenticated) {
    return (
      <div className="panel-card mx-auto max-w-3xl p-8 text-center">
        <p className="section-kicker">Личный кабинет</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Сначала войдите в аккаунт</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          Кабинет доступен после входа. Там будет видно статус подписки и дату окончания доступа.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="primary-button">
            Войти
          </Link>
          <Link href="/tracks" className="secondary-button">
            К трекам
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
      <section className="panel-card p-8">
        <p className="section-kicker">Личный кабинет</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Управление доступом</h1>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Email</p>
            <p className="mt-3 text-lg text-white">{access.email}</p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Режим</p>
            <p className="mt-3 text-lg text-white">
              {access.hasAccess ? 'Платный доступ активен' : 'Бесплатный режим'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5 md:col-span-2">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Доступ до</p>
            <p className="mt-3 text-lg text-white">{formatDate(access.accessUntil)}</p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Если дата пустая или уже прошла, у аккаунта работает бесплатный режим с ограничениями.
            </p>
          </div>
        </div>
      </section>

      <section className="panel-card p-8">
        <p className="section-kicker">Возможности</p>
        <div className="mt-5 space-y-4 text-sm leading-7 text-slate-300">
          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="font-medium text-white">Бесплатно</p>
            <p className="mt-2">Поиск треков, просмотр карточек и предпрослушка.</p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5">
            <p className="font-medium text-white">По подписке</p>
            <p className="mt-2">Полное прослушивание, скачивание, чарты, плейлисты и архивы.</p>
          </div>
        </div>

        <Link href="/pay" className="primary-button mt-6 w-full justify-center">
          {access.hasAccess ? 'Продлить подписку' : 'Оформить подписку 300 ₽'}
        </Link>
      </section>
    </div>
  );
}
