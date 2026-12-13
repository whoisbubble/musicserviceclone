'use client';
import { useParams } from 'next/navigation';
import Link from '@/app/components/layout/LibraryLink';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Play } from 'lucide-react';
import TrackCard, { TrackTableHead } from '@/app/components/tracks/TrackCard';
import PlaylistCover from '@/app/components/playlists/PlaylistCover';
import { trackNoun } from '@/app/components/playlists/trackNoun';
import Loader from '@/app/components/ui/Loader';
import { usePlayer } from '@/app/components/providers/PlayerProvider';
import { useDownloads } from '@/app/components/providers/DownloadProvider';
import type { Track, Playlist } from '@/app/lib/types';
export default function PlaylistDetailPage() {
  const id = String(useParams().id);
  const player = usePlayer();
  const downloads = useDownloads();
  const { data, isLoading, error, refetch } = useQuery<Playlist & { tracks: Track[] }>({
    queryKey: ['playlist-detail', id],
    queryFn: async ({ signal }) => {
      const r = await fetch(`/api/playlists/full?id=${encodeURIComponent(id)}`, { signal });
      if (!r.ok)
        throw new Error(r.status === 404 ? 'Плейлист не найден' : 'Не удалось загрузить плейлист');
      let value = await r.json();
      if (value.count > (value.tracks?.length || 0)) {
        const full = await fetch(
          `/api/playlists/full?id=${encodeURIComponent(id)}&limit=${Math.min(value.count, 5000)}`,
          { signal },
        );
        if (!full.ok) throw new Error('Не удалось получить все треки');
        value = await full.json();
      }
      return value;
    },
  });
  const tracks = data?.tracks || [];
  return (
    <div className="library-page">
      <div>
        <Link href="/playlists" className="text-button">
          <ArrowLeft size={16} />
          Все плейлисты
        </Link>
      </div>
      {isLoading && <Loader />}
      {error && (
        <div className="error-state" role="alert">
          <div>
            <h2>{error.message}</h2>
            <p>Попробуйте снова. Плеер продолжает работать.</p>
          </div>
          <button className="secondary-button" onClick={() => refetch()}>
            Повторить
          </button>
        </div>
      )}
      {data && (
        <>
          <div className="detail-heading">
            <PlaylistCover playlist={data} variant="detail" />
            <div>
              <h1>{data.title}</h1>
              {data.description && <p>{data.description}</p>}
              <p>
                {data.count} {trackNoun(data.count)}
              </p>
              <div className="detail-actions">
                <button
                  className="primary-button"
                  disabled={!tracks.length}
                  onClick={() => player.play(tracks[0], tracks)}
                >
                  <Play size={15} />
                  Слушать
                </button>
                <button
                  className="secondary-button"
                  disabled={!tracks.length}
                  onClick={() => downloads.start('/api/playlists/download', { id }, data.title)}
                >
                  <Download size={15} />
                  {tracks.length < data.count ? `ZIP доступных (${tracks.length})` : 'Скачать ZIP'}
                </button>
              </div>
            </div>
          </div>
          {tracks.length < data.count && (
            <div className="sync-strip">
              Источник показал {tracks.length} из {data.count} треков.
            </div>
          )}
          <div className="track-table">
            <TrackTableHead />
            {tracks.map((track, i) => (
              <TrackCard key={track.id} track={track} queue={tracks} index={i} />
            ))}
          </div>
          {!tracks.length && (
            <div className="empty-state">В этой подборке пока нет доступных треков.</div>
          )}
        </>
      )}
    </div>
  );
}
