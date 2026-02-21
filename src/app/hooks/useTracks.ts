import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TrackFilterState, TracksResponse } from '../lib/types';
import { useGenres } from './useGenres';

export function useTracks(filters: TrackFilterState) {
  const { data: genres = [], isLoading: genresLoading } = useGenres();

  const buildParams = () => {
    const params: Parameters<typeof api.getTracks>[0] = {
      page: filters.page,
    };

    if (filters.search) {
      params.query = filters.search;
    }

    if (filters.language.length > 0) {
      params.lang = filters.language[0];
    }

    if (filters.stage.length > 0) {
      params.stage = filters.stage;
    }

    if (filters.key.length > 0) {
      params.key = filters.key;
    }

    if (filters.genres.length > 0) {
      const genreSlugs = filters.genres
        .map((id) => genres.find((g) => g.id === id)?.slug)
        .filter((slug): slug is string => Boolean(slug));

      if (genreSlugs.length > 0) {
        params.genre = genreSlugs;
      }
    }

    if (filters.bpmMin > 0) {
      params.bpm_min = filters.bpmMin;
    }

    if (filters.bpmMax > 0) {
      params.bpm_max = filters.bpmMax;
    }

    if (filters.hits) {
      params.onlyHits = true;
    }

    if (filters.top) {
      params.onlyTop = true;
    }

    return params;
  };

  const shouldWait = filters.genres.length > 0 && genresLoading;

  return useQuery<TracksResponse>({
    queryKey: ['tracks', filters, genres],
    queryFn: async () => {
      if (shouldWait) {
        return { count: 0, tracks: [], next: null, previous: null };
      }

      return api.getTracks(buildParams());
    },
    enabled: !shouldWait,
  });
}

