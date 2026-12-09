'use client';
import Link from 'next/link';
import { Download, Disc3, ArrowUpRight } from 'lucide-react';
import type { Playlist } from '@/app/lib/types';
import { useDownloads } from '../providers/DownloadProvider';
export default function PlaylistRow({ playlist }: { playlist: Playlist }) {
  const downloads = useDownloads();
  return (
    <article className="playlist-row">
      <Link className="playlist-row-title" href={`/playlists/${playlist.id}`}>
        <span className={`playlist-small-art art-${playlist.id % 5}`}>
          <Disc3 size={23} />
        </span>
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
        <small> треков</small>
      </span>
      <time className="playlist-row-date">
        {playlist.date_updated ? new Date(playlist.date_updated).toLocaleDateString('ru-RU') : '—'}
      </time>
      <div className="playlist-row-actions">
        <button
          className="secondary-button"
          disabled={!playlist.count}
          onClick={() =>
            downloads.start('/api/playlists/download', { id: String(playlist.id) }, playlist.title)
          }
          aria-label={`Скачать ZIP: ${playlist.title}`}
        >
          <Download size={15} />
          <span>ZIP</span>
        </button>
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
