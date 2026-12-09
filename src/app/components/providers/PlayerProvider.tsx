'use client';

import { createContext, useContext, useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Disc3,
  ListMusic,
  X,
  LoaderCircle,
  Download,
  Repeat1,
  Shuffle,
} from 'lucide-react';
import { api } from '@/app/lib/api';
import type { Track } from '@/app/lib/types';
import CollectionToggleButton from '../collection/CollectionToggleButton';

type Selection = { track: Track; audioId: string };
type PlayerContextValue = {
  current: Selection | null;
  playing: boolean;
  loading: boolean;
  play: (track: Track, queue?: Track[], audioId?: string) => void;
  toggle: () => void;
};
const PlayerContext = createContext<PlayerContextValue | null>(null);
export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('PlayerProvider is missing');
  return context;
}
export function formatTime(value: number) {
  if (!Number.isFinite(value)) return '0:00';
  return `${Math.floor(value / 60)}:${Math.floor(value % 60)
    .toString()
    .padStart(2, '0')}`;
}
export default function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [current, setCurrent] = useState<Selection | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [showQueue, setShowQueue] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const restored = useRef(false);
  const resumeAt = useRef(0);
  const autoPlay = useRef(false);
  const snapshot = useRef({ current, queue, volume, repeat, shuffle });
  useEffect(() => {
    snapshot.current = { current, queue, volume, repeat, shuffle };
  }, [current, queue, volume, repeat, shuffle]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bc-player-v1') || 'null');
      if (saved?.current?.track?.id && typeof saved.current.audioId === 'string') {
        // Restore browser-only state after hydration; the server cannot read localStorage.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrent(saved.current);
        setQueue(Array.isArray(saved.queue) ? saved.queue : []);
        resumeAt.current = Math.max(0, Number(saved.time) || 0);
        setTime(resumeAt.current);
        setVolume(Math.max(0, Math.min(1, Number(saved.volume) || 0)));
        setRepeat(Boolean(saved.repeat));
        setShuffle(Boolean(saved.shuffle));
      }
    } catch {
      /* Corrupt/blocked storage must not prevent playback. */
    }
    restored.current = true;
    function persist() {
      if (!restored.current) return;
      try {
        localStorage.setItem(
          'bc-player-v1',
          JSON.stringify({
            ...snapshot.current,
            time: audio.current?.currentTime || resumeAt.current || 0,
          }),
        );
      } catch {
        /* Storage is optional. */
      }
    }
    const timer = setInterval(persist, 1000);
    window.addEventListener('pagehide', persist);
    return () => {
      persist();
      clearInterval(timer);
      window.removeEventListener('pagehide', persist);
    };
  }, []);
  const attempt = useCallback(() => {
    const element = audio.current;
    if (!element?.src) return;
    setError('');
    setLoading(true);
    if (element.error) {
      resumeAt.current = element.currentTime || resumeAt.current;
      element.load();
    }
    void element.play().catch((err: Error) => {
      if (err.name !== 'AbortError') {
        setError('Не удалось воспроизвести. Попробуйте ещё раз или выберите другой трек.');
        setLoading(false);
      }
    });
  }, []);
  const toggle = useCallback(() => {
    if (!audio.current) return;
    if (audio.current.paused) attempt();
    else audio.current.pause();
  }, [attempt]);
  const play = useCallback(
    (track: Track, list?: Track[], audioId?: string) => {
      const selected = audioId || track.audios?.[0]?.audio_id;
      if (!selected) return;
      if (list) setQueue(list.filter((t) => t.audios?.length));
      if (current?.audioId === selected) {
        toggle();
        return;
      }
      autoPlay.current = true;
      resumeAt.current = 0;
      setTime(0);
      setDuration(0);
      setError('');
      setCurrent({ track, audioId: selected });
    },
    [current, toggle],
  );
  const index = queue.findIndex((track) => track.id === current?.track.id);
  const move = useCallback(
    (direction: number) => {
      const target =
        shuffle && queue.length > 1
          ? (index + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length
          : index + direction;
      const next = queue[target];
      if (next) play(next);
    },
    [queue, index, play, shuffle],
  );
  useEffect(() => {
    if (current && autoPlay.current) attempt();
  }, [current, attempt]);
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (
        target.closest('input, textarea, select, button, a, [contenteditable="true"]') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.code === 'Escape') setShowQueue(false);
      if (event.code === 'Space' && current) {
        event.preventDefault();
        toggle();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [current, toggle]);
  useEffect(() => {
    if (!current || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.track.title,
      artist: current.track.artist,
      album: 'Boston Crew',
    });
    navigator.mediaSession.setActionHandler('play', attempt);
    navigator.mediaSession.setActionHandler('pause', () => audio.current?.pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => move(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => move(-1));
    return () => {
      for (const action of ['play', 'pause', 'nexttrack', 'previoustrack'] as MediaSessionAction[])
        navigator.mediaSession.setActionHandler(action, null);
    };
  }, [current, attempt, move]);
  return (
    <PlayerContext.Provider value={{ current, playing, loading, play, toggle }}>
      {children}
      <audio
        ref={audio}
        src={current ? api.getTrackUrl(current.audioId) : undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPlaying={() => setLoading(false)}
        onWaiting={() => setLoading(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setTime(audio.current?.currentTime || 0)}
        onLoadedMetadata={() => {
          const length = Number.isFinite(audio.current?.duration) ? audio.current!.duration : 0;
          setDuration(length);
          if (resumeAt.current && audio.current && length) {
            audio.current.currentTime = Math.min(resumeAt.current, length);
            resumeAt.current = 0;
          }
        }}
        onEnded={() => {
          setPlaying(false);
          if (repeat && audio.current) {
            audio.current.currentTime = 0;
            attempt();
          } else move(1);
        }}
        onError={() => {
          setPlaying(false);
          setLoading(false);
          setError('Источник не отдал аудио. Повторите попытку или выберите другой трек.');
        }}
      />
      <section className="player" aria-label="Музыкальный плеер">
        {error && (
          <div className="player-error" role="alert">
            {error}
            <button onClick={attempt}>Повторить</button>
            <button
              className="icon-button"
              aria-label="Закрыть сообщение"
              onClick={() => setError('')}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="player-track">
          <div className={`player-art ${playing ? 'is-playing' : ''}`}>
            <Disc3 size={28} />
          </div>
          <div className="min-w-0">
            <strong>{current?.track.title || 'Всё начинается с одного трека'}</strong>
            <span>{current?.track.artist || 'Выберите музыку и нажмите play'}</span>
          </div>
          {current && <CollectionToggleButton track={current.track} compact />}
        </div>
        <div className="player-center">
          <div className="player-controls">
            <button
              className="icon-button"
              aria-label="Перемешать очередь"
              aria-pressed={shuffle}
              onClick={() => setShuffle(!shuffle)}
            >
              <Shuffle size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="Предыдущий трек"
              disabled={index <= 0}
              onClick={() => move(-1)}
            >
              <SkipBack size={18} />
            </button>
            <button
              className="player-play"
              aria-label={playing ? 'Пауза' : 'Воспроизвести'}
              disabled={!current}
              onClick={toggle}
            >
              {loading ? (
                <LoaderCircle size={20} className="animate-spin" />
              ) : playing ? (
                <Pause size={20} fill="currentColor" />
              ) : (
                <Play size={20} fill="currentColor" />
              )}
            </button>
            <button
              className="icon-button"
              aria-label="Следующий трек"
              disabled={!queue.length || (!shuffle && (index < 0 || index >= queue.length - 1))}
              onClick={() => move(1)}
            >
              <SkipForward size={18} />
            </button>
            <button
              className="icon-button"
              aria-label="Повтор трека"
              aria-pressed={repeat}
              onClick={() => setRepeat(!repeat)}
            >
              <Repeat1 size={17} />
            </button>
          </div>
          <div className="player-progress">
            <span>{formatTime(time)}</span>
            <input
              aria-label="Позиция воспроизведения"
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(time, duration || 1)}
              disabled={!duration}
              onChange={(event) => {
                if (audio.current) {
                  audio.current.currentTime = Number(event.target.value);
                  setTime(Number(event.target.value));
                }
              }}
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>
        <div className="player-tools">
          {current && (
            <a
              className="icon-button"
              href={api.getTrackDownloadUrl(
                current.audioId,
                `${current.track.artist} - ${current.track.title}`,
              )}
              target="_blank"
              rel="noreferrer"
              aria-label="Скачать текущий трек"
              title="Скачать текущий трек"
            >
              <Download size={18} />
            </a>
          )}
          <button
            className="icon-button"
            aria-label={volume ? 'Выключить звук' : 'Включить звук'}
            onClick={() => setVolume(volume ? 0 : 0.75)}
          >
            {volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <input
            aria-label="Громкость"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
          <button
            className="icon-button"
            aria-label="Очередь воспроизведения"
            aria-expanded={showQueue}
            onClick={() => setShowQueue(!showQueue)}
          >
            <ListMusic size={20} />
          </button>
        </div>
      </section>
      {showQueue && (
        <aside className="queue-panel" aria-label="Очередь">
          <div className="section-heading">
            <h2>Далее в очереди</h2>
            <button
              className="icon-button"
              aria-label="Закрыть очередь"
              onClick={() => setShowQueue(false)}
            >
              <X size={20} />
            </button>
          </div>
          {queue.length ? (
            queue.map((track, i) => (
              <button
                key={track.id}
                className={`queue-item ${track.id === current?.track.id ? 'active' : ''}`}
                onClick={() => play(track)}
              >
                <span>{i + 1}</span>
                <div>
                  <strong>{track.title}</strong>
                  <small>{track.artist}</small>
                </div>
                <Play size={16} />
              </button>
            ))
          ) : (
            <p className="muted">Запустите трек из каталога — следующие треки появятся здесь.</p>
          )}
        </aside>
      )}
    </PlayerContext.Provider>
  );
}
