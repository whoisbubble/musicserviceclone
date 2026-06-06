import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { PlaylistFilterState, PlaylistsResponse } from '../lib/types';

export function usePlaylists(filters: PlaylistFilterState) {
  return useQuery<PlaylistsResponse>({
    queryKey: ['playlists', filters],
    queryFn: async () =>
      api.getPlaylists({
        page: filters.page,
        query: filters.search || undefined,
        genre: filters.genres.length ? filters.genres : undefined,
        sort: filters.sort,
      }),
  });
}
