import { BaseProvider } from './BaseProvider';
import type { ChatOptions, SSEMessage } from './types';
import { generateOpenAIResponse } from '@/mock/responses';

export class OpenAIProvider extends BaseProvider {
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

    if (Math.random() < 0.03) {
      yield {
        providerId: this.config.id,
        model: options?.model || this.getDefaultModel(),
        delta: '',
        done: true,
        latency: Math.floor(Math.random() * 2000) + 500,
        error: '模拟错误: 速率限制，请稍后重试',
      };
      return;
    }

    yield* this.createSSEGenerator(
      prompt,
      (p) => generateOpenAIResponse(p),
      options
    );
  }
}
