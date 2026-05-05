'use client';

import { useState } from 'react';
import { Calendar, Download, Minus, TrendingDown, TrendingUp, Waves } from 'lucide-react';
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
        description="В этом разделе лежат отобранные рейтинги и подборки для скачивания. В бесплатном режиме открыт основной каталог треков."
      />
    );
  }

  const getPositionChange = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-[var(--text-soft)]" />;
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
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) return <Loader />;

  if (error) {
    return <div className="empty-state text-[var(--danger)]">Ошибка загрузки чарта.</div>;
  }

  return (
    <div className="space-y-7">
      <section className="hero-panel p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="section-kicker">top selection</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
              Топ 100 за {period === 'month' ? 'месяц' : 'неделю'}
            </h1>
            <p className="mt-4 text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Быстрый способ увидеть, что реально двигает площадки и что чаще всего заходит в подборки.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => setPeriod('month')}
                className={period === 'month' ? 'primary-button' : 'secondary-button'}
              >
                <Calendar className="h-4 w-4" />
                Месяц
              </button>
              <button
                onClick={() => setPeriod('week')}
                className={period === 'week' ? 'primary-button' : 'secondary-button'}
              >
                <Waves className="h-4 w-4" />
                Неделя
              </button>
            </div>
          </div>

          <div className="stat-card">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">bulk actions</p>
            <h2 className="mt-4 text-2xl font-semibold text-white">Скачать весь чарт одним проходом</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Кнопка пройдёт по трекам сверху вниз и откроет скачивание по очереди.
            </p>

            {chartItems && chartItems.length > 0 && (
              <button
                onClick={handleDownloadAll}
                disabled={downloading}
                className="primary-button mt-5"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Подготавливаем...' : 'Скачать всё'}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {chartItems?.map((item) => (
          <div key={item.id} className="grid gap-3 xl:grid-cols-[88px_minmax(0,1fr)] xl:items-center">
            <div className="panel-card flex items-center justify-between px-5 py-4 xl:flex-col xl:justify-center">
              <div className="text-2xl font-semibold text-white">#{item.position}</div>
              <div className="flex items-center gap-2 text-sm text-[var(--text-soft)]">
                {getPositionChange(item.position_changed)}
                <span>{item.position_changed === 0 ? 'без изменений' : Math.abs(item.position_changed)}</span>
              </div>
            </div>

            <TrackCard track={item.track} />
          </div>
        ))}
      </div>
    </div>
  );
}
