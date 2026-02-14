import axios from 'axios';
import { 
  TracksResponse, 
  ChartItem, 
  PlaylistsResponse,
  Genre, 
  PlaylistsApiResponse
} from './types';

const PROXY_BASE = '/api/proxy';

export const api = {
  // ПОЛУЧЕНИЕ ТРЕКОВ С ФИЛЬТРАЦИЕЙ
  async getTracks(params: {
    page?: number;
    query?: string;
    lang?: string;
    stage?: string[];
    key?: string[];
    genre?: string[];
    bpm_min?: number;
    bpm_max?: number;
    onlyHits?: boolean;
    onlyTop?: boolean; // <-- НОВЫЙ ПАРАМЕТР
  } = {}) {
    const searchParams = new URLSearchParams();
    searchParams.append('path', 'tracks');
    
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.query) searchParams.append('query', params.query);
    if (params.lang) searchParams.append('lang', params.lang);
    
    if (params.stage?.length) {
      params.stage.forEach(s => searchParams.append('stage', s));
    }
    
    if (params.key?.length) {
      params.key.forEach(k => searchParams.append('key', k));
    }
    
    if (params.genre?.length) {
      params.genre.forEach(g => searchParams.append('genre', g));
    }
    
    if (params.bpm_min) searchParams.append('bpm_min', params.bpm_min.toString());
    if (params.bpm_max) searchParams.append('bpm_max', params.bpm_max.toString());
    if (params.onlyHits) searchParams.append('onlyHits', 'true');

    if (params.onlyTop) searchParams.append('onlyTop', 'true'); // <-- НОВАЯ СТРОКА
    
    const response = await axios.get<TracksResponse>(
      `${PROXY_BASE}?${searchParams.toString()}`
    );
    return response.data;
  },
  
  // ПОЛУЧЕНИЕ ССЫЛКИ НА ТРЕК
  async getTrackUrl(audioId: string): Promise<string> {
    const response = await axios.post<{ url: string }>(
      `${PROXY_BASE}?path=audios/${audioId}/play/`,
      { audio_id: audioId }
    );
    return response.data.url;
  },
  
  // ПОЛУЧЕНИЕ ЖАНРОВ - ИСПРАВЛЕНО
  // ПОЛУЧЕНИЕ ЖАНРОВ - ФИНАЛЬНОЕ ИСПРАВЛЕНИЕ
async getGenres() {
  const response = await axios.get<any>(
    `${PROXY_BASE}?path=genres/`
  );
  
  console.log('🔵 Raw genres response:', response.data);
  
  // API возвращает { genres: [...] }
  if (response.data && response.data.genres && Array.isArray(response.data.genres)) {
    console.log('✅ Extracted genres array, length:', response.data.genres.length);
    return response.data.genres;
  }
  
  // Если приходит { results: [...] }
  if (response.data && response.data.results && Array.isArray(response.data.results)) {
    return response.data.results;
  }
  
  // Если приходит просто массив
  if (Array.isArray(response.data)) {
    return response.data;
  }
  
  // Если ничего не подошло
  console.log('❌ Unexpected genres format:', response.data);
  return [];
},
  
  // ПОЛУЧЕНИЕ ЧАРТА - ИСПРАВЛЕНО
  async getChart(period: 'month' | 'week' = 'month', limit: number = 100) {
    const searchParams = new URLSearchParams();
    searchParams.append('path', 'chart/');
    searchParams.append('model', 'tracks');
    searchParams.append('period', period);
    searchParams.append('limit', limit.toString());
    
    const response = await axios.get<any>(
      `${PROXY_BASE}?${searchParams.toString()}`
    );
    
    console.log('Chart raw response:', response.data);
    
    // Если приходит объект с полем results
    if (response.data && response.data.results) {
      return response.data.results as ChartItem[];
    }
    // Если приходит массив
    if (Array.isArray(response.data)) {
      return response.data as ChartItem[];
    }
    // Если ничего не подошло
    return [];
  },
  
  // ПОЛУЧЕНИЕ ПЛЕЙЛИСТОВ
 // ПОЛУЧЕНИЕ ПЛЕЙЛИСТОВ (исправлено)
// ПОЛУЧЕНИЕ ПЛЕЙЛИСТОВ
async getPlaylists(params: {
  page?: number;
  query?: string;
  genre?: number[];
  user_playlist?: boolean;
}) {
  const searchParams = new URLSearchParams();
  searchParams.append('path', 'playlists/');
  
  if (params.page) searchParams.append('page', params.page.toString());
  if (params.query) searchParams.append('query', params.query);
  if (params.genre?.length) {
    params.genre.forEach(g => searchParams.append('genre', g.toString()));
  }
  if (params.user_playlist) {
    searchParams.append('user_playlist', 'true');
  }
  
  const url = `${PROXY_BASE}?${searchParams.toString()}`;
  console.log('📡 Playlists Request:', url);
  
  const response = await axios.get<PlaylistsApiResponse>(url);
  console.log('📦 Playlists Response:', response.data);
  
  // Нормализуем ответ под единый формат для компонентов
  return {
    count: response.data.count || 0,
    results: response.data.result || [],  // result -> results
  };
}
};