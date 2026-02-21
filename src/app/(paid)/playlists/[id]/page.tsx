'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { ArrowLeft, Download, Archive, LucideCannabis, RefreshCw, FileQuestion } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/app/lib/api';
import { generateArchiveUrl } from '@/app/lib/slugify';
import { Track } from '@/app/lib/types';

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

  // Функция проверки архива через API
  const checkArchive = async (): Promise<ArchiveResponse> => {
    setArchiveError(null);
    try {
      const response = await fetch(`/api/proxy?path=playlists/${playlistId}/check_archive`);
      
      if (!response.ok) {
        if (response.status === 401) {
          return { error: 'Нет токена. У админа нет денег.' };
        }
        return { error: `Ошибка API: ${response.status}. Если плейлист большой, то понажимайте много раз с интервалом 3 секунды.` };
      }
      
      return await response.json();
    } catch (error) {
      console.error('Archive check error:', error);
      return { error: 'Failed to check archive' };
    }
  };

  // API проверка (один раз)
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

  // Автоматическая циклическая проверка
  const startAutoCheck = async (maxAttempts: number = 10, intervalMs: number = 2000) => {
    if (!playlist) return;
    
    setCheckingArchive(true);
    setAutoChecking(true);
    setArchiveLink(null);
    setArchiveError(null);
    setLegacyMessage(null);
    
    let attempts = 0;
    let found = false;
    
    while (attempts < maxAttempts && !found && autoChecking) {
      attempts++;
      setCheckAttempts(attempts);
      
      console.log(`🔍 Archive check attempt ${attempts}/${maxAttempts}`);
      
      const result = await checkArchive();
      
      if (result.archive_link) {
        console.log('✅ Archive found!', result.archive_link);
        setArchiveLink(result.archive_link);
        found = true;
        
        // Автоматически открываем ссылку
        window.open(result.archive_link, '_blank');
        break;
      } else if (result.error && result.error.includes('авторизация')) {
        setArchiveError(result.error);
        break; // Останавливаем при ошибке авторизации
      }
      
      if (attempts < maxAttempts) {
        // Ждем перед следующей попыткой
        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
    }
    
    setCheckingArchive(false);
    setAutoChecking(false);
    
    if (!found && !archiveError) {
      setArchiveError(`Архив не найден после ${maxAttempts} попыток. Возможно архив слишком большой, попробуй нажимать больше.`);
    }
  };

  // Остановка автоматической проверки
  const stopAutoCheck = () => {
    setAutoChecking(false);
    setCheckingArchive(false);
  };

  // Старый метод (генерация ссылки)
  const handleLegacyMethod = () => {
    if (!playlist) return;
    
    const archiveUrl = generateArchiveUrl(playlist.id, playlist.title);
    setLegacyMessage(`Пробуем: ${archiveUrl}`);
    window.open(archiveUrl, '_blank');
  };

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
        
        <div className="flex gap-2 flex-wrap justify-end">
          {/* 1. Зелёная кнопка - скачать образцы (всегда работает) */}
          <button
            onClick={handleDownloadAll}
            disabled={downloading || !playlist.tracks?.length}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
            title="Скачать демо-версии треков"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Скачивание...' : `📥 Образцы (${playlist.tracks?.length || 0})`}
          </button>

          {/* 2. Синяя кнопка - API проверка (с авторизацией) */}
          <button
            onClick={handleApiCheck}
            disabled={checkingArchive}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
            title="Проверить наличие архива через API (требуется токен)"
          >
            <Archive className="w-4 h-4" />
            {checkingArchive && !autoChecking ? 'Проверка...' : '🔍 API проверка'}
          </button>

          {/* 3. Фиолетовая кнопка - автоматический поиск */}
          {!autoChecking ? (
            <button
              onClick={() => startAutoCheck(10, 2000)}
              disabled={checkingArchive}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
              title="Автоматический поиск (10 попыток с интервалом)"
            >
              <RefreshCw className="w-4 h-4" />
              {checkingArchive ? 'Проверка...' : '🔄 Автопоиск'}
            </button>
          ) : (
            <button
              onClick={stopAutoCheck}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2"
            >
              ⏹ Стоп ({checkAttempts}/10)
            </button>
          )}

          {/* 4. Серая кнопка - старый метод (запасной) */}
          <button
            onClick={handleLegacyMethod}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition flex items-center gap-2"
            title="Старый метод генерации ссылки (может вернуть 404)"
          >
            <FileQuestion className="w-4 h-4" />
            📁 Старый метод
          </button>
        </div>
      </div>

      {/* Информационные сообщения */}
      {archiveLink && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          <p className="font-bold">✅ Архив найден через API!</p>
          <p>Скачивание начато. Если не открылось автоматически:</p>
          <a href={archiveLink} target="_blank" className="text-sm underline break-all">
            {archiveLink}
          </a>
        </div>
      )}

      {archiveError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p className="font-bold">❌ Ошибка API</p>
          <p>{archiveError}</p>
          {archiveError.includes('авторизация') && (
            <p className="text-sm mt-2">
              Добавьте MUZVIZOR_TOKEN в файл .env и перезапустите сервер
            </p>
          )}
        </div>
      )}

      {legacyMessage && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <p className="font-bold">⚠️ Старый метод</p>
          <p className="text-sm break-all">{legacyMessage}</p>
          <p className="text-sm mt-1">Если архив существует — начнётся скачивание, иначе увидите ошибку 404 от Yandex Cloud</p>
        </div>
      )}

      {autoChecking && !archiveError && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>Автоматический поиск... Попытка {checkAttempts}/10</span>
        </div>
      )}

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
        <p className="text-sm text-gray-500 mt-2">Всего треков: {playlist.count}</p>
      </div>

      {/* Список треков */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Образцы треков</h2>
        {playlist.tracks?.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
      </div>

      <div className="flex justify-center text-sm text-gray-400">
        <LucideCannabis className="w-4 h-4 mr-1" />
        <span>Пробуй разные методы — если не сработало сейчас, может сработать потом</span>
      </div>
    </div>
  );
}
