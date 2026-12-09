/* Remote catalogue artwork uses native images to support source/CDN changes without a build-time allowlist. */
/* eslint-disable @next/next/no-img-element */
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Disc3 } from 'lucide-react';
import type { Playlist } from '@/app/lib/types';
export default function PlaylistCard({ playlist }: { playlist: Playlist }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link href={`/playlists/${playlist.id}`} className="playlist-card">
      <div className={`playlist-art art-${playlist.id % 5}`}>
        {playlist.thumbnail && !failed ? (
          <img src={playlist.thumbnail} alt="" loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <Disc3 size={64} />
        )}
        <span className="playlist-open">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="playlist-info">
        <h2>{playlist.title}</h2>
        <p>
          {playlist.count} треков
          {playlist.date_updated && (
            <>
              {' '}
              ·{' '}
              {new Date(playlist.date_updated).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'short',
              })}
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
