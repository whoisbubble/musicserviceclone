'use client';
import Link from './LibraryLink';
import { usePathname } from 'next/navigation';
import { AudioLines, ArrowUpRight, Heart } from 'lucide-react';
import { navigation } from './Sidebar';
export default function Header() {
  const pathname = usePathname();
  const title = navigation.find((item) => pathname.startsWith(item.href))?.label || 'Boston Crew';
  return (
    <>
      <header className="topbar">
        <Link href="/tracks" className="mobile-brand" aria-label="Boston Crew — главная">
          <AudioLines size={25} />
          <strong>bostoncrew</strong>
        </Link>
        <div className="breadcrumbs">
          Библиотека <span>/</span>
          <strong>{title}</strong>
        </div>
        <Link className="topbar-collection" href="/collection">
          <Heart size={16} />
          Сохранённое
          <ArrowUpRight size={15} />
        </Link>
      </header>
      <nav className="mobile-nav" aria-label="Основная навигация">
        {navigation.map(({ href, short, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname.startsWith(href) ? 'page' : undefined}
          >
            <Icon size={20} />
            <span>{short}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
