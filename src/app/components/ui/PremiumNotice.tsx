'use client';

import Link from 'next/link';
import { useAccessState } from '@/app/components/providers/AccessProvider';

interface PremiumNoticeProps {
  title: string;
  description: string;
}

export default function PremiumNotice({ title, description }: PremiumNoticeProps) {
  const access = useAccessState();

  return (
    <div className="panel-card mx-auto max-w-3xl p-8 text-center">
      <p className="section-kicker">premium section</p>
      <h1 className="mt-3 text-3xl font-semibold text-white">{title}</h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-300">{description}</p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {!access.isAuthenticated && (
          <Link href="/login" className="primary-button">
            Войти или создать аккаунт
          </Link>
        )}
        <Link href="/pay" className="secondary-button">
          Оформить подписку 300 ₽
        </Link>
        <Link href="/tracks" className="secondary-button">
          Вернуться к трекам
        </Link>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900/70 p-4 text-left text-sm text-slate-300">
        <p className="font-medium text-white">Что доступно бесплатно</p>
        <p className="mt-2">Поиск треков, просмотр каталога и предпрослушка.</p>
        <p className="mt-3 font-medium text-white">Что открывает подписка</p>
        <p className="mt-2">Полное прослушивание, скачивание и все дополнительные разделы сайта.</p>
      </div>
    </div>
  );
}
