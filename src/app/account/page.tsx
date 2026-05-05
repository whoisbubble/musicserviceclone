'use client';

import Link from 'next/link';
import { Crown, Heart, Radio, Sparkles } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import { useCollection } from '@/app/hooks/useCollection';

function formatDate(value: string | null) {
  if (!value) return 'нет активной даты';
  return new Date(value).toLocaleString('ru-RU');
}

export default function AccountPage() {
  const access = useAccessState();
  const { data: collection } = useCollection();

  if (!access.isAuthenticated) {
    return (
      <section className="hero-panel mx-auto max-w-4xl p-8 text-center md:p-12">
        <p className="section-kicker">account access</p>
        <h1 className="mt-3 text-3xl font-semibold text-white md:text-4xl">
          Сначала войдите в аккаунт
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
          После входа здесь будут статус доступа, дата окончания подписки и ваш личный раздел с коллекцией.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="primary-button">
            Войти
          </Link>
          <Link href="/tracks" className="secondary-button">
            К каталогу
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-7">
      <section className="hero-panel p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="section-kicker">personal dashboard</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
              Ваш доступ и музыкальная база
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Кабинет собирает всё важное в одном месте: текущий режим, сроки доступа и личную коллекцию сохранённых треков.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <div className="stat-card">
              <div className="flex items-center gap-3">
                <Radio className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">аккаунт</span>
              </div>
              <div className="mt-4 text-lg font-semibold text-white">{access.email}</div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Логин для вашей подписки, коллекции и сохранённых действий.
              </p>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-3">
                <Heart className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">коллекция</span>
              </div>
              <div className="mt-4 text-4xl font-semibold text-white">{collection?.trackCount ?? 0}</div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">сохранённых треков</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
        <section className="panel-card p-6 md:p-8">
          <p className="section-kicker">subscription</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">Режим доступа</h2>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="stat-card">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">статус</p>
              <p className="mt-3 text-xl font-semibold text-white">
                {access.hasAccess ? 'Платный доступ активен' : 'Базовый режим'}
              </p>
            </div>

            <div className="stat-card">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">доступ до</p>
              <p className="mt-3 text-xl font-semibold text-white">{formatDate(access.accessUntil)}</p>
            </div>
          </div>

          <div className="mt-6 rounded-[1.7rem] border border-white/8 bg-black/15 p-5 text-sm leading-7 text-[var(--text-muted)]">
            Если дата пустая или уже прошла, аккаунт работает в бесплатном режиме: каталог и предпрослушка остаются, а скачивание и закрытые разделы отключаются.
          </div>

          <Link href="/pay" className="primary-button mt-6">
            <Crown className="h-4 w-4" />
            {access.hasAccess ? 'Продлить подписку' : 'Оформить подписку 300 ₽'}
          </Link>
        </section>

        <section className="panel-card p-6 md:p-8">
          <p className="section-kicker">personal tools</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">Что доступно сейчас</h2>

          <div className="mt-8 space-y-4">
            <div className="stat-card">
              <p className="font-semibold text-white">Бесплатно</p>
              <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                Поиск, фильтры, просмотр карточек треков, предпрослушка и личная коллекция после входа.
              </p>
            </div>

            <div className="stat-card">
              <p className="font-semibold text-white">По подписке</p>
              <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                Полное прослушивание, скачивание, чарты, плейлисты и остальные закрытые разделы платформы.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/collection" className="secondary-button">
              <Heart className="h-4 w-4" />
              Открыть коллекцию
            </Link>
            <Link href="/tracks" className="secondary-button">
              <Sparkles className="h-4 w-4" />
              Вернуться к трекам
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
