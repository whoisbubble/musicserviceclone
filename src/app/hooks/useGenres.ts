import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Genre } from '../lib/types';

export function useGenres() {
  return useQuery<Genre[]>({
    queryKey: ['genres'],
    queryFn: async () => api.getGenres(),
    staleTime: Infinity,
    retry: 3,
  });
}
