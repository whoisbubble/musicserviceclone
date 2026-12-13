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
import { downloadMp3 } from './downloadMp3';

type Selection = { track: Track; audioId: string };
const PLAYER = 'bc-player-v1';
const QUEUE = 'bc-player-queue-v1';
const POSITION = 'bc-player-position-v1';

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* A full or disabled store must not interrupt playback. */
  }
}

type PlayerContextValue = {
  current: Selection | null;
  playing: boolean;
  loading: boolean;
  play: (track: Track, queue?: Track[], audioId?: string) => void;
  download: (track: Track, audioId: string) => void;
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
  const [failedDownload, setFailedDownload] = useState<(Selection & { message: string }) | null>(
    null,
  );
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [restored, setRestored] = useState(false);
  const resumeAt = useRef(0);
  const autoPlay = useRef(false);
  useEffect(() => {
    const saved = read(PLAYER);
    // Restore browser-only state after hydration, including settings made before playing.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestored(true);
    if (!saved) return;
    if (Number.isFinite(saved.volume) && saved.volume > 0) setVolume(Math.min(1, saved.volume));
    setMuted(Boolean(saved.muted) || saved.volume === 0);
    setRepeat(Boolean(saved.repeat));
    setShuffle(Boolean(saved.shuffle));
    if (saved.current?.track?.id && typeof saved.current.audioId === 'string') {
      setCurrent(saved.current);
      // Older versions stored the queue and position in the main player record.
      const tracks = saved.queue ?? read(QUEUE);
      if (Array.isArray(tracks))
        setQueue(tracks.filter((track) => track?.id && track.audios?.[0]?.audio_id));
      const position = read(POSITION);
      const seconds =
        saved.time ?? (position?.audioId === saved.current.audioId ? position.time : 0);
      resumeAt.current = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
      setTime(resumeAt.current);
    }
  }, []);
  useEffect(() => {
    if (restored) save(PLAYER, { current, volume, muted, repeat, shuffle });
  }, [restored, current, volume, muted, repeat, shuffle]);
  useEffect(() => {
    if (restored) save(QUEUE, queue);
  }, [restored, queue]);
  useEffect(() => {
    const element = audio.current;
    if (!current || !element) return;
    const { audioId } = current;
    let last = -1;
    const persist = () => {
      const time = resumeAt.current || element.currentTime;
      if (time === last) return;
      save(POSITION, { audioId, time });
      last = time;
    };
    persist();
    const timer = setInterval(() => {
      if (!element.paused) persist();
    }, 5000);
    element.addEventListener('pause', persist);
    element.addEventListener('seeked', persist);
    window.addEventListener('pagehide', persist);
    return () => {
      clearInterval(timer);
      element.removeEventListener('pause', persist);
      element.removeEventListener('seeked', persist);
      window.removeEventListener('pagehide', persist);
    };
  }, [current]);
  const download = useCallback((track: Track, audioId: string) => {
    setFailedDownload(null);
    downloadMp3(track, audioId, (message) => setFailedDownload({ track, audioId, message }));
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
      if (list) {
        const playable = (item: Track) => Boolean(item.audios?.[0]?.audio_id);
        setQueue(list.every(playable) ? list : list.filter(playable));
      }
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
    if (!audio.current) return;
    audio.current.muted = muted;
    audio.current.volume = muted ? 0 : volume;
  }, [volume, muted]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.code === 'Escape') setShowQueue(false);
      const target = event.target as HTMLElement;
      if (
        target.closest('input, textarea, select, button, a, [contenteditable="true"]') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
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
    <PlayerContext.Provider value={{ current, playing, loading, play, toggle, download }}>
      {children}
      <audio
        ref={audio}
        src={current ? api.getTrackUrl(current.audioId) : undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPlaying={() => setLoading(false)}
        onWaiting={() => setLoading(true)}
        onPause={() => {
          setPlaying(false);
          setLoading(false);
        }}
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
        {(failedDownload || error) && (
          <div className="player-error" role="alert">
            <span className="break-words min-w-0">{failedDownload?.message || error}</span>
            <button
              onClick={
                failedDownload
                  ? () => download(failedDownload.track, failedDownload.audioId)
                  : attempt
              }
            >
              Повторить
            </button>
            <button
              className="icon-button"
              aria-label="Закрыть сообщение"
              onClick={() => (failedDownload ? setFailedDownload(null) : setError(''))}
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
              disabled={queue.length < 2 || (!shuffle && (index < 0 || index >= queue.length - 1))}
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
            <button
              className="icon-button"
              onClick={() => download(current.track, current.audioId)}
              aria-label="Скачать текущий трек"
              title="Скачать текущий трек"
            >
              <Download size={18} />
            </button>
          )}
          <button
            className="icon-button"
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <input
            aria-label="Громкость"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const next = Number(e.target.value);
              setMuted(next === 0);
              if (next > 0) setVolume(next);
            }}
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
