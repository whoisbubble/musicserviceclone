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
    <article className="panel-card overflow-hidden p-3 md:p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                void handlePlay();
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--accent-strong)] hover:bg-white/10 transition"
              title="Play/Pause"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
            
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="safe-text text-base font-medium text-white truncate">
                  {track.title}
                </h3>
                <div className="flex items-center gap-1.5 opacity-80">
                  {stageInfo && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 border border-white/10 rounded-md text-white/70">{stageInfo.label}</span>}
                  {track.hit_year && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 border border-white/10 rounded-md text-white/70">hit {track.hit_year}</span>}
                  {track.in_top && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 border border-white/10 rounded-md text-[var(--accent-strong)]">top pick</span>}
                </div>
              </div>
              <p className="safe-text text-xs uppercase tracking-widest text-[var(--text-soft)] truncate mt-0.5">
                {track.artist}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-[var(--text-soft)] pl-13">
            <span>Жанр: <strong className="text-white/90">{track.genre?.name || '—'}</strong></span>
            <span>BPM/Key: <strong className="text-white/90">{track.bpm || '—'} / {track.key || '—'}</strong></span>
            <span>Язык: <strong className="text-white/90">{track.language === 'RUS' ? 'русский' : 'english'}</strong></span>
            <span>Длительность: <strong className="text-white/90">{trackDuration}</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-2 xl:pl-4 pl-13">
          <button onClick={handleDownload} className="secondary-button !px-3 !py-1.5 !text-xs !rounded-lg" title="Скачать">
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Скачать
          </button>
          
          <CollectionToggleButton track={track} compact />
        </div>
      </div>

      {isPlaying && duration > 0 && (
        <div className="mt-3 pl-13">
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
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full border border-white/8 bg-white/5
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:h-3
              [&::-webkit-slider-thumb]:w-3
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:border-0
              [&::-webkit-slider-thumb]:bg-[var(--text-strong)]"
            style={{
              background: `linear-gradient(to right, var(--text-strong) 0%, var(--text-strong) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.05) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.05) 100%)`,
            }}
          />
          <div className="mt-1 flex items-center justify-between text-[10px] text-[var(--text-soft)]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      )}
    </article>
  );
}
