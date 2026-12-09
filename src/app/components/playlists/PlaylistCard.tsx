'use client';

import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, Eye, ListMusic } from 'lucide-react';
import type { Playlist } from '@/app/lib/types';

interface PlaylistCardProps {
  playlist: Playlist;
}

export default function PlaylistCard({ playlist }: PlaylistCardProps) {
  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  return (
    <Link href={`/playlists/${playlist.id}`} className="group block">
      <article className="panel-card h-full overflow-hidden">
        {playlist.thumbnail ? (
          <div className="relative aspect-[16/10] overflow-hidden">
            <Image
              src={playlist.thumbnail}
              alt={playlist.title}
              fill
              className="object-cover transition duration-300 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute right-4 top-4 rounded-full border border-white/12 bg-black/30 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/80">
              playlist
            </div>
          </div>
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(255,122,61,.28),transparent_35%),linear-gradient(135deg,rgba(255,255,255,.09),rgba(255,255,255,.03))]">
            <ListMusic className="h-12 w-12 text-[var(--accent-strong)]" />
          </div>
        )}

        <div className="space-y-4 p-5">
          <div>
            <h3 className="clamp-2 text-xl font-semibold text-white">{playlist.title}</h3>
            <p className="clamp-2 mt-2 text-sm leading-6 text-[var(--text-muted)]">
              {playlist.description || 'Подборка без описания'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-black/15 px-3 py-2">
              <ListMusic className="h-3.5 w-3.5" />
              {playlist.count} треков
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-black/15 px-3 py-2">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(playlist.date_updated)}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-black/15 px-3 py-2">
              <Eye className="h-3.5 w-3.5" />
              открыть
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
