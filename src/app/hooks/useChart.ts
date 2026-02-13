import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ChartItem } from '../lib/types';

export function useChart(period: 'month' | 'week' = 'month') {
  return useQuery<ChartItem[]>({
    queryKey: ['chart', period],
    queryFn: async () => {
      const data = await api.getChart(period);
      console.log('Chart hook received:', data);
      return data || [];
    },
    staleTime: 1000 * 60 * 60, // 1 час
  });
}