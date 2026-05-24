## 1. 架构设计

```mermaid
graph TB
    subgraph "页面层 Pages"
        A1["对话测试页 ChatPage"]
        A2["路由策略页 RouterPage"]
        A3["统计仪表盘 StatsPage"]
        A4["Admin Stats API"]
    end
    
    subgraph "路由策略层 Router"
        B1["模型匹配器 ModelMatcher"]
        B2["负载均衡器 LoadBalancer"]
        B3["Fallback 管理器 FallbackManager"]
    end
    
    subgraph "Provider 适配器层"
        C1["OpenAI 适配器"]
        C2["Anthropic 适配器"]
        C3["本地模型适配器"]
    end
    
    subgraph "Mock 数据层"
        D1["SSE 流模拟"]
        D2["统计数据生成"]
        D3["随机响应生成"]
    end
    
    subgraph "配置层 Config"
        E1["YAML 配置解析"]
        E2["localStorage 持久化"]
        E3["配置热加载"]
    end
    
    A1 --> B1
    A1 --> B2
    A2 --> B3
    A3 --> D2
    A4 --> D2
    
    B1 --> C1
    B1 --> C2
    B1 --> C3
    
    C1 --> D1
    C2 --> D1
    C3 --> D1
    
    E1 --> B1
    E1 --> B2
    E1 --> B3
    E2 --> A2
    E3 --> E1
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite@5 + TailwindCSS@3
- **状态管理**：Zustand
- **路由**：React Router Dom@6
- **图表**：Recharts@2
- **YAML 解析**：js-yaml@4
- **图标**：Lucide React
- **后端**：Express@4（用于 `/admin/stats` API）
- **HTTP 客户端**：原生 Fetch API + EventSource（SSE）
- **数据持久化**：localStorage

## 3. 目录结构

```
src/
├── pages/                      # 页面层
│   ├── ChatPage.tsx           # 对话测试页
│   ├── RouterPage.tsx         # 路由策略配置页
│   ├── StatsPage.tsx          # 统计仪表盘页
│   └── AdminStats.tsx         # Admin Stats JSON 页
├── router/                     # 路由策略层
│   ├── types.ts               # 类型定义
│   ├── ModelMatcher.ts        # 模型匹配器
│   ├── LoadBalancer.ts        # 负载均衡器
│   └── FallbackManager.ts     # Fallback 管理器
├── providers/                  # Provider 适配器层
│   ├── types.ts               # 类型定义
│   ├── BaseProvider.ts        # 基础抽象类
│   ├── OpenAIProvider.ts      # OpenAI 适配器
│   ├── AnthropicProvider.ts   # Anthropic 适配器
│   ├── LocalModelProvider.ts  # 本地模型适配器
│   └── ProviderFactory.ts     # Provider 工厂
├── mock/                       # Mock 数据层
│   ├── sse.ts                 # SSE 流式模拟
│   ├── stats.ts               # 统计数据生成
│   └── responses.ts           # 随机响应生成
├── config/                     # 配置层
│   ├── providers.yaml         # Provider YAML 配置
│   ├── defaultConfig.ts       # 默认配置
│   ├── yamlParser.ts          # YAML 解析器
│   └── configStore.ts         # 配置热加载存储
├── store/                      # 状态管理
│   └── useAppStore.ts         # Zustand store
├── hooks/                      # 自定义 Hooks
│   ├── useSSE.ts              # SSE 流式 Hook
│   └── useConfigHotLoad.ts    # 配置热加载 Hook
├── components/                 # 公共组件
│   ├── Layout.tsx             # 布局组件
│   ├── ModelCard.tsx          # 模型卡片
│   ├── StreamingText.tsx      # 流式文本组件
│   ├── WeightSlider.tsx       # 权重滑块
│   └── FallbackCard.tsx       # Fallback 卡片
├── utils/                      # 工具函数
│   ├── sseParser.ts           # SSE 解析工具
│   └── localStorage.ts        # localStorage 封装
├── api/                        # 后端 API
│   └── stats.ts               # /admin/stats 接口
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 路由定义

| 路由 | 页面 | 用途 |
|------|------|------|
| `/` | ChatPage | 对话测试主页 |
| `/router` | RouterPage | 路由策略配置页 |
| `/stats` | StatsPage | 统计仪表盘页 |
| `/admin/stats` | AdminStats | 实时统计 JSON API 页 |

## 5. 类型定义

```typescript
// Provider 配置类型
interface ProviderConfig {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'local';
  baseUrl: string;
  apiKey?: string;
  models: string[];
  enabled: boolean;
  timeout: number;
}

// 路由策略类型
interface RouterStrategy {
  modelMatchRules: ModelMatchRule[];
  loadBalancing: LoadBalanceConfig;
  fallbackChain: FallbackConfig[];
}

interface ModelMatchRule {
  id: string;
  pattern: string;
  type: 'prefix' | 'regex' | 'exact';
  targetProviders: string[];
  priority: number;
}

interface LoadBalanceConfig {
  strategy: 'round_robin' | 'weighted' | 'least_latency';
  weights: Record<string, number>;
}

interface FallbackConfig {
  providerId: string;
  order: number;
  timeoutMs: number;
  maxRetries: number;
  onErrors: string[];
}

// 统计数据类型
interface StatsDataPoint {
  timestamp: number;
  model: string;
  callCount: number;
  avgLatency: number;
  errorCount: number;
  errorRate: number;
}

// SSE 消息类型
interface SSEResponseMessage {
  providerId: string;
  model: string;
  delta: string;
  done: boolean;
  latency: number;
}
```

## 6. 核心类定义

### BaseProvider 抽象基类
```typescript
abstract class BaseProvider {
  protected config: ProviderConfig;
  
  constructor(config: ProviderConfig);
  abstract chat(prompt: string, options?: ChatOptions): AsyncGenerator<string>;
  abstract supportsModel(model: string): boolean;
}
```

### ModelMatcher 模型匹配器
```typescript
class ModelMatcher {
  match(model: string, rules: ModelMatchRule[]): string[] | null;
  private matchPrefix(pattern: string, model: string): boolean;
  private matchRegex(pattern: string, model: string): boolean;
  private matchExact(pattern: string, model: string): boolean;
}
```

### LoadBalancer 负载均衡器
```typescript
class LoadBalancer {
  select(providerIds: string[], weights: Record<string, number>): string;
  private weightedRandom(weights: Record<string, number>): string;
  private roundRobin(providerIds: string[]): string;
}
```

## 7. 配置热加载机制

1. 启动时加载 `src/config/providers.yaml` 并解析
2. 使用 `useConfigHotLoad` Hook 监听文件变化（开发环境）
3. 配置变更时触发 Zustand store 更新
4. 所有消费配置的组件自动响应更新
5. 手动修改配置可通过「热加载」按钮触发重新解析

## 8. Mock SSE 实现原理

使用 `ReadableStream` + `TextEncoder` 模拟 SSE 响应：
- 每个字间隔 10-30ms 随机延迟
- 模拟网络波动（偶尔停顿 100-500ms）
- 随机生成 300-800 字的响应内容
- 每个 Provider 有独特的语气和响应风格

## 9. 统计数据生成算法

- 使用正弦波 + 随机噪声模拟 24h 调用量趋势
- 工作日/夜间模式模拟真实流量规律
- 延迟数据使用对数正态分布生成
- 错误率随机波动在 0.1%-5% 范围
- 支持按 model 和 timeRange 参数过滤
