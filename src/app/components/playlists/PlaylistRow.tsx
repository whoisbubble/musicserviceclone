'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import PlaylistCover from './PlaylistCover';
import PlaylistArchiveButton from './PlaylistArchiveButton';
import { trackNoun } from './trackNoun';
import type { Playlist } from '@/app/lib/types';
export default function PlaylistRow({ playlist }: { playlist: Playlist }) {
  return (
    <article className="playlist-row">
      <Link className="playlist-row-title" href={`/playlists/${playlist.id}`}>
        <PlaylistCover playlist={playlist} variant="row" />
        <div>
          <h2>{playlist.title}</h2>
          <p>
            {playlist.description ||
              (playlist.user_playlist ? 'Подборка пользователя' : 'Музыкальная подборка')}
          </p>
        </div>
      </Link>
      <span className="playlist-row-count">
        {playlist.count}
        <small> {trackNoun(playlist.count)}</small>
      </span>
      <time className="playlist-row-date">
        {playlist.date_updated ? new Date(playlist.date_updated).toLocaleDateString('ru-RU') : '—'}
      </time>
      <div className="playlist-row-actions">
        <PlaylistArchiveButton playlist={playlist} />
        <Link
          href={`/playlists/${playlist.id}`}
          className="icon-button"
          aria-label={`Открыть: ${playlist.title}`}
        >
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </article>
  );
}
