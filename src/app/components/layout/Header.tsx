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

export default function Header() {
  const pathname = usePathname();
  const access = useAccessState();

  return (
    <header className="sticky top-0 z-40 border-b border-white/6 bg-[rgba(4,7,13,0.82)] backdrop-blur-2xl xl:hidden">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 md:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/tracks" className="brand-lockup">
            <div className="brand-lockup__mark">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="brand-lockup__eyebrow">music archive</div>
              <div className="truncate text-base font-semibold text-white">BOSTONCREW.RU</div>
            </div>
          </Link>

          {access.isAuthenticated ? (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/tracks' })}
              className="secondary-button px-4 py-3"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </button>
          ) : (
            <Link href="/login" className="secondary-button px-4 py-3">
              <LogIn className="h-4 w-4" />
              Войти
            </Link>
          )}
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`mobile-nav-chip ${isActive ? 'mobile-nav-chip--active' : ''}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
