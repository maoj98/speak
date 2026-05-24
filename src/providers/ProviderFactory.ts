import type { ProviderConfig } from './types';
import { BaseProvider } from './BaseProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { AnthropicProvider } from './AnthropicProvider';
import { LocalModelProvider } from './LocalModelProvider';

export class ProviderFactory {
  private static instances: Map<string, BaseProvider> = new Map();

  static create(config: ProviderConfig): BaseProvider {
    if (this.instances.has(config.id)) {
      return this.instances.get(config.id)!;
    }

    let provider: BaseProvider;
    switch (config.type) {
      case 'openai':
        provider = new OpenAIProvider(config);
        break;
      case 'anthropic':
        provider = new AnthropicProvider(config);
        break;
      case 'local':
        provider = new LocalModelProvider(config);
        break;
      default:
        throw new Error(`不支持的 Provider 类型: ${config.type}`);
    }

    this.instances.set(config.id, provider);
    return provider;
  }

  static createAll(configs: ProviderConfig[]): BaseProvider[] {
    return configs
      .filter(config => config.enabled)
      .map(config => this.create(config));
  }

  static get(providerId: string): BaseProvider | undefined {
    return this.instances.get(providerId);
  }

  static clear(): void {
    this.instances.clear();
  }

  static reload(configs: ProviderConfig[]): BaseProvider[] {
    this.clear();
    return this.createAll(configs);
  }
}
