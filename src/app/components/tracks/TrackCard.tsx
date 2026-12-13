'use client';
import { useState } from 'react';
import { Download, Play, Pause, LoaderCircle } from 'lucide-react';
import CollectionToggleButton from '../collection/CollectionToggleButton';
import { usePlayer, formatTime } from '../providers/PlayerProvider';
import type { Track } from '@/app/lib/types';
export default function TrackCard({
  track,
  queue,
  index,
}: {
  track: Track;
  queue?: Track[];
  index?: number;
}) {
  const player = usePlayer();
  const [selected, setVersion] = useState<string>();
  const preferred =
    selected ?? (player.current?.track.id === track.id ? player.current.audioId : undefined);
  const audio = track.audios?.find((item) => item.audio_id === preferred) ?? track.audios?.[0];
  const version = audio?.audio_id || '';
  const preview = Boolean(audio?.length_real && audio.length_real < audio.length - 1);
  const active = player.current?.audioId === version && Boolean(version);
  return (
    <article className={`track-row ${active ? 'track-row--active' : ''}`}>
      <div className="track-play-cell">
        <span className="track-number">
          {index !== undefined ? String(index + 1).padStart(2, '0') : ''}
        </span>
        <button
          className="track-play"
          disabled={!audio}
          aria-label={`${active && player.playing ? 'Пауза' : 'Слушать'}: ${track.title}`}
          onClick={() => player.play(track, queue, version)}
        >
          {active && player.loading ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : active && player.playing ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" />
          )}
        </button>
      </div>
      <div className="track-name">
        <div>
          <strong title={track.title}>{track.title}</strong>
          {preview && (
            <span className="track-badge" title="Источник отдаёт сокращённую версию">
              Превью
            </span>
          )}
          {track.in_top && <span className="track-badge">Топ</span>}
        </div>
        <span>{track.artist}</span>
        <div className="track-mobile-meta">
          {track.genre?.name} <span>•</span> {track.bpm || '—'} BPM <span>•</span>{' '}
          {track.key || '—'}
        </div>
        {track.audios?.length > 1 && (
          <select
            className="track-version-mobile"
            aria-label={`Версия трека ${track.title}`}
            value={version}
            onChange={(event) => setVersion(event.target.value)}
          >
            {track.audios.map((item) => (
              <option key={item.audio_id} value={item.audio_id}>
                {item.version.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="track-genre">
        <span>{track.genre?.name || '—'}</span>
        <small>
          {track.stage === 'warmup' ? 'Warm up' : track.stage === 'deep' ? 'Deep' : 'Prime'}
        </small>
      </div>
      <span className="track-bpm">{track.bpm || '—'}</span>
      <span className="track-key">
        <span>{track.key || '—'}</span>
      </span>
      <div className="track-duration">
        {formatTime(audio?.length || 0)}
        {track.audios?.length > 1 && (
          <select
            aria-label={`Версия трека ${track.title}`}
            value={version}
            onChange={(event) => setVersion(event.target.value)}
          >
            {track.audios.map((item) => (
              <option key={item.audio_id} value={item.audio_id}>
                {item.version.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="track-actions">
        <CollectionToggleButton track={track} compact />
        {audio ? (
          <button
            className="icon-button"
            onClick={() => player.download(track, version)}
            aria-label={`Скачать ${preview ? 'превью: ' : ''}${track.title}`}
            title={preview ? 'Скачать превью' : 'Скачать трек'}
          >
            <Download size={18} />
          </button>
        ) : (
          <span className="icon-button muted">
            <Download size={18} />
          </span>
        )}
      </div>
    </article>
  );
}
export function TrackTableHead() {
  return (
    <div className="track-table-head" aria-hidden="true">
      <span>#</span>
      <span>Трек / Исполнитель</span>
      <span>Жанр</span>
      <span>BPM</span>
      <span>Тон</span>
      <span>Время</span>
      <span />
    </div>
  );
}
