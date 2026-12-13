'use client';

import Image from 'next/image';
import { Disc3 } from 'lucide-react';
import { useState } from 'react';
import type { Playlist } from '@/app/lib/types';
import styles from './PlaylistCover.module.css';

// The API and old local snapshots both use root-relative media paths.
function resolveThumbnail(thumbnail: string) {
  if (!thumbnail?.trim()) return null;
  try {
    const url = new URL(thumbnail.trim(), 'https://muzvizor.com/');
    if (url.username || url.password || url.port || !['https:', 'http:'].includes(url.protocol)) {
      return null;
    }
    if (
      !(url.hostname === 'muzvizor.com' && url.pathname.startsWith('/media/')) &&
      url.hostname !== 'storage.yandexcloud.net'
    )
      return null;
    url.protocol = 'https:';
    return url.href;
  } catch {
    return null;
  }
}

const sizes = {
  row: '(max-width: 640px) 36px, 42px',
  card: '(max-width: 640px) 48vw, (max-width: 1150px) 32vw, 24vw',
  detail: '(max-width: 640px) 72px, 112px',
};

type Props = {
  playlist: Pick<Playlist, 'id' | 'thumbnail'>;
  variant: keyof typeof sizes;
  children?: React.ReactNode;
};

export default function PlaylistCover({ playlist, variant, children }: Props) {
  const src = resolveThumbnail(playlist.thumbnail);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const frame =
    variant === 'row' ? 'playlist-small-art' : variant === 'card' ? 'playlist-art' : styles.detail;

  return (
    <span className={`${styles.frame} ${frame} art-${playlist.id % 5}`} aria-hidden="true">
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt=""
          fill
          className={styles.image}
          sizes={sizes[variant]}
          loading={variant === 'detail' ? 'eager' : 'lazy'}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Disc3 size={variant === 'row' ? 23 : variant === 'card' ? 64 : 40} />
      )}
      {children}
    </span>
  );
}
