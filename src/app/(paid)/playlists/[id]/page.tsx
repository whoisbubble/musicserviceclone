'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { ArrowLeft, Download, Archive, LucideCannabis } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/app/lib/api';
import { generateArchiveUrl } from '@/app/lib/slugify';

interface PlaylistDetail {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  tracks: Array<any>;
  count: number;
}

export default function PlaylistDetailPage() {
  const params = useParams();
  const playlistId = params.id as string;
  
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [tryingArchive, setTryingArchive] = useState(false);

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const response = await fetch(`/api/proxy?path=playlists/${playlistId}/`);
        const data = await response.json();
        setPlaylist(data);
      } catch (error) {
        console.error('Error loading playlist:', error);
      } finally {
        setLoading(false);
      }
    };
    
    if (playlistId) {
      fetchPlaylist();
    }
  }, [playlistId]);

  const handleDownloadAll = async () => {
    if (!playlist?.tracks?.length) return;
    
    setDownloading(true);
    try {
      for (const track of playlist.tracks) {
        const audioId = track.audios[0]?.audio_id;
        if (audioId) {
          const url = await api.getTrackUrl(audioId);
          if (url) {
            window.open(url, '_blank');
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        }
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleTryArchive = () => {
    if (!playlist) return;
    
    setTryingArchive(true);
    
    // Генерируем ссылку на основе ID и названия плейлиста
    const archiveUrl = generateArchiveUrl(playlist.id, playlist.title);
    
    // Открываем ссылку — если архив существует, скачается, если нет — будет 404
    window.open(archiveUrl, '_blank');
    
    // Просто убираем состояние через секунду (для визуальной обратной связи)
    setTimeout(() => setTryingArchive(false), 1000);
  };

  if (loading) return <Loader />;
  
  if (!playlist) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Плейлист не найден</p>
        <Link href="/playlists" className="text-purple-600 hover:underline mt-4 inline-block">
          ← Вернуться к плейлистам
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Шапка */}
      <div className="flex items-center justify-between">
        <Link href="/playlists" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
          Назад
        </Link>
        
        <div className="flex gap-2">
          {/* Новая кнопка "Попробовать скачать" — всегда активна, без проверок */}
          <button
            onClick={handleTryArchive}
            disabled={tryingArchive}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
            title="Попробовать скачать ZIP-архив (если он существует)"
          >
            <Archive className="w-4 h-4" />
            {tryingArchive ? 'Пробуем...' : `Попробовать скачать полный архив (${playlist.count || 0})`}
          </button>

          {/* Существующая кнопка скачивания треков */}
          <button
            onClick={handleDownloadAll}
            disabled={downloading || !playlist.tracks?.length}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Скачивание...' : `Скачать образцы треков (${playlist.tracks?.length || 0})`}
          </button>

        </div>
      </div>
      <div className="flex justify-center">
          <p className="opacity-40">Архив скачается, если он уже скачивался кем-либо на сайте muzvizor.com и для него найдётся ссылка через наш алгоритм, иначе ничего не произойдёт :/</p>
      </div>
            <div className="flex justify-center">
          <p className="opacity-40">Плейлисты достаточно защищены, так что мы испоользуем алгоритмы подбора и удачу, если не скачалось сейчас, может скачается потом? Попытай удачу</p><LucideCannabis className="opacity-40 ml-1"></LucideCannabis>
      </div>

      {/* Информация о плейлисте */}
      <div className="bg-white rounded-xl border p-6">
        <h1 className="text-2xl font-bold mb-2">{playlist.title}</h1>
        {playlist.description && (
          <p className="text-gray-600 mb-4">{playlist.description}</p>
        )}
        {playlist.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img 
            src={playlist.thumbnail} 
            alt={playlist.title}
            className="w-full max-w-md rounded-lg"
          />
        )}
      </div>

      {/* Список треков */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Образцы треков</h2>
        {playlist.tracks?.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>
    </div>
  );
}