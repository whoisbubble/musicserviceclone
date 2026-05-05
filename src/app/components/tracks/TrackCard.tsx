'use client';

import { useEffect, useRef, useState } from 'react';
import { Clock3, Download, Music2, Pause, Play, Waves } from 'lucide-react';
import CollectionToggleButton from '@/app/components/collection/CollectionToggleButton';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import { usePlayUrl } from '@/app/hooks/usePlayUrl';
import { api } from '@/app/lib/api';
import { STAGES } from '@/app/lib/constants';
import type { Track } from '@/app/lib/types';

interface TrackCardProps {
  track: Track;
}

export default function TrackCard({ track }: TrackCardProps) {
  const access = useAccessState();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressInterval = useRef<number | null>(null);
  const audioId = track.audios?.[0]?.audio_id;
  const { data: streamUrl, isLoading: urlLoading } = usePlayUrl(audioId);

  const stageInfo = STAGES.find((stage) => stage.value === track.stage);
  const trackDuration = track.audios?.[0]?.length
    ? `${Math.floor(track.audios[0].length / 60)}:${Math.floor(track.audios[0].length % 60)
        .toString()
        .padStart(2, '0')}`
    : '--:--';

  const metaItems = [
    { label: 'жанр', value: track.genre?.name || '—' },
    { label: 'bpm / key', value: `${track.bpm || '—'} / ${track.key || '—'}` },
    { label: 'язык', value: track.language === 'RUS' ? 'русский' : 'english' },
    { label: 'длина', value: trackDuration },
  ];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const clearProgressTimer = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
  };

  const updateProgress = () => {
    if (audioRef.current && !isDragging) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(event.target.value);
    setCurrentTime(newTime);

    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  useEffect(() => {
    const handlePlayChange = (event: CustomEvent) => {
      if (event.detail !== track.id) {
        setIsPlaying(false);
        setCurrentTime(0);

        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }

        clearProgressTimer();
      }
    };

    window.addEventListener('trackPlay', handlePlayChange as EventListener);
    return () => window.removeEventListener('trackPlay', handlePlayChange as EventListener);
  }, [track.id]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      clearProgressTimer();
    };
  }, []);

  const handlePlay = async () => {
    if (!streamUrl) return;

    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      setCurrentTime(0);
      setIsPlaying(false);
      clearProgressTimer();
      return;
    }

    window.dispatchEvent(new CustomEvent('trackPlay', { detail: track.id }));

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      await audioRef.current.play();
    } else {
      const nextAudio = new Audio(streamUrl);
      audioRef.current = nextAudio;

      nextAudio.onloadedmetadata = () => {
        setDuration(nextAudio.duration || 0);
      };

      nextAudio.onended = () => {
        setIsPlaying(false);
        setCurrentTime(0);

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
        }

        clearProgressTimer();
      };

      await nextAudio.play();
    }

    setIsPlaying(true);
    progressInterval.current = window.setInterval(updateProgress, 120);
  };

  const handleDownload = () => {
    if (!audioId) return;
    window.open(api.getTrackDownloadUrl(audioId), '_blank');
  };

  return (
    <article className="panel-card overflow-hidden p-5 md:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="ascii-tag">track</span>
            {stageInfo && <span className="ascii-tag">{stageInfo.label}</span>}
            {track.hit_year && <span className="ascii-tag">hit {track.hit_year}</span>}
            {track.in_top && <span className="ascii-tag">top pick</span>}
          </div>

          <div className="mt-5 flex flex-wrap items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/8 text-[var(--accent-strong)]">
              {isPlaying ? <Waves className="h-6 w-6" /> : <Music2 className="h-6 w-6" />}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="safe-text text-2xl font-semibold tracking-[-0.03em] text-white md:text-3xl">
                {track.title}
              </h3>
              <p className="safe-text mt-2 text-sm uppercase tracking-[0.22em] text-[var(--text-soft)]">
                {track.artist}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metaItems.map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/8 bg-black/15 px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-soft)]">
                  {item.label}
                </p>
                <p className="mt-2 text-sm font-medium text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:w-[260px] xl:shrink-0">
          <div className="rounded-[1.6rem] border border-white/8 bg-black/15 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">режим</p>
                <p className="mt-2 text-sm font-medium text-white">
                  {access.hasAccess ? 'Полная версия' : 'Предпрослушка'}
                </p>
              </div>

              <div className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                <Clock3 className="mr-1 inline h-3.5 w-3.5" />
                {trackDuration}
              </div>
            </div>

            <div className="mt-4 grid gap-3">
              {streamUrl ? (
                <button
                  onClick={() => {
                    void handlePlay();
                  }}
                  className={isPlaying ? 'primary-button w-full justify-center' : 'secondary-button w-full justify-center'}
                  title={access.hasAccess ? 'Слушать полностью' : 'Предпрослушка'}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'Стоп' : access.hasAccess ? 'Слушать' : 'Предпрослушка'}
                </button>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/12 px-4 py-3 text-center text-sm text-[var(--text-soft)]">
                  {urlLoading ? 'Подготавливаем поток...' : 'Поток недоступен'}
                </div>
              )}

              {access.hasAccess ? (
                <button onClick={handleDownload} className="secondary-button w-full justify-center">
                  <Download className="h-4 w-4" />
                  Скачать
                </button>
              ) : (
                <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-3 text-center text-xs leading-5 text-[var(--text-soft)]">
                  Скачивание включается после подписки.
                </div>
              )}

              <CollectionToggleButton track={track} />
            </div>
          </div>
        </div>
      </div>

      {isPlaying && duration > 0 && (
        <div className="mt-5 border-t border-white/8 pt-5">
          <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
            <span>{formatTime(currentTime)}</span>
            <span>playback progress</span>
            <span>{formatTime(duration)}</span>
          </div>

          <input
            type="range"
            min="0"
            max={duration}
            value={currentTime}
            onChange={handleSeek}
            onMouseDown={() => setIsDragging(true)}
            onMouseUp={() => setIsDragging(false)}
            onTouchStart={() => setIsDragging(true)}
            onTouchEnd={() => setIsDragging(false)}
            className="h-2 w-full cursor-pointer appearance-none rounded-full border border-white/8 bg-white/8
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:border-0
              [&::-webkit-slider-thumb]:bg-[var(--accent)]
              [&::-moz-range-thumb]:h-4
              [&::-moz-range-thumb]:w-4
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:border-0
              [&::-moz-range-thumb]:bg-[var(--accent)]"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.08) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.08) 100%)`,
            }}
          />
        </div>
      )}
    </article>
  );
}
