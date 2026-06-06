'use client';

import Link from 'next/link';

import { usePathname } from 'next/navigation';
import { Disc3, Heart, Music2, Baby, Waves } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';

const navItems = [
  { href: '/tracks', label: 'Треки', icon: Music2 },
  { href: '/chart', label: 'Чарты', icon: Waves },
  { href: '/playlists', label: 'Плейлисты', icon: Disc3 },
  { href: '/collection', label: 'Коллекция', icon: Heart },
];

export default function Sidebar() {
  const pathname = usePathname();
  const access = useAccessState();

  return (
    <aside className="hidden min-h-screen w-[290px] shrink-0 px-5 py-6 xl:flex xl:flex-col">
      <Link href="/tracks" className="brand-lockup">
        <div className="brand-lockup__mark">
          <Baby className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="brand-lockup__eyebrow">music archive</div>
          <div className="truncate text-lg font-semibold text-white">BOSTONCREW.RU</div>
        </div>
      </Link>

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


    </aside>
  );
}
