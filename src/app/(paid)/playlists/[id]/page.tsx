'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  Archive,
  RefreshCw,
  FileQuestion,
} from 'lucide-react';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { api } from '@/app/lib/api';
import { generateArchiveUrl } from '@/app/lib/slugify';
import { Track } from '@/app/lib/types';
import { useAccessState } from '@/app/components/providers/AccessProvider';

interface PlaylistDetail {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  tracks: Track[];
  count: number;
}

interface ArchiveResponse {
  archive_link?: string;
  error?: string;
  status?: string;
}

export default function PlaylistDetailPage() {
  const access = useAccessState();
  const params = useParams();
  const playlistId = params.id as string;

  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [checkingArchive, setCheckingArchive] = useState(false);
  const [archiveLink, setArchiveLink] = useState<string | null>(null);
  const [checkAttempts, setCheckAttempts] = useState(0);
  const [autoChecking, setAutoChecking] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [legacyMessage, setLegacyMessage] = useState<string | null>(null);

  const stopAutoCheckRef = useRef(false);

  const SAMPLE_LIMIT = playlist?.count ?? 0;
  const sampleTracks = playlist?.tracks?.slice(0, SAMPLE_LIMIT) ?? [];

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const response = await fetch(`/api/playlists/full?id=${playlistId}`);
        const data = (await response.json()) as PlaylistDetail;

        let normalized = data;
        const loadedTracks = Array.isArray(data.tracks) ? data.tracks.length : 0;

        if (data?.count && loadedTracks < data.count) {
          const fullResponse = await fetch(
            `/api/playlists/full?id=${playlistId}&limit=${data.count}`
          );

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
      fetchPlaylist();
    }
  }, [playlistId]);

  const checkArchive = async (): Promise<ArchiveResponse> => {
    setArchiveError(null);

    try {
      const response = await fetch(
        `/api/proxy?path=playlists/${playlistId}/check_archive`
      );

      if (!response.ok) {
        if (response.status === 401) {
          return { error: 'Нет токена авторизации. Добавьте MUZVIZOR_TOKEN в .env.' };
        }

        return {
          error: `Ошибка API: ${response.status}. Попробуйте повторить через несколько секунд.`,
        };
      }

      return (await response.json()) as ArchiveResponse;
    } catch (error) {
      console.error('Ошибка проверки архива:', error);
      return { error: 'Не удалось проверить архив' };
    }
  };

  const handleApiCheck = async () => {
    if (!playlist) return;

    setCheckingArchive(true);
    setCheckAttempts(1);
    setArchiveError(null);
    setArchiveLink(null);
    setLegacyMessage(null);

    const result = await checkArchive();

    if (result.archive_link) {
      setArchiveLink(result.archive_link);
      window.open(result.archive_link, '_blank');
    } else if (result.error) {
      setArchiveError(result.error);
    } else {
      setArchiveError('Архив не найден через API');
    }

    setCheckingArchive(false);
  };

  const startAutoCheck = async (
    maxAttempts: number = 10,
    intervalMs: number = 2000
  ) => {
    if (!playlist) return;

    stopAutoCheckRef.current = false;
    setCheckingArchive(true);
    setAutoChecking(true);
    setArchiveLink(null);
    setArchiveError(null);
    setLegacyMessage(null);

    let attempts = 0;
    let found = false;

    while (attempts < maxAttempts && !found && !stopAutoCheckRef.current) {
      attempts += 1;
      setCheckAttempts(attempts);

      const result = await checkArchive();

      if (result.archive_link) {
        setArchiveLink(result.archive_link);
        found = true;
        window.open(result.archive_link, '_blank');
        break;
      }

      if (result.error && result.error.includes('токена')) {
        setArchiveError(result.error);
        break;
      }

      if (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      }
    }

    setCheckingArchive(false);
    setAutoChecking(false);

    if (!found && !archiveError && !stopAutoCheckRef.current) {
      setArchiveError(
        `Архив не найден после ${maxAttempts} попыток. Попробуйте увеличить количество попыток.`
      );
    }
  };

  const stopAutoCheck = () => {
    stopAutoCheckRef.current = true;
    setAutoChecking(false);
    setCheckingArchive(false);
  };

  const handleLegacyMethod = () => {
    if (!playlist) return;

    const archiveUrl = generateArchiveUrl(playlist.id, playlist.title);
    setLegacyMessage(`Пробуем открыть: ${archiveUrl}`);
    window.open(archiveUrl, '_blank');
  };

  const handleDownloadAll = async () => {
    if (!sampleTracks.length) return;

    setDownloading(true);
    try {
      for (const track of sampleTracks) {
        const audioId = track.audios?.[0]?.audio_id;
        if (audioId) {
          const url = await api.getTrackDownloadUrl(audioId);
          if (url) {
            window.open(url, '_blank');
            await new Promise((resolve) => setTimeout(resolve, 300));
          }
        }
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
      <div className="py-12 text-center">
        <p className="text-gray-500">Плейлист не найден</p>
        <Link href="/playlists" className="mt-4 inline-block text-purple-600 hover:underline">
          ← Вернуться к плейлистам
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/playlists" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-5 w-5" />
          Назад
        </Link>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            onClick={handleDownloadAll}
            disabled={downloading || !sampleTracks.length}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white transition hover:bg-green-700 disabled:opacity-50"
            title="Скачать треки"
          >
            <Download className="h-4 w-4" />
            {downloading
              ? 'Скачивание...'
              : `Треки (${sampleTracks.length} из ${playlist.count})`}
          </button>

          <button
            onClick={handleLegacyMethod}
            className="flex items-center gap-2 rounded-lg bg-gray-600 px-4 py-2 text-white transition hover:bg-gray-700"
            title="Старый метод генерации ссылки"
          >
            <FileQuestion className="h-4 w-4" />
            Архивный метод
          </button>
        </div>
      </div>

      {archiveLink && (
        <div className="rounded border border-green-400 bg-green-100 px-4 py-3 text-green-700">
          <p className="font-bold">Архив найден через API</p>
          <p>Скачивание начато. Если не открылось автоматически:</p>
          <a href={archiveLink} target="_blank" className="break-all text-sm underline" rel="noreferrer">
            {archiveLink}
          </a>
        </div>
      )}

      {archiveError && (
        <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
          <p className="font-bold">Ошибка API</p>
          <p>{archiveError}</p>
        </div>
      )}

      {legacyMessage && (
        <div className="rounded border border-yellow-400 bg-yellow-100 px-4 py-3 text-yellow-700">
          <p className="font-bold">Архивный метод</p>
          <p className="break-all text-sm">{legacyMessage}</p>
        </div>
      )}

      {autoChecking && !archiveError && (
        <div className="flex items-center gap-2 rounded border border-blue-400 bg-blue-100 px-4 py-3 text-blue-700">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Автоматический поиск... Попытка {checkAttempts}/10</span>
        </div>
      )}

      <div className="rounded-xl border bg-white p-6">
        <h1 className="mb-2 text-2xl font-bold">{playlist.title}</h1>
        {playlist.description && <p className="mb-4 text-gray-600">{playlist.description}</p>}

        {playlist.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={playlist.thumbnail} alt={playlist.title} className="w-full max-w-md rounded-lg" />
        )}

        <p className="mt-2 text-sm text-gray-500">Всего треков в плейлисте: {playlist.count}</p>
        <p className="mt-1 text-sm text-gray-500">Загружено в список: {sampleTracks.length}</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Образцы треков</h2>
        {sampleTracks.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>
    </div>
  );
}
