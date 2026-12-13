import axios from 'axios';
import { TracksResponse, ChartItem, PlaylistsApiResponse, Genre } from './types';

const PROXY_BASE = '/api/proxy';

type GenresResponse =
  | {
      genres?: Genre[];
      results?: Genre[];
    }
  | Genre[];

type ChartResponse =
  | {
      results?: ChartItem[];
    }
  | ChartItem[];

export const api = {
  async getTracks(
    params: {
      page?: number;
      query?: string;
      lang?: string;
      stage?: string[];
      key?: string[];
      genre?: string[];
      bpm_min?: number;
      bpm_max?: number;
      onlyHits?: boolean;
      onlyTop?: boolean;
    } = {},
    signal?: AbortSignal,
  ) {
    const searchParams = new URLSearchParams();
    searchParams.append('path', 'tracks');

    if (params.page) searchParams.append('page', params.page.toString());
    if (params.query) searchParams.append('query', params.query);
    if (params.lang) searchParams.append('lang', params.lang);

    if (params.stage?.length) {
      params.stage.forEach((s) => searchParams.append('stage', s));
    }

    if (params.key?.length) {
      params.key.forEach((k) => searchParams.append('key', k));
    }

    if (params.genre?.length) {
      params.genre.forEach((g) => searchParams.append('genre', g));
    }

    if (params.bpm_min) searchParams.append('bpm_min', params.bpm_min.toString());
    if (params.bpm_max) searchParams.append('bpm_max', params.bpm_max.toString());
    if (params.onlyHits) searchParams.append('onlyHits', 'true');
    if (params.onlyTop) searchParams.append('onlyTop', 'true');

    const response = await axios.get<TracksResponse>(`${PROXY_BASE}?${searchParams.toString()}`, {
      signal,
    });
    return response.data;
  },

  getTrackUrl(audioId: string): string {
    return `/api/public/play?audioId=${encodeURIComponent(audioId)}`;
  },

  getTrackDownloadUrl(audioId: string, name?: string): string {
    return `/api/public/play?audioId=${encodeURIComponent(audioId)}&download=1${name ? `&name=${encodeURIComponent(name)}` : ''}`;
  },

  async getGenres() {
    const response = await axios.get<GenresResponse>(`${PROXY_BASE}?path=genres/`);
    const data = response.data;

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data.genres)) {
      return data.genres;
    }

    if (Array.isArray(data.results)) {
      return data.results;
    }

    return [];
  },

  async getChart(period: 'month' | 'week' = 'month', limit = 100) {
    const searchParams = new URLSearchParams();
    searchParams.append('path', 'chart/');
    searchParams.append('model', 'tracks');
    searchParams.append('period', period);
    searchParams.append('limit', limit.toString());

    const response = await axios.get<ChartResponse>(`${PROXY_BASE}?${searchParams.toString()}`);
    const data = response.data;

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data.results)) {
      return data.results;
    }

    return [];
  },

  async getPlaylists(params: {
    page?: number;
    query?: string;
    genre?: number[];
    sort?: string;
    user_playlist?: boolean;
  }) {
    const searchParams = new URLSearchParams();

    if (params.page) searchParams.append('page', params.page.toString());
    if (params.query) searchParams.append('query', params.query);
    if (params.genre?.length) {
      params.genre.forEach((g) => searchParams.append('genre', g.toString()));
    }
    if (params.sort) {
      searchParams.append('sort', params.sort);
    }
    // user_playlist is not currently handled by the local db, but we can append it if needed
    if (params.user_playlist) {
      searchParams.append('user_playlist', 'true');
    }

    const url = `/api/playlists/db?${searchParams.toString()}`;
    const response = await axios.get<PlaylistsApiResponse>(url);

    return {
      count: response.data.count || 0,
      page: response.data.page,
      results: response.data.result || [],
    };
  },
};
