'use client';

import { Download } from 'lucide-react';
import type { Playlist } from '@/app/lib/types';
import { useDownloads } from '../providers/DownloadProvider';

export default function PlaylistArchiveButton({
  playlist,
  className = '',
}: {
  playlist: Playlist;
  className?: string;
}) {
  const downloads = useDownloads();
  return (
    <button
      type="button"
      className={`secondary-button ${className}`}
      disabled={!playlist.count}
      onClick={() =>
        downloads.start('/api/playlists/download', { id: String(playlist.id) }, playlist.title)
      }
      aria-label={`Скачать ZIP: ${playlist.title}`}
    >
      <Download size={15} />
      <span>ZIP</span>
    </button>
  );
}
