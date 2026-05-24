import yaml from 'js-yaml';
import type { ProviderConfig } from '@/providers/types';

interface YamlConfig {
  providers: ProviderConfig[];
  settings: {
    defaultModel: string;
    streamEnabled: boolean;
    fallbackEnabled: boolean;
  };
}

export async function parseProviderYaml(yamlContent: string): Promise<YamlConfig> {
  try {
    const config = yaml.load(yamlContent) as YamlConfig;
    validateConfig(config);
    return config;
  } catch (error) {
    throw new Error(`YAML 解析失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function validateConfig(config: YamlConfig): void {
  if (!config.providers || !Array.isArray(config.providers)) {
    throw new Error('缺少 providers 配置');
  }
  
  config.providers.forEach((provider, index) => {
    const requiredFields: (keyof ProviderConfig)[] = ['id', 'name', 'type', 'baseUrl', 'models'];
    const missing = requiredFields.filter(field => !(field in provider));
    if (missing.length > 0) {
      throw new Error(`Provider #${index} 缺少必填字段: ${missing.join(', ')}`);
    }
    if (!['openai', 'anthropic', 'local'].includes(provider.type)) {
      throw new Error(`Provider #${index} 类型无效: ${provider.type}`);
    }
  });
}

export function dumpToYaml(config: YamlConfig): string {
  return yaml.dump(config, { indent: 2, lineWidth: -1 });
}

export async function loadProviderConfigFromFile(): Promise<YamlConfig> {
  try {
    const response = await fetch('/src/config/providers.yaml');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const yamlContent = await response.text();
    return parseProviderYaml(yamlContent);
  } catch (error) {
    console.warn('从文件加载配置失败，使用内置默认配置:', error);
    return getDefaultYamlConfig();
  }
}

export function getDefaultYamlConfig(): YamlConfig {
  return {
    providers: [
      {
        id: 'openai',
        name: 'OpenAI',
        type: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-mock-openai-key',
        models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        enabled: true,
        timeout: 30000,
      },
      {
        id: 'anthropic',
        name: 'Anthropic',
        type: 'anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        apiKey: 'sk-ant-mock-key',
        models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
        enabled: true,
        timeout: 30000,
      },
      {
        id: 'local',
        name: '本地模型',
        type: 'local',
        baseUrl: 'http://localhost:8080/v1',
        models: ['qwen-7b', 'llama-3-8b', 'mistral-7b'],
        enabled: true,
        timeout: 60000,
      },
    ],
    settings: {
      defaultModel: 'gpt-4',
      streamEnabled: true,
      fallbackEnabled: true,
    },
  };
}
