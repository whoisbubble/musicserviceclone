'use client';

import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Disc3, Heart, LogIn, LogOut, Music2, Sparkles, UserRound, Waves } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const navItems = [
  { href: '/tracks', label: 'Треки', icon: Music2 },
  { href: '/chart', label: 'Чарты', icon: Waves },
  { href: '/playlists', label: 'Плейлисты', icon: Disc3 },
  { href: '/collection', label: 'Коллекция', icon: Heart },
  { href: '/account', label: 'Кабинет', icon: UserRound },
];

export default function Sidebar() {
  const pathname = usePathname();
  const access = useAccessState();

  return (
    <aside className="hidden min-h-screen w-[290px] shrink-0 border-r border-white/6 bg-[rgba(5,8,15,0.8)] px-5 py-6 backdrop-blur-2xl xl:flex xl:flex-col">
      <Link href="/tracks" className="brand-lockup">
        <div className="brand-lockup__mark">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="brand-lockup__eyebrow">music archive</div>
          <div className="truncate text-lg font-semibold text-white">BOSTONCREW.RU</div>
        </div>
      </Link>

      <div className="hero-panel mt-8 p-5">
        <p className="section-kicker">club access</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Каталог, чарты и личные сохранёнки в одном месте
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
          Интерфейс собран под быстрый серфинг по трекам: посмотреть, послушать, сохранить и вернуться позже.
        </p>
      </div>

      <nav className="mt-8 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="panel-card mt-8 p-5">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--text-soft)]">статус</p>
        <p className="mt-3 text-lg font-semibold text-white">
          {access.hasAccess
            ? 'Подписка активна'
            : access.isAuthenticated
              ? 'Базовый режим'
              : 'Гостевой просмотр'}
        </p>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
          {access.hasAccess
            ? 'Скачивание и полное прослушивание открыты.'
            : 'Каталог открыт, а полный доступ включается подпиской.'}
        </p>

        <Link href="/pay" className="primary-button mt-5 w-full justify-center">
          Подписка 300 ₽
        </Link>
      </div>

      <div className="panel-card mt-auto p-5">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--text-soft)]">аккаунт</p>
        <p className="mt-3 truncate text-base font-medium text-white">
          {access.email ?? 'Войдите в личный кабинет'}
        </p>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
          Личная коллекция и статус доступа привязаны к вашему аккаунту.
        </p>

        {access.isAuthenticated ? (
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/tracks' })}
            className="secondary-button mt-5 w-full justify-center"
          >
            <LogOut className="h-4 w-4" />
            Выйти
          </button>
        ) : (
          <Link href="/login" className="secondary-button mt-5 w-full justify-center">
            <LogIn className="h-4 w-4" />
            Войти
          </Link>
        )}
      </div>
    </aside>
  );
}
