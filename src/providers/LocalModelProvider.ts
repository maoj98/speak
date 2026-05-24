import { BaseProvider } from './BaseProvider';
import type { ChatOptions, SSEMessage } from './types';
import { generateLocalResponse } from '@/mock/responses';

export class LocalModelProvider extends BaseProvider {
  async *chat(prompt: string, options?: ChatOptions): AsyncGenerator<SSEMessage> {
    if (!this.config.enabled) {
      yield {
        providerId: this.config.id,
        model: options?.model || this.getDefaultModel(),
        delta: '',
        done: true,
        latency: 0,
        error: 'Provider 已禁用',
      };
      return;
    }

    if (Math.random() < 0.05) {
      yield {
        providerId: this.config.id,
        model: options?.model || this.getDefaultModel(),
        delta: '',
        done: true,
        latency: Math.floor(Math.random() * 5000) + 2000,
        error: '模拟错误: 本地模型超时',
      };
      return;
    }

    yield* this.createSSEGenerator(
      prompt,
      (p) => generateLocalResponse(p),
      options
    );
  }
}
