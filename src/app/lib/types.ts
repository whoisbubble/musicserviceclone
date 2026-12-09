// ТИПЫ ДЛЯ ЖАНРОВ
export interface Genre {
  id: number;
  name: string;
  slug: string;
  thumbnail?: string;
}

// ТИП ДЛЯ АУДИО ВНУТРИ ТРЕКА
export interface TrackAudio {
  audio_id: string;
  version: {
    id: number;
    name: string;
    slug: string;
  };
  length: number;
  length_real?: number;
  download: boolean;
}

// ОСНОВНОЙ ТИП ТРЕКА
export interface Track {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  key: string;
  language: string;
  genre: Genre;
  stage: 'prime' | 'warmup' | 'deep';
  date_published: string;
  hit_year: number | null;
  in_top: boolean;
  audios: TrackAudio[];
}

export interface CollectionTrackRecord extends Track {
  savedAt: string;
}

export interface CollectionState {
  trackIds: string[];
}

export interface UserCollection {
  id: string;
  title: string;
  updatedAt: string;
  trackCount: number;
  tracks: CollectionTrackRecord[];
}

// ОТВЕТ ОТ /API/V1/TRACKS/
export interface TracksResponse {
  count: number;
  next: string | null;
  previous: string | null;
  tracks: Track[];
}

// ФИЛЬТРЫ ДЛЯ ТРЕКОВ
export interface TrackFilterState {
  search: string;
  stage: string[];
  genres: number[];
  bpmMin: number;
  bpmMax: number;
  key: string[];
  language: string[];
  hits: boolean;
  top: boolean; // <-- НОВОЕ ПОЛЕ
  page: number;
}

// ТИП ДЛЯ ЭЛЕМЕНТА ЧАРТА
export interface ChartItem {
  id: number;
  track: Track;
  position: number;
  position_changed: number;
  counter: number;
}

// ТИП ДЛЯ ПЛЕЙЛИСТА
export interface Playlist {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  genres: number[];
  count: number;
  founded_tracks: string[];
  download: boolean;
  date_updated: string;
  has_mixtape: boolean;
  user_playlist?: boolean;
}

// ОТВЕТ ОТ /PLAYLISTS/ (оригинальный)
export interface PlaylistsApiResponse {
  count: number;
  page: number;
  result: Playlist[];
}

// ОТВЕТ ДЛЯ НАШЕГО ХУКА (нормализованный)
export interface PlaylistsResponse {
  page?: number;
  count: number;
  results: Playlist[]; // для совместимости с компонентами
}

// ФИЛЬТРЫ ДЛЯ ПЛЕЙЛИСТОВ
export interface PlaylistFilterState {
  search: string;
  genres: number[];
  page: number;
  sort?: 'date_desc' | 'date_asc' | 'tracks_desc' | 'tracks_asc';
}
