'use client';

import { useEffect, useRef, useState } from 'react';
import { Track } from '@/app/lib/types';
import { usePlayUrl } from '@/app/hooks/usePlayUrl';
import { api } from '@/app/lib/api';
import { STAGES } from '@/app/lib/constants';
import { useAccessState } from '@/app/components/providers/AccessProvider';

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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const updateProgress = () => {
    if (audioRef.current && !isDragging) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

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
    return () => window.removeEventListener('trackPlay', handlePlayChange as EventListener);
  }, [track.id]);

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

  const handlePlay = () => {
    if (!streamUrl) return;

    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setCurrentTime(0);
      setIsPlaying(false);
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
      return;
    }

    window.dispatchEvent(new CustomEvent('trackPlay', { detail: track.id }));

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    } else {
      audioRef.current = new Audio(streamUrl);
      audioRef.current.play();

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
    progressInterval.current = window.setInterval(updateProgress, 100);
  };

  const handleDownload = () => {
    if (!audioId) return;
    window.open(api.getTrackDownloadUrl(audioId), '_blank');
  };

  return (
    <div className="ascii-panel p-4 md:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="ascii-kicker">track</span>
            {stageInfo && <span className="ascii-tag">{stageInfo.label}</span>}
            {track.hit_year && <span className="ascii-tag">hit {track.hit_year}</span>}
            {track.in_top && <span className="ascii-tag">top</span>}
          </div>

          <h3 className="text-lg font-bold uppercase tracking-[0.08em] text-[var(--text-strong)] md:text-xl">
            {track.title}
          </h3>
          <p className="mt-2 text-sm uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {track.artist}
          </p>

          <div className="mt-4 grid gap-2 text-xs uppercase tracking-[0.16em] text-[var(--text-soft)] md:grid-cols-2 xl:grid-cols-4">
            <div className="border border-[var(--line-main)] bg-[var(--bg-panel-3)] px-3 py-2">
              genre :: {track.genre?.name || '--'}
            </div>
            <div className="border border-[var(--line-main)] bg-[var(--bg-panel-3)] px-3 py-2">
              bpm/key :: {track.bpm} / {track.key || '--'}
            </div>
            <div className="border border-[var(--line-main)] bg-[var(--bg-panel-3)] px-3 py-2">
              lang :: {track.language === 'RUS' ? 'russian' : 'english'}
            </div>
            <div className="border border-[var(--line-main)] bg-[var(--bg-panel-3)] px-3 py-2">
              time :: {trackDuration}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:ml-6 md:flex-col">
          {streamUrl && (
            <>
              <button
                onClick={handlePlay}
                className={`ascii-button min-w-[132px] ${isPlaying ? 'ascii-button--solid' : 'ascii-button--ghost'}`}
                title={access.hasAccess ? 'Прослушать полностью' : 'Предпрослушка'}
              >
                {isPlaying ? 'Стоп' : access.hasAccess ? 'Слушать' : 'Предпрослушка'}
              </button>

              {access.hasAccess ? (
                <button
                  onClick={handleDownload}
                  className="ascii-button ascii-button--ghost min-w-[132px]"
                  title="Скачать"
                >
                  Скачать
                </button>
              ) : (
                <div className="rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-center text-xs leading-5 text-slate-400 md:max-w-[180px]">
                  Скачивание доступно по подписке
                </div>
              )}
            </>
          )}

          {urlLoading && (
            <div className="border border-[var(--line-main)] px-4 py-3 text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
              loading stream...
            </div>
          )}
        </div>
      </div>

      {isPlaying && duration > 0 && (
        <div className="mt-4 border-t border-[var(--line-main)] pt-4">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
            <span>{formatTime(currentTime)}</span>
            <span>signal / progress</span>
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
            className="h-2 w-full cursor-pointer appearance-none border border-[var(--line-main)] bg-[var(--bg-panel-3)]
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:h-3
              [&::-webkit-slider-thumb]:w-3
              [&::-webkit-slider-thumb]:border-0
              [&::-webkit-slider-thumb]:bg-[var(--accent)]
              [&::-moz-range-thumb]:h-3
              [&::-moz-range-thumb]:w-3
              [&::-moz-range-thumb]:border-0
              [&::-moz-range-thumb]:bg-[var(--accent)]"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(currentTime / duration) * 100}%, #181818 ${(currentTime / duration) * 100}%, #181818 100%)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
