'use client';
import Link from './LibraryLink';
import { usePathname } from 'next/navigation';
import {
  AudioLines,
  Headphones,
  ChartNoAxesColumnIncreasing,
  Library,
  Heart,
  ArrowUpRight,
} from 'lucide-react';
import { useCollectionState } from '@/app/hooks/useCollection';
import { DONATE_URL } from '@/app/lib/constants';
export const navigation = [
  { href: '/tracks', label: 'Обзор музыки', short: 'Музыка', icon: Headphones },
  { href: '/chart', label: 'Чарты', short: 'Чарты', icon: ChartNoAxesColumnIncreasing },
  { href: '/playlists', label: 'Плейлисты', short: 'Плейлисты', icon: Library },
  { href: '/collection', label: 'Моя коллекция', short: 'Коллекция', icon: Heart },
];
export default function Sidebar() {
  const pathname = usePathname();
  const { data } = useCollectionState();
  return (
    <aside className="sidebar">
      <Link href="/tracks" className="brand">
        <span className="brand-mark">
          <AudioLines size={24} />
        </span>
        <span>
          boston<span className="brand-weight">crew</span>
          <small>Музыка для твоего сета</small>
        </span>
      </Link>
      <div className="nav-caption">Библиотека</div>
      <nav aria-label="Основная навигация">
        {navigation.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined}
            className="nav-link"
          >
            <Icon size={20} />
            <span>{label}</span>
            {href === '/collection' && Boolean(data?.trackIds.length) && (
              <small>{data?.trackIds.length}</small>
            )}
          </Link>
        ))}
      </nav>
      <div className="sidebar-note">
        <div className="mini-record" aria-hidden="true" />
        <h3>
          Твой следующий
          <br />
          любимый трек — здесь.
        </h3>
        <p>Слушай. Находи. Собирай своё.</p>
        <Link href="/playlists">
          Открыть подборки <ArrowUpRight size={16} />
        </Link>
      </div>
      <a className="support-link" href={DONATE_URL} target="_blank" rel="noreferrer">
        <Heart size={16} /> Поддержать проект <ArrowUpRight size={14} />
      </a>
      <div className="sidebar-bottom">
        <span className="avatar">BC</span>
        <div>
          <strong>Boston Crew</strong>
          <small>Независимая музыкальная библиотека</small>
        </div>
      </div>
    </aside>
  );
}
