'use client';

import Link from 'next/link';
import { Heart, LibraryBig, Sparkles } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import TrackCard from '@/app/components/tracks/TrackCard';
import Loader from '@/app/components/ui/Loader';
import { useCollection } from '@/app/hooks/useCollection';

function formatUpdatedAt(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function CollectionPage() {
  const access = useAccessState();
  const { data, isLoading, error } = useCollection();

  if (!access.isAuthenticated) {
    return (
      <section className="hero-panel mx-auto max-w-4xl p-8 text-center md:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-white/10 bg-white/10 text-white">
          <Heart className="h-7 w-7" />
        </div>
        <p className="section-kicker mt-6">personal collection</p>
        <h1 className="mt-3 text-3xl font-semibold text-white md:text-4xl">
          Коллекция доступна после входа
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
          Сохраняйте любимые треки в личный раздел и собирайте свой быстрый рабочий архив прямо внутри каталога.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="primary-button">
            Войти или создать аккаунт
          </Link>
          <Link href="/tracks" className="secondary-button">
            Открыть каталог
          </Link>
        </div>
      </section>
    );
  }

  if (isLoading) {
    return <Loader />;
  }

  if (error || !data) {
    return (
      <div className="panel-card p-8 text-center text-sm text-[var(--danger)]">
        Не удалось загрузить коллекцию.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="hero-panel p-6 md:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="section-kicker">curated vault</p>
            <h1 className="mt-3 text-3xl font-semibold text-white md:text-5xl">{data.title}</h1>
            <p className="mt-4 text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Здесь лежат сохранённые треки, к которым хочется возвращаться без повторного поиска. Кнопка сохранения доступна в карточках треков по всему сайту.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[320px]">
            <div className="stat-card">
              <div className="flex items-center gap-3">
                <Heart className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.22em] text-[var(--text-soft)]">
                  saved tracks
                </span>
              </div>
              <div className="mt-4 text-4xl font-semibold text-white">{data.trackCount}</div>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.22em] text-[var(--text-soft)]">
                  updated
                </span>
              </div>
              <div className="mt-4 text-lg font-semibold text-white">{formatUpdatedAt(data.updatedAt)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="panel-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="section-kicker">saved list</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Мои сохранённые треки</h2>
          </div>

          <Link href="/tracks" className="secondary-button">
            <LibraryBig className="h-4 w-4" />
            В каталог
          </Link>
        </div>

        {data.tracks.length === 0 ? (
          <div className="empty-state mt-6">
            Пока пусто. Откройте каталог и сохраните несколько треков в коллекцию.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {data.tracks.map((track) => (
              <TrackCard key={`${track.id}-${track.savedAt}`} track={track} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
