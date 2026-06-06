'use client';

import Link from 'next/link';

import { usePathname } from 'next/navigation';
import { ListMusic, Bookmark, Headphones, Radio, User, Flame } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const navItems = [
  { href: '/tracks', label: 'Треки', icon: Headphones },
  { href: '/chart', label: 'Чарты', icon: Flame },
  { href: '/playlists', label: 'Плейлисты', icon: ListMusic },
  { href: '/collection', label: 'Коллекция', icon: Bookmark },
  { href: '/account', label: 'Кабинет', icon: User },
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
              <Radio className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-bold text-white">BOSTONCREW</div>
            </div>
          </Link>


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
