export type MatchType = 'prefix' | 'regex' | 'exact';

export type LoadBalanceStrategy = 'round_robin' | 'weighted' | 'least_latency';

export interface ModelMatchRule {
  id: string;
  pattern: string;
  type: MatchType;
  targetProviders: string[];
  priority: number;
  enabled: boolean;
}

export interface LoadBalanceConfig {
  strategy: LoadBalanceStrategy;
  weights: Record<string, number>;
}

export interface FallbackConfig {
  providerId: string;
  order: number;
  timeoutMs: number;
  maxRetries: number;
  onErrors: string[];
  enabled: boolean;
}

export interface RouterStrategy {
  modelMatchRules: ModelMatchRule[];
  loadBalancing: LoadBalanceConfig;
  fallbackChain: FallbackConfig[];
}
