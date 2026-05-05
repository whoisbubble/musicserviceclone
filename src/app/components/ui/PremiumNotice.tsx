'use client';

import Link from 'next/link';
import { LockKeyhole, Sparkles } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';

interface PremiumNoticeProps {
  title: string;
  description: string;
}

export default function PremiumNotice({ title, description }: PremiumNoticeProps) {
  const access = useAccessState();

  return (
    <section className="hero-panel mx-auto max-w-4xl p-8 text-center md:p-12">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-white/10 bg-white/10 text-white">
        <LockKeyhole className="h-7 w-7" />
      </div>
      <p className="section-kicker mt-6">premium section</p>
      <h1 className="mt-3 text-3xl font-semibold text-white md:text-4xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
        {description}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {!access.isAuthenticated && (
          <Link href="/login" className="primary-button">
            Войти или создать аккаунт
          </Link>
        )}
        <Link href="/pay" className="secondary-button">
          Оформить подписку 300 ₽
        </Link>
        <Link href="/tracks" className="secondary-button">
          Вернуться к каталогу
        </Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="stat-card text-left">
          <p className="font-semibold text-white">Что доступно бесплатно</p>
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            Поиск, фильтры, просмотр карточек, предпрослушка и личная коллекция после входа.
          </p>
        </div>
        <div className="stat-card text-left">
          <p className="font-semibold text-white">Что открывает подписка</p>
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            Полное прослушивание, скачивание, чарты, плейлисты и остальные закрытые разделы сайта.
          </p>
        </div>
      </div>

      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-[var(--text-muted)]">
        <Sparkles className="h-4 w-4 text-[var(--accent-strong)]" />
        После оплаты статус обновится в личном кабинете.
      </div>
    </section>
  );
}
