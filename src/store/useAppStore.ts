import { create } from 'zustand';
import type { StatsDataPoint, AggregatedStats } from '@/mock/stats';
import { generate24hStats, aggregateStats, filterStats } from '@/mock/stats';

interface AppState {
  statsData: StatsDataPoint[];
  aggregatedStats: AggregatedStats | null;
  isStatsLoading: boolean;
  statsError: string | null;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;

  loadStats: () => void;
  refreshStats: () => void;
  filterStatsData: (options: { model?: string; timeRange?: number }) => StatsDataPoint[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  hideToast: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  statsData: [],
  aggregatedStats: null,
  isStatsLoading: false,
  statsError: null,
  toast: null,

  loadStats: () => {
    set({ isStatsLoading: true, statsError: null });
    try {
      const data = generate24hStats();
      const aggregated = aggregateStats(data);
      set({
        statsData: data,
        aggregatedStats: aggregated,
        isStatsLoading: false,
      });
    } catch (error) {
      set({
        isStatsLoading: false,
        statsError: error instanceof Error ? error.message : '加载统计数据失败',
      });
    }
  },

  refreshStats: () => {
    const data = generate24hStats();
    const aggregated = aggregateStats(data);
    set({
      statsData: data,
      aggregatedStats: aggregated,
    });
  },

  filterStatsData: (options) => {
    return filterStats(get().statsData, options);
  },

  showToast: (message, type = 'info') => {
    set({ toast: { message, type } });
    setTimeout(() => {
      set({ toast: null });
    }, 3000);
  },

  hideToast: () => {
    set({ toast: null });
  },
}));
