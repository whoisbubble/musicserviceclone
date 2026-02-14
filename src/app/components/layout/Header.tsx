'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Disc, Search, BarChart3, ListMusic, Heart, Beef, BadgeRussianRuble, DownloadIcon, SearchIcon, SearchSlash } from 'lucide-react';
import { DONATE_URL } from '@/app/lib/constants';

export default function Header() {
  const pathname = usePathname();
  
  const navItems = [
    { href: '/tracks', label: 'Поиск треков', icon: Search },
    { href: '/chart', label: 'Чарт', icon: BarChart3 },
    { href: '/playlists', label: 'Плейлисты', icon: ListMusic },
    { href: '/events', label: 'Event', icon: DownloadIcon },
    { href: '/mussearch', label: 'MusSearch', icon: SearchSlash },
  ];

  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/tracks" className="flex items-center gap-2">
            <Beef className="w-7 h-7 text-purple-600" />
            <span className="text-xl font-black tracking-tight">
              BOSTONCREW.RU
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition
                    ${isActive 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'text-gray-600 hover:bg-gray-100'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">
                    {item.label}
                  </span>
                </Link>
              );
            })}
            
            <a
              href={DONATE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 ml-2 bg-pink-50 text-pink-600 rounded-lg hover:bg-pink-100 transition"
            >
              <BadgeRussianRuble className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">Бабки</span>
            </a>
          </nav>
        </div>
      </div>
    </header>
  );
}