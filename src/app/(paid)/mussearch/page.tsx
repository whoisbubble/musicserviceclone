'use client';

import { useState } from 'react';
import { Search, Download, Music, Clock, User, Loader2 } from 'lucide-react';

interface VideoResult {
  title: string;
  channel: string;
  duration: string;
  views: string;
  thumbnail: string;
  url: string;
}

export default function YTMusicPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VideoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);

  // Поиск видео
  const handleSearch = async () => {
    if (!query.trim()) return;
    
    setLoading(true);
    setError(null);
    setSearchAttempted(true);
    
    try {
      const response = await fetch(`/api/yt-search?action=search&q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      if (data.success) {
        setResults(data.results);
      } else {
        setResults([]);
        setError('Ничего не найдено');
      }
    } catch (err) {
      setError('Ошибка при поиске');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Скачивание MP3
  const handleDownload = async (videoUrl: string, videoId: string) => {
    setDownloadingId(videoId);
    
    try {
      const response = await fetch(`/api/yt-search?action=download&url=${encodeURIComponent(videoUrl)}`);
      const data = await response.json();
      
      if (data.success && data.downloadUrl) {
        window.open(data.downloadUrl, '_blank');
      } else {
        alert('Не удалось получить ссылку для скачивания');
      }
    } catch (err) {
      alert('Ошибка при скачивании');
      console.error(err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-4xl mx-auto space-y-8 p-4 py-12">

        {/* Состояние "Скоро..." */}
        {!searchAttempted && !loading && (
          <div className="text-center py-16 space-y-4">
            <div className="inline-block p-6 bg-purple-50 rounded-full">
              <Search className="w-12 h-12 text-purple-300" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-700">Скоро здесь появится поиск песен</h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Работаем над этим
            </p>
          </div>
        )}

        {/* Загрузка */}
        {loading && (
          <div className="text-center py-16">
            <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Ищем видео...</p>
          </div>
        )}

        {/* Результаты поиска */}
        {results.length > 0 && (
          <div className="space-y-6 animate-fadeIn">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <span className="w-1 h-6 bg-purple-600 rounded-full"></span>
              Найдено видео: {results.length}
            </h2>
            <div className="space-y-4">
              {results.map((video, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border hover:shadow-lg transition-all duration-300 p-4 flex gap-4 group"
                >
                  {/* Миниатюра с эффектом при наведении */}
                  <div className="relative w-32 h-20 flex-shrink-0 overflow-hidden rounded-lg">
                    {video.thumbnail ? (
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-purple-100 flex items-center justify-center">
                        <Music className="w-6 h-6 text-purple-400" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity"></div>
                  </div>

                  {/* Информация о видео */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg truncate group-hover:text-purple-600 transition">
                      {video.title}
                    </h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        {video.channel}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {video.duration || '3:45'}
                      </span>
                    </div>
                  </div>

                  {/* Кнопка скачивания */}
                  <button
                    onClick={() => handleDownload(video.url, `vid-${index}`)}
                    disabled={downloadingId === `vid-${index}`}
                    className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:opacity-90 disabled:opacity-50 flex items-center gap-2 transition self-center shadow-md hover:shadow-lg"
                  >
                    {downloadingId === `vid-${index}` ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    {downloadingId === `vid-${index}` ? 'Загрузка...' : 'MP3'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ничего не найдено */}
        {results.length === 0 && searchAttempted && !loading && !error && (
          <div className="text-center py-16 space-y-4">
            <div className="inline-block p-6 bg-gray-50 rounded-full">
              <Music className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-700">Ничего не найдено</h2>
            <p className="text-gray-500 max-w-md mx-auto">
              Попробуйте изменить запрос или ввести другое название
            </p>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}