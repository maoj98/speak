import type { RouterStrategy } from '@/router/types';

export const defaultRouterStrategy: RouterStrategy = {
  modelMatchRules: [
    {
      id: 'rule-1',
      pattern: 'gpt-',
      type: 'prefix',
      targetProviders: ['openai'],
      priority: 10,
      enabled: true,
    },
    {
      id: 'rule-2',
      pattern: 'claude-',
      type: 'prefix',
      targetProviders: ['anthropic'],
      priority: 10,
      enabled: true,
    },
    {
      id: 'rule-3',
      pattern: '^(qwen|llama|mistral)-',
      type: 'regex',
      targetProviders: ['local'],
      priority: 10,
      enabled: true,
    },
    {
      id: 'rule-4',
      pattern: 'all-models',
      type: 'exact',
      targetProviders: ['openai', 'anthropic', 'local'],
      priority: 1,
      enabled: true,
    },
  ],
  loadBalancing: {
    strategy: 'weighted',
    weights: {
      openai: 50,
      anthropic: 30,
      local: 20,
    },
  },
  fallbackChain: [
    {
      providerId: 'openai',
      order: 1,
      timeoutMs: 10000,
      maxRetries: 2,
      onErrors: ['timeout', 'rate_limit', 'server_error'],
      enabled: true,
    },
    {
      providerId: 'anthropic',
      order: 2,
      timeoutMs: 10000,
      maxRetries: 2,
      onErrors: ['timeout', 'rate_limit', 'server_error'],
      enabled: true,
    },
    {
      providerId: 'local',
      order: 3,
      timeoutMs: 30000,
      maxRetries: 1,
      onErrors: ['timeout', 'server_error'],
      enabled: true,
    },
  ],
};

export const STORAGE_KEYS = {
  ROUTER_STRATEGY: 'gateway_router_strategy',
  PROVIDER_CONFIG: 'gateway_provider_config',
};
