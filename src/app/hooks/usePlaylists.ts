import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { PlaylistFilterState, PlaylistsResponse } from '../lib/types';

export function usePlaylists(filters: PlaylistFilterState) {
  return useQuery<PlaylistsResponse>({
    queryKey: ['playlists', filters],
    queryFn: async () => {
      const data = await api.getPlaylists({
        page: filters.page,
        query: filters.search || undefined,
        genre: filters.genres.length ? filters.genres : undefined,
      });
      console.log('Playlists hook received:', data);
      return data; // data уже имеет тип { count, results }
    },
  });
}