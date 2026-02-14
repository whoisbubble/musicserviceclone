import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TrackFilterState, TracksResponse } from '../lib/types';
import { useGenres } from './useGenres';

export function useTracks(filters: TrackFilterState) {
  const { data: genres = [], isLoading: genresLoading } = useGenres();
  console.log('🔵 useTracks received filters:', filters);
  console.log('🔵 filters.genres:', filters.genres);
  
  const buildParams = () => {
    const params: any = {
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
    
    // 👇 ЖАНРЫ - КОНВЕРТИРУЕМ ID В SLUG
    if (filters.genres.length > 0) {
      const genreSlugs = filters.genres
        .map(id => {
          const genre = genres.find(g => g.id === id);
          return genre?.slug;
        })
        .filter(Boolean);
      
      console.log('🎵 Selected genre IDs:', filters.genres);
      console.log('🎵 Converted to slugs:', genreSlugs);
      console.log('🎵 Available genres:', genres.map(g => ({ id: g.id, slug: g.slug })));
      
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

  // Если выбраны жанры, но они ещё не загрузились - ждём
  const shouldWait = filters.genres.length > 0 && genresLoading;

  return useQuery<TracksResponse>({
    queryKey: ['tracks', filters, genres],
    queryFn: async () => {
      if (shouldWait) {
        console.log('⏳ Waiting for genres to load...');
        return { count: 0, tracks: [], next: null, previous: null };
      }
      
      const params = buildParams();
      console.log('📡 Sending request with params:', params);
      return api.getTracks(params);
    },
    enabled: !shouldWait,
  });
}