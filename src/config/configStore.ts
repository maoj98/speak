import { create } from 'zustand';
import type { ProviderConfig } from '@/providers/types';
import type { RouterStrategy } from '@/router/types';
import { loadProviderConfigFromFile, getDefaultYamlConfig } from './yamlParser';
import { defaultRouterStrategy, STORAGE_KEYS } from './defaultConfig';
import { getLocalStorage, setLocalStorage } from '@/utils/localStorage';

interface ConfigState {
  providers: ProviderConfig[];
  routerStrategy: RouterStrategy;
  isLoading: boolean;
  error: string | null;
  lastUpdated: number | null;
  
  loadConfig: () => Promise<void>;
  reloadProviders: () => Promise<void>;
  updateRouterStrategy: (strategy: Partial<RouterStrategy>) => void;
  updateProvider: (providerId: string, updates: Partial<ProviderConfig>) => void;
  hotReloadYaml: (yamlContent: string) => Promise<void>;
  resetToDefaults: () => void;
}

function loadRouterStrategyFromStorage(): RouterStrategy {
  try {
    const stored = getLocalStorage<RouterStrategy>(STORAGE_KEYS.ROUTER_STRATEGY);
    if (stored) {
      return stored;
    }
  } catch (error) {
    console.warn('从 localStorage 加载路由策略失败:', error);
  }
  return { ...defaultRouterStrategy };
}

function saveRouterStrategyToStorage(strategy: RouterStrategy): void {
  try {
    setLocalStorage(STORAGE_KEYS.ROUTER_STRATEGY, strategy);
  } catch (error) {
    console.warn('保存路由策略到 localStorage 失败:', error);
  }
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  providers: [],
  routerStrategy: loadRouterStrategyFromStorage(),
  isLoading: false,
  error: null,
  lastUpdated: null,

  loadConfig: async () => {
    set({ isLoading: true, error: null });
    try {
      const yamlConfig = await loadProviderConfigFromFile();
      set({
        providers: yamlConfig.providers,
        routerStrategy: loadRouterStrategyFromStorage(),
        isLoading: false,
        lastUpdated: Date.now(),
      });
    } catch (error) {
      const fallback = getDefaultYamlConfig();
      set({
        providers: fallback.providers,
        routerStrategy: loadRouterStrategyFromStorage(),
        isLoading: false,
        error: error instanceof Error ? error.message : '加载配置失败',
        lastUpdated: Date.now(),
      });
    }
  },

  reloadProviders: async () => {
    set({ isLoading: true, error: null });
    try {
      const yamlConfig = await loadProviderConfigFromFile();
      set({
        providers: yamlConfig.providers,
        isLoading: false,
        lastUpdated: Date.now(),
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '重载配置失败',
      });
    }
  },

  updateRouterStrategy: (updates) => {
    const current = get().routerStrategy;
    const updated = { ...current, ...updates };
    set({ routerStrategy: updated, lastUpdated: Date.now() });
    saveRouterStrategyToStorage(updated);
  },

  updateProvider: (providerId, updates) => {
    const providers = get().providers.map(p =>
      p.id === providerId ? { ...p, ...updates } : p
    );
    set({ providers, lastUpdated: Date.now() });
  },

  hotReloadYaml: async (yamlContent) => {
    set({ isLoading: true, error: null });
    try {
      const { parseProviderYaml } = await import('./yamlParser');
      const config = await parseProviderYaml(yamlContent);
      set({
        providers: config.providers,
        isLoading: false,
        lastUpdated: Date.now(),
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'YAML 热加载失败',
      });
      throw error;
    }
  },

  resetToDefaults: () => {
    const fallback = getDefaultYamlConfig();
    set({
      providers: fallback.providers,
      routerStrategy: { ...defaultRouterStrategy },
      lastUpdated: Date.now(),
      error: null,
    });
    saveRouterStrategyToStorage({ ...defaultRouterStrategy });
  },
}));
