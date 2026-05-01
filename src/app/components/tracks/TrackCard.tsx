'use client';

import { Track } from '@/app/lib/types';
import { usePlayUrl } from '@/app/hooks/usePlayUrl';
import { Play, Download, Clock, Music2, Hash, Globe } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { STAGES } from '@/app/lib/constants';
import { api } from '@/app/lib/api';

interface TrackCardProps {
  track: Track;
}

export default function TrackCard({ track }: TrackCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressInterval = useRef<number | null>(null);
  const audioId = track.audios?.[0]?.audio_id;
  const { data: streamUrl, isLoading: urlLoading } = usePlayUrl(audioId);
  
  const stageInfo = STAGES.find(s => s.value === track.stage);
  
  const trackDuration = track.audios?.[0]?.length 
    ? Math.floor(track.audios[0].length / 60) + ':' + 
      Math.floor(track.audios[0].length % 60).toString().padStart(2, '0')
    : '—';

  // Форматирование времени для прогресс-бара
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Обновление прогресса
  const updateProgress = () => {
    if (audioRef.current && !isDragging) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  // Обработка перемотки
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  // Начало перетаскивания ползунка
  const handleSeekStart = () => {
    setIsDragging(true);
  };

  // Конец перетаскивания
  const handleSeekEnd = () => {
    setIsDragging(false);
  };

  // Слушаем глобальное событие о смене трека
  useEffect(() => {
    const handlePlayChange = (e: CustomEvent) => {
      if (e.detail !== track.id) {
        setIsPlaying(false);
        setCurrentTime(0);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        if (progressInterval.current) {
          clearInterval(progressInterval.current);
        }
      }
    };

    window.addEventListener('trackPlay', handlePlayChange as EventListener);
    
    return () => {
      window.removeEventListener('trackPlay', handlePlayChange as EventListener);
    };
  }, [track.id]);

  const handlePlay = () => {
    if (!streamUrl) return;

    if (isPlaying) {
      // Полная остановка и сброс
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setCurrentTime(0);
      setIsPlaying(false);
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    } else {
      // Сообщаем всем другим трекам, что они должны остановиться
      window.dispatchEvent(new CustomEvent('trackPlay', { detail: track.id }));
      
      // Запускаем текущий с начала
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      } else {
        audioRef.current = new Audio(streamUrl);
        audioRef.current.play();
        
        // Получаем длительность при загрузке метаданных
        audioRef.current.onloadedmetadata = () => {
          setDuration(audioRef.current?.duration || 0);
        };
        
        audioRef.current.onended = () => {
          setIsPlaying(false);
          setCurrentTime(0);
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
          }
          if (progressInterval.current) {
            clearInterval(progressInterval.current);
            progressInterval.current = null;
          }
        };
      }
      
      setIsPlaying(true);
      
      // Запускаем интервал обновления прогресса
    progressInterval.current = window.setInterval(updateProgress, 100);
    }
  };

  // Очищаем ресурсы при размонтировании
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, []);

  const handleDownload = () => {
    if (!audioId) return;
    window.open(api.getTrackDownloadUrl(audioId), '_blank');
  };

  return (
    <div className="bg-white rounded-xl border hover:shadow-lg transition p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-semibold text-lg">{track.title}</h3>
            {track.hit_year && (
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                ХИТ {track.hit_year}
              </span>
            )}
            {track.in_top && (
              <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                ТОП
              </span>
            )}
          </div>
          
          <p className="text-gray-600 mb-2">{track.artist}</p>
          
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
            {stageInfo && (
              <span className={`px-2 py-1 rounded-full ${stageInfo.color}`}>
                {stageInfo.label}
              </span>
            )}
            
            <span className="flex items-center gap-1">
              <Music2 className="w-3 h-3" />
              {track.genre?.name || '—'}
            </span>
            
            <span className="flex items-center gap-1">
              <Hash className="w-3 h-3" />
              {track.bpm} BPM / {track.key || '—'}
            </span>
            
            <span className="flex items-center gap-1">
              <Globe className="w-3 h-3" />
              {track.language === 'RUS' ? 'Русский' : 'English'}
            </span>
            
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {trackDuration}
            </span>
          </div>
        </div>

        <div className="flex gap-2 ml-4">
          {streamUrl && (
            <>
              <button
                onClick={handlePlay}
                className={`p-2 rounded-lg transition ${
                  isPlaying 
                    ? 'bg-purple-600 text-white hover:bg-purple-700' 
                    : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                }`}
                title="Прослушать"
              >
                <Play className="w-5 h-5" />
              </button>
              
              <button
                onClick={handleDownload}
                className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition"
                title="Скачать"
              >
                <Download className="w-5 h-5" />
              </button>
            </>
          )}
          {urlLoading && (
            <div className="p-2">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin"></div>
            </div>
          )}
        </div>
      </div>

      {/* Прогресс-бар (показываем только когда трек играет) */}
      {isPlaying && duration > 0 && (
        <div className="mt-4 pt-3 border-t">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 font-mono w-12">
              {formatTime(currentTime)}
            </span>
            
            <div className="flex-1 relative">
              <input
                type="range"
                min="0"
                max={duration}
                value={currentTime}
                onChange={handleSeek}
                onMouseDown={handleSeekStart}
                onMouseUp={handleSeekEnd}
                onTouchStart={handleSeekStart}
                onTouchEnd={handleSeekEnd}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-4
                  [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:bg-purple-600
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-webkit-slider-thumb]:shadow-md
                  [&::-moz-range-thumb]:w-4
                  [&::-moz-range-thumb]:h-4
                  [&::-moz-range-thumb]:bg-purple-600
                  [&::-moz-range-thumb]:border-0
                  [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:shadow-md"
                style={{
                  background: `linear-gradient(to right, #9333ea 0%, #9333ea ${(currentTime / duration) * 100}%, #e5e7eb ${(currentTime / duration) * 100}%, #e5e7eb 100%)`
                }}
              />
            </div>
            
            <span className="text-xs text-gray-500 font-mono w-12 text-right">
              {formatTime(duration)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
