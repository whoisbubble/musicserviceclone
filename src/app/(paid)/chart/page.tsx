'use client';

import { useState } from 'react';
import { Calendar, Download, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { useChart } from '@/app/hooks/useChart';
import { api } from '@/app/lib/api';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';

export default function ChartPage() {
  const access = useAccessState();
  const [period, setPeriod] = useState<'month' | 'week'>('month');
  const [downloading, setDownloading] = useState(false);
  const { data: chartItems, isLoading, error } = useChart(period);

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="Чарты доступны по подписке"
        description="Этот раздел показывает отборные чарты и скачивание подборками. В бесплатном режиме оставили открытым только основной каталог треков."
      />
    );
  }

  const getPositionChange = (change: number) => {
    if (change > 0) return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (change < 0) return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };

  const handleDownloadAll = async () => {
    if (!chartItems?.length) return;

    setDownloading(true);
    try {
      for (const item of chartItems) {
        const audioId = item.track.audios[0]?.audio_id;
        if (!audioId) continue;

        window.open(api.getTrackDownloadUrl(audioId), '_blank');
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    } catch (downloadError) {
      console.error('Download error:', downloadError);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) return <Loader />;

  if (error) {
    return <div className="py-12 text-center text-red-600">Ошибка загрузки чарта</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Calendar className="h-6 w-6" />
          Топ 100 за {period === 'month' ? 'месяц' : 'неделю'}
        </h1>

        <div className="flex gap-2">
          <button
            onClick={() => setPeriod('month')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              period === 'month'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Месяц
          </button>

          {chartItems && chartItems.length > 0 && (
            <button
              onClick={handleDownloadAll}
              disabled={downloading}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white transition hover:bg-green-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Загрузка...' : 'Скачать все'}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {chartItems?.map((item) => (
          <div key={item.id} className="relative">
            <div className="absolute left-0 top-1/2 w-12 -translate-y-1/2 text-center">
              <div className="text-lg font-bold text-gray-400">#{item.position}</div>
              <div className="flex justify-center">{getPositionChange(item.position_changed)}</div>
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
