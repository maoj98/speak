import type { ProviderConfig, ChatOptions, SSEMessage } from './types';

export abstract class BaseProvider {
  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  abstract chat(
    prompt: string,
    options?: ChatOptions
  ): AsyncGenerator<SSEMessage>;

  supportsModel(model: string): boolean {
    return this.config.models.includes(model);
  }

  getId(): string {
    return this.config.id;
  }

  getName(): string {
    return this.config.name;
  }

  getType(): string {
    return this.config.type;
  }

  isEnabled(): boolean {
    return this.config.enabled;
  }

  getModels(): string[] {
    return [...this.config.models];
  }

  protected getDefaultModel(): string {
    return this.config.models[0] || '';
  }

  protected async *createSSEGenerator(
    prompt: string,
    generateContent: (prompt: string) => string,
    options?: ChatOptions
  ): AsyncGenerator<SSEMessage> {
    const model = options?.model || this.getDefaultModel();
    const startTime = Date.now();
    const content = generateContent(prompt);
    let index = 0;

    const minDelay = 10;
    const maxDelay = 30;

    while (index < content.length) {
      const chunkSize = Math.random() > 0.7 ? Math.floor(Math.random() * 3) + 1 : 1;
      const delta = content.slice(index, index + chunkSize);
      index += chunkSize;

      yield {
        providerId: this.config.id,
        model,
        delta,
        done: false,
        latency: Date.now() - startTime,
      };

      let delay = Math.random() * (maxDelay - minDelay) + minDelay;
      if (Math.random() < 0.05) {
        delay = Math.random() * 400 + 100;
      }

      await new Promise(resolve => setTimeout(resolve, delay));
    }

    yield {
      providerId: this.config.id,
      model,
      delta: '',
      done: true,
      latency: Date.now() - startTime,
    };
  }
}
