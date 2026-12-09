'use client';
import { Suspense } from 'react';
import Link from 'next/link';
import { Download, Play, Heart } from 'lucide-react';
import { useCollection } from '@/app/hooks/useCollection';
import { useLibraryParams } from '@/app/hooks/useLibraryParams';
import { usePlayer } from '@/app/components/providers/PlayerProvider';
import { useDownloads } from '@/app/components/providers/DownloadProvider';
import SearchBar from '@/app/components/ui/SearchBar';
import Loader from '@/app/components/ui/Loader';
import TrackCard, { TrackTableHead } from '@/app/components/tracks/TrackCard';
function CollectionContent() {
  const { data, isLoading, error, refetch } = useCollection();
  const { params, update } = useLibraryParams();
  const q = params.get('q') || '';
  const tracks = (data?.tracks || []).filter((t) =>
    `${t.title} ${t.artist}`.toLowerCase().includes(q.toLowerCase()),
  );
  const player = usePlayer();
  const downloads = useDownloads();
  return (
    <div className="library-page">
      <div className="page-heading">
        <div>
          <h1>
            Моя коллекция<span className="heading-dot">.</span>
          </h1>
          <p>Твои находки. Сохранены в этом браузере.</p>
        </div>
        <button
          className="secondary-button"
          disabled={!tracks.length}
          onClick={() =>
            downloads.start(
              '/api/collection/download',
              { tracks: tracks.slice(0, 500) },
              'Моя коллекция',
            )
          }
        >
          <Download size={16} />
          Скачать ZIP
        </button>
      </div>
      <SearchBar
        initialValue={q}
        onSearch={(q) => update({ q })}
        placeholder="Найти в коллекции…"
      />
      <div className="list-toolbar">
        <span>
          {tracks.length} сохранённых треков
          {tracks.length > 500 ? ' · В ZIP попадут первые 500' : ''}
        </span>
        <button
          className="text-button"
          disabled={!tracks.length}
          onClick={() => player.play(tracks[0], tracks)}
        >
          <Play size={14} />
          Слушать коллекцию
        </button>
      </div>
      {isLoading && <Loader />}
      {error && (
        <div className="error-state">
          Не удалось прочитать коллекцию.<button onClick={() => refetch()}>Повторить</button>
        </div>
      )}
      {tracks.length > 0 && (
        <div className="track-table">
          <TrackTableHead />
          {tracks.map((track, i) => (
            <TrackCard key={track.id} track={track} queue={tracks} index={i} />
          ))}
        </div>
      )}
      {!isLoading && !error && !tracks.length && (
        <div className="empty-state">
          <Heart className="mx-auto mb-4" size={30} />
          <h2>{q ? 'Ничего не найдено' : 'Здесь будет твой звук'}</h2>
          <p>
            {q
              ? 'Попробуйте другой запрос.'
              : 'Нажимай на сердечко рядом с треком, чтобы добавить его сюда.'}
          </p>
          <Link className="secondary-button" href="/tracks">
            Найти музыку
          </Link>
        </div>
      )}
    </div>
  );
}
export default function CollectionPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CollectionContent />
    </Suspense>
  );
}
