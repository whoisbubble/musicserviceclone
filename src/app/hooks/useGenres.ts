import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Genre } from '../lib/types';

export function useGenres() {
  return useQuery<Genre[]>({
    queryKey: ['genres'],
    queryFn: async () => {
      const data = await api.getGenres();
      console.log('🔵 Genres hook received:', data);
      return data || []; // data уже должен быть массивом после исправления в api.ts
    },
    staleTime: Infinity,
    retry: 3,
  });
}