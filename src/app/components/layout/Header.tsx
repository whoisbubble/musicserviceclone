'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Search,
  BarChart3,
  ListMusic,
  DownloadIcon,
  SearchSlash,
  Menu,
  X,
  LogOut,
  Heart,
} from 'lucide-react';

interface HeaderProps {
  hasCodeAccess: boolean;
}

export default function Header({ hasCodeAccess }: HeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  async function leave() {
    await fetch('/api/access/logout', { method: 'POST' }).catch(() => null);
    window.location.href = '/login';
  }

  const navItems = [
    { href: '/tracks', label: 'Поиск треков', icon: Search },
    { href: '/chart', label: 'Чарт', icon: BarChart3 },
    { href: '/playlists', label: 'Плейлисты', icon: ListMusic },
    { href: '/events', label: 'Event', icon: DownloadIcon },
    { href: '/mussearch', label: 'MusSearch', icon: SearchSlash },
  ];

  if (!hasCodeAccess) return null;

  if (isMobile) {
    return (
      <header className="sticky top-0 z-50 border-b border-slate-700 bg-slate-950/95 backdrop-blur">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link href="/tracks" className="text-lg font-black tracking-tight text-slate-100">
              BOSTONCREW.RU
            </Link>

            <div className="flex items-center gap-2">
              <Link href="/pay" className="rounded-lg bg-purple-600 p-2 text-white" aria-label="Donate">
                <Heart className="h-4 w-4" />
              </Link>

              <button
                onClick={leave}
                className="rounded-lg bg-slate-800 p-2 text-slate-200"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>

              <button
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                className="rounded-lg bg-slate-800 p-2 text-slate-200"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {isMobileMenuOpen && (
            <nav className="absolute left-0 right-0 top-full space-y-2 border-b border-slate-700 bg-slate-950 p-4 shadow-lg">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 ${
                      isActive
                        ? 'bg-purple-600/25 text-purple-300'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-base font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-700 bg-slate-950/95 backdrop-blur">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/tracks" className="text-xl font-black tracking-tight text-slate-100">
            BOSTONCREW.RU
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 transition ${
                    isActive
                      ? 'bg-purple-600/20 text-purple-300'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-sm font-medium hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}

            <Link
              href="/pay"
              className="ml-2 flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-white transition hover:bg-purple-700"
            >
              <Heart className="h-4 w-4" />
              <span className="text-sm font-medium hidden sm:inline">Donate</span>
            </Link>

            <button
              onClick={leave}
              className="ml-2 flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-slate-200 transition hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-sm font-medium hidden sm:inline">Выйти</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
