import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ChartItem } from '../lib/types';

export function useChart(period: 'month' | 'week' = 'month') {
  return useQuery<ChartItem[]>({
    queryKey: ['chart', period],
    queryFn: async () => api.getChart(period),
    staleTime: 1000 * 60 * 60,
  });
}
