'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import PlaylistCover from './PlaylistCover';
import PlaylistArchiveButton from './PlaylistArchiveButton';
import { trackNoun } from './trackNoun';
import styles from './PlaylistCover.module.css';
import type { Playlist } from '@/app/lib/types';
export default function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <article className={styles.cardMedia}>
      <Link href={`/playlists/${playlist.id}`} className={`playlist-card ${styles.cardLink}`}>
        <PlaylistCover playlist={playlist} variant="card">
          <span className="playlist-open">
            <ArrowUpRight size={20} />
          </span>
        </PlaylistCover>
        <div className="playlist-info">
          <h2>{playlist.title}</h2>
          <p>
            {playlist.count} {trackNoun(playlist.count)}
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
      <PlaylistArchiveButton playlist={playlist} className={styles.cardDownload} />
    </article>
  );
}
