'use client';
import { Suspense } from 'react';
import { Download, Play } from 'lucide-react';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { useChart } from '@/app/hooks/useChart';
import { useLibraryParams } from '@/app/hooks/useLibraryParams';
import { usePlayer } from '@/app/components/providers/PlayerProvider';
import { useDownloads } from '@/app/components/providers/DownloadProvider';
function ChartContent() {
  const { params, update } = useLibraryParams();
  const period = params.get('period') === 'week' ? 'week' : 'month';
  const { data, isLoading, error, refetch } = useChart(period);
  const player = usePlayer();
  const downloads = useDownloads();
  const tracks = data?.map((item) => item.track) || [];
  return (
    <div className="library-page">
      <div className="page-heading">
        <div>
          <h1>
            Чарты<span className="heading-dot">.</span>
          </h1>
          <p>Треки, которые выбирают чаще всего.</p>
        </div>
        <button
          className="secondary-button"
          disabled={!tracks.length}
          onClick={() =>
            downloads.start(
              '/api/charts/download',
              { period },
              `Чарт за ${period === 'month' ? 'месяц' : 'неделю'}`,
            )
          }
        >
          <Download size={16} />
          Скачать ZIP
        </button>
      </div>
      <div className="catalog-tabs">
        <button aria-pressed={period === 'month'} onClick={() => update({ period: 'month' })}>
          За месяц
        </button>
        <button aria-pressed={period === 'week'} onClick={() => update({ period: 'week' })}>
          За неделю
        </button>
        <span className="catalog-count">Топ {data?.length || 100}</span>
      </div>
      <div className="list-toolbar">
        <span>Рейтинг источника</span>
        <button
          className="text-button"
          disabled={!tracks.length}
          onClick={() => player.play(tracks[0], tracks)}
        >
          <Play size={14} />
          Слушать чарт
        </button>
      </div>
      {isLoading && <Loader />}
      {error && (
        <div className="error-state">
          Не удалось загрузить чарт.
          <button className="secondary-button" onClick={() => refetch()}>
            Повторить
          </button>
        </div>
      )}
      <div className="track-table">
        {data?.map((item) => (
          <div key={item.id} className="chart-row">
            <div className="chart-rank">
              {item.position}
              <small aria-label={`Изменение позиции: ${item.position_changed}`}>
                {item.position_changed > 0 ? '+' : ''}
                {item.position_changed || '—'}
              </small>
            </div>
            <TrackCard track={item.track} queue={tracks} />
          </div>
        ))}
      </div>
      {!isLoading && !error && !tracks.length && (
        <div className="empty-state">Источник пока не опубликовал чарт за этот период.</div>
      )}
    </div>
  );
}
export default function ChartPage() {
  return (
    <Suspense fallback={<Loader />}>
      <ChartContent />
    </Suspense>
  );
}
