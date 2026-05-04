'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface HeaderProps {
  hasCodeAccess: boolean;
}

const navItems = [
  { href: '/tracks', label: 'tracks' },
  { href: '/chart', label: 'chart' },
  { href: '/playlists', label: 'playlists' },
  { href: '/events', label: 'events' },
  { href: '/mussearch', label: 'mussearch' },
];

export default function Header({ hasCodeAccess }: HeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  async function leave() {
    await fetch('/api/access/logout', { method: 'POST' }).catch(() => null);
    window.location.href = '/login';
  }

  if (!hasCodeAccess) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line-main)] bg-[rgba(6,6,6,0.94)] backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-4 md:px-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <Link
                href="/tracks"
                className="block text-lg font-bold uppercase tracking-[0.26em] text-[var(--text-strong)] md:text-2xl"
              >
                [ BOSTONCREW.RU ]
              </Link>
              <p className="max-w-2xl text-[11px] uppercase tracking-[0.28em] text-[var(--text-soft)]">
                dark archive // music cloud // private access enabled
              </p>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <Link href="/pay" className="ascii-button ascii-button--solid">
                [ donate ]
              </Link>
              <button onClick={leave} className="ascii-button ascii-button--ghost">
                [ logout ]
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <Link href="/pay" className="ascii-button ascii-button--solid px-3 py-3">
                $
              </Link>
              <button onClick={leave} className="ascii-button ascii-button--ghost px-3 py-3">
                x
              </button>
              <button
                onClick={() => setIsMobileMenuOpen((value) => !value)}
                className="ascii-button ascii-button--ghost px-3 py-3"
              >
                {isMobileMenuOpen ? 'close' : 'menu'}
              </button>
            </div>
          </div>

          <nav className="hidden flex-wrap gap-2 md:flex">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`ascii-button ${isActive ? 'ascii-button--solid' : 'ascii-button--ghost'}`}
                >
                  {isActive ? '>' : ''}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {isMobileMenuOpen && (
            <nav className="ascii-panel grid gap-2 p-3 md:hidden">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`ascii-button justify-start ${isActive ? 'ascii-button--solid' : 'ascii-button--ghost'}`}
                  >
                    {isActive ? '> ' : ''}
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
