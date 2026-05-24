export type ProviderType = 'openai' | 'anthropic' | 'local';

export interface ProviderConfig {
  id: string;
  name: string;
  type: ProviderType;
  baseUrl: string;
  apiKey?: string;
  models: string[];
  enabled: boolean;
  timeout: number;
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface ChatResponse {
  providerId: string;
  model: string;
  content: string;
  latency: number;
  error?: string;
}

export interface SSEMessage {
  providerId: string;
  model: string;
  delta: string;
  done: boolean;
  latency: number;
  error?: string;
}
