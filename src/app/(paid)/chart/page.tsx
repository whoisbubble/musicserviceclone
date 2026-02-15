'use client';

import { useState } from 'react';
import { useChart } from '@/app/hooks/useChart';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { Calendar, TrendingUp, TrendingDown, Minus, Download } from 'lucide-react';

export default function ChartPage() {
  const [period, setPeriod] = useState<'month' | 'week'>('month');
  const { data: chartItems, isLoading, error } = useChart(period);
  const [downloading, setDownloading] = useState(false);

  const getPositionChange = (change: number) => {
    if (change > 0) return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (change < 0) return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };

  // Функция для скачивания всех треков чарта
  const handleDownloadAll = async () => {
    if (!chartItems?.length) return;
    
    setDownloading(true);
    try {
      // Просто открываем каждый трек в новой вкладке
      // (браузер спросит разрешение на множество вкладок)
      for (const item of chartItems) {
        const audioId = item.track.audios[0]?.audio_id;
        if (audioId) {
          // Получаем ссылку через API
          const response = await fetch(`/api/proxy?path=audios/${audioId}/play/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio_id: audioId })
          });
          const data = await response.json();
          if (data.url) {
            window.open(data.url, '_blank');
            // Небольшая задержка между открытиями
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }
      }
    } catch (error) {
      console.error('Download error:', error);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) return <Loader />;
  
  if (error) {
    return (
      <div className="text-center py-12 text-red-600">
        Ошибка загрузки чарта
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calendar className="w-6 h-6" />
          Топ 100 за {period === 'month' ? 'месяц' : 'неделю'}
        </h1>
        
        <div className="flex gap-2">
          {/* Кнопка переключения периода */}
          <button
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition
              ${period === 'month' 
                ? 'bg-purple-600 text-white' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
          >
            Месяц
          </button>
          
          {/* Кнопка скачивания всего чарта */}
          {chartItems && chartItems.length > 0 && (
            <button
              onClick={handleDownloadAll}
              disabled={downloading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Загрузка...' : 'Скачать все'}
            </button>
          )}
        </div>
      </div>

      {/* Список чарта */}
      <div className="space-y-3">
        {chartItems?.map((item) => (
          <div key={item.id} className="relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-12 text-center">
              <div className="text-lg font-bold text-gray-400">
                #{item.position}
              </div>
              <div className="flex justify-center">
                {getPositionChange(item.position_changed)}
              </div>
            </div>
            
            <div className="pl-16">
              <TrackCard track={item.track} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}