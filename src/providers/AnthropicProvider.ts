import { BaseProvider } from './BaseProvider';
import type { ChatOptions, SSEMessage } from './types';
import { generateAnthropicResponse } from '@/mock/responses';

export class AnthropicProvider extends BaseProvider {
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

    if (Math.random() < 0.02) {
      yield {
        providerId: this.config.id,
        model: options?.model || this.getDefaultModel(),
        delta: '',
        done: true,
        latency: Math.floor(Math.random() * 3000) + 1000,
        error: '模拟错误: 服务暂时不可用',
      };
      return;
    }

    yield* this.createSSEGenerator(
      prompt,
      (p) => generateAnthropicResponse(p),
      options
    );
  }
}
