'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  Search,
  BarChart3,
  ListMusic,
  Beef,
  DownloadIcon,
  SearchSlash,
  Menu,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { signOut } from 'next-auth/react';

interface HeaderProps {
  isAuthenticated: boolean;
}

export default function Header({ isAuthenticated }: HeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const navItems = [
    { href: '/tracks', label: 'Поиск треков', icon: Search },
    { href: '/chart', label: 'Чарт', icon: BarChart3 },
    { href: '/playlists', label: 'Плейлисты', icon: ListMusic },
    { href: '/events', label: 'Event', icon: DownloadIcon },
    { href: '/mussearch', label: 'MusSearch', icon: SearchSlash },
  ];

  const homeHref = isAuthenticated ? '/tracks' : '/';

  const authButton = isAuthenticated ? (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="flex items-center gap-2 px-4 py-2 ml-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
    >
      <LogOut className="w-4 h-4" />
      <span className="text-sm font-medium hidden sm:inline">Выйти</span>
    </button>
  ) : (
    <Link
      href="/login"
      className="flex items-center gap-2 px-4 py-2 ml-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
    >
      <LogIn className="w-4 h-4" />
      <span className="text-sm font-medium hidden sm:inline">Вход</span>
    </Link>
  );

  if (isMobile) {
    return (
      <header className="border-b bg-white sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link href={homeHref} className="flex items-center gap-2">
              <Beef className="w-7 h-7 text-purple-600" />
              <span className="text-lg font-black tracking-tight truncate max-w-[150px]">
                BOSTONCREW.RU
              </span>
            </Link>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  <LogIn className="w-4 h-4" />
                </Link>
              )}

              {isAuthenticated && (
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              )}
            </div>
          </div>

          {isAuthenticated && isMobileMenuOpen && (
            <nav className="absolute left-0 right-0 top-full bg-white border-b shadow-lg p-4 space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition w-full ${
                      isActive ? 'bg-purple-100 text-purple-700' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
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
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href={homeHref} className="flex items-center gap-2">
            <Beef className="w-7 h-7 text-purple-600" />
            <span className="text-xl font-black tracking-tight">BOSTONCREW.RU</span>
          </Link>

          <nav className="flex items-center gap-1">
            {isAuthenticated &&
              navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                      isActive ? 'bg-purple-100 text-purple-700' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium hidden sm:inline">{item.label}</span>
                  </Link>
                );
              })}
            {authButton}
          </nav>
        </div>
      </div>
    </header>
  );
}

