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
    try {
      for (const track of sampleTracks) {
        const audioId = track.audios?.[0]?.audio_id;
        if (!audioId) continue;

        window.open(api.getTrackDownloadUrl(audioId), '_blank');
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    } finally {
      setDownloading(false);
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
            className="primary-button"
            title="Скачать треки"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Скачивание...' : `Треки (${sampleTracks.length})`}
          </button>

          <button
            onClick={handleLegacyMethod}
            className="secondary-button"
            title="Старый метод генерации ссылки"
          >
            <FileQuestion className="h-4 w-4" />
            Архивный метод
          </button>
        </div>
      </div>

      {legacyMessage && (
        <div className="panel-card p-4 text-sm text-[var(--text-muted)]">
          <p className="font-semibold text-white">Архивный метод</p>
          <p className="mt-2 break-all">{legacyMessage}</p>
        </div>
      )}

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
