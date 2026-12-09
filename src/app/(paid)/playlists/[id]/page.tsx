'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download, FileQuestion } from 'lucide-react';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import { api } from '@/app/lib/api';
import { generateArchiveUrl } from '@/app/lib/slugify';
import type { Track } from '@/app/lib/types';

interface PlaylistDetail {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  tracks: Track[];
  count: number;
}

export default function PlaylistDetailPage() {
  const access = useAccessState();
  const params = useParams();
  const playlistId = params.id as string;

  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ status: string; progress: number; total: number } | null>(null);
  const [legacyMessage, setLegacyMessage] = useState<string | null>(null);

  const sampleTracks = playlist?.tracks ?? [];

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const response = await fetch(`/api/playlists/full?id=${playlistId}`);
        const data = (await response.json()) as PlaylistDetail;

        let normalized = data;
        const loadedTracks = Array.isArray(data.tracks) ? data.tracks.length : 0;

        if (data?.count && loadedTracks < data.count) {
          const fullResponse = await fetch(`/api/playlists/full?id=${playlistId}&limit=${data.count}`);

          if (fullResponse.ok) {
            const fullData = (await fullResponse.json()) as PlaylistDetail;
            const fullTracks = Array.isArray(fullData.tracks) ? fullData.tracks.length : 0;
            if (fullTracks > loadedTracks) {
              normalized = fullData;
            }
          }
        }

        setPlaylist(normalized);
      } catch (error) {
        console.error('Ошибка загрузки плейлиста:', error);
      } finally {
        setLoading(false);
      }
    };

    if (playlistId) {
      void fetchPlaylist();
    }
  }, [playlistId]);

  const handleLegacyMethod = () => {
    if (!playlist) return;

    const archiveUrl = generateArchiveUrl(playlist.id, playlist.title);
    setLegacyMessage(`Пробуем открыть архив по адресу: ${archiveUrl}`);
    window.open(archiveUrl, '_blank');
  };

  const handleDownloadAll = async () => {
    if (!sampleTracks.length) return;

    setDownloading(true);
    setDownloadProgress({ status: 'starting', progress: 0, total: 0 });

    try {
      const res = await fetch('/api/playlists/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: playlistId }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || 'Ошибка при запуске скачивания');
        setDownloading(false);
        setDownloadProgress(null);
        return;
      }

      const { jobId } = await res.json();

      // Начинаем пуллинг статуса
      const interval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/playlists/download?action=status&jobId=${jobId}`);
          if (statusRes.ok) {
            const statusData = await statusRes.json();
            
            if (statusData.status === 'error') {
              clearInterval(interval);
              alert(`Ошибка при скачивании: ${statusData.error}`);
              setDownloading(false);
              setDownloadProgress(null);
            } else if (statusData.status === 'ready') {
              clearInterval(interval);
              setDownloadProgress({ status: 'ready', progress: statusData.total, total: statusData.total });
              window.location.href = `/api/playlists/download?jobId=${jobId}`;
              setTimeout(() => {
                setDownloading(false);
                setDownloadProgress(null);
              }, 3000);
            } else {
              setDownloadProgress(statusData);
            }
          }
        } catch (err) {
          console.error('Polling error', err);
        }
      }, 2000);

    } catch (err) {
      alert('Ошибка при запуске скачивания');
      setDownloading(false);
      setDownloadProgress(null);
    }
  };

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="Детали плейлиста доступны по подписке"
        description="Внутренности плейлистов и скачивание подборок открываются только для активной подписки."
      />
    );
  }

  if (loading) return <Loader />;

  if (!playlist) {
    return (
      <div className="empty-state">
        Плейлист не найден. <Link href="/playlists" className="ascii-link">Вернуться к плейлистам</Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/playlists" className="secondary-button">
          <ArrowLeft className="h-4 w-4" />
          Назад к плейлистам
        </Link>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            onClick={handleDownloadAll}
            disabled={downloading || !sampleTracks.length}
            className="primary-button relative overflow-hidden"
            title="Скачать весь плейлист архивом"
          >
            <Download className="h-4 w-4 relative z-10" />
            <span className="relative z-10">
              {downloading 
                ? (downloadProgress?.status === 'zipping' 
                    ? 'Архивируем...' 
                    : `Скачиваем (${downloadProgress?.progress || 0}/${downloadProgress?.total || '?'})`)
                : `Скачать ZIP (${playlist?.count || sampleTracks.length})`}
            </span>
            {downloading && downloadProgress && downloadProgress.total > 0 && (
              <div 
                className="absolute left-0 top-0 bottom-0 bg-white/20 z-0 transition-all duration-500 ease-out" 
                style={{ width: `${(downloadProgress.progress / downloadProgress.total) * 100}%` }}
              />
            )}
          </button>
        </div>
      </div>

      <section className="hero-panel p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="section-kicker">playlist detail</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
              {playlist.title}
            </h1>
            {playlist.description && (
              <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
                {playlist.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
              <span className="rounded-full border border-white/10 bg-black/15 px-3 py-2">
                всего треков: {playlist.count}
              </span>
              <span className="rounded-full border border-white/10 bg-black/15 px-3 py-2">
                загружено в список: {sampleTracks.length}
              </span>
            </div>
          </div>

          {playlist.thumbnail && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={playlist.thumbnail}
              alt={playlist.title}
              className="w-full rounded-[1.8rem] border border-white/10 object-cover"
            />
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-white">Треки из подборки</h2>
        {sampleTracks.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </section>
    </div>
  );
}
