import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function usePlayUrl(audioId: string) {
  return useQuery<string>({
    queryKey: ['playUrl', audioId],
    queryFn: () => api.getTrackUrl(audioId),
    staleTime: 1000 * 60 * 45, // 45 минут
    enabled: !!audioId,
  });
}