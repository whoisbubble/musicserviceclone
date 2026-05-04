'use client';

import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const navItems = [
  { href: '/tracks', label: 'Треки' },
  { href: '/chart', label: 'Чарт' },
  { href: '/playlists', label: 'Плейлисты' },
  { href: '/events', label: 'Архивы' },
  { href: '/account', label: 'Кабинет' },
];

export default function Header() {
  const pathname = usePathname();
  const access = useAccessState();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-700 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/tracks" className="text-xl font-semibold tracking-tight text-white md:text-2xl">
              BOSTONCREW.RU
            </Link>
            <p className="mt-1 text-sm text-slate-400">
              Музыкальная база для своих: бесплатно можно смотреть, подписка открывает весь функционал.
            </p>
          </div>

          <div className="panel-card flex flex-wrap items-center gap-3 px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Статус</p>
              <p className="text-sm font-medium text-white">
                {access.hasAccess
                  ? 'Подписка активна'
                  : access.isAuthenticated
                    ? 'Бесплатный режим'
                    : 'Гость'}
              </p>
            </div>

            <div className="hidden h-10 w-px bg-slate-700 md:block" />

            <div className="min-w-[180px]">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Аккаунт</p>
              <p className="truncate text-sm text-slate-200">
                {access.email ?? 'Войдите, чтобы включить подписку'}
              </p>
            </div>

            {access.isAuthenticated ? (
              <button
                onClick={() => signOut({ callbackUrl: '/tracks' })}
                className="secondary-button"
              >
                Выйти
              </button>
            ) : (
              <Link href="/login" className="secondary-button">
                Войти
              </Link>
            )}

            <Link href="/pay" className="primary-button">
              Подписка 300 ₽
            </Link>
          </div>
        </div>

        <nav className="flex flex-wrap gap-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={isActive ? 'primary-button' : 'secondary-button'}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
