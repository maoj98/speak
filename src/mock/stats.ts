export interface StatsDataPoint {
  timestamp: number;
  timeLabel: string;
  model: string;
  provider: string;
  callCount: number;
  avgLatency: number;
  p95Latency: number;
  errorCount: number;
  errorRate: number;
}

export interface AggregatedStats {
  totalCalls: number;
  avgLatency: number;
  errorRate: number;
  byProvider: Record<string, {
    totalCalls: number;
    avgLatency: number;
    errorRate: number;
  }>;
}

const MODELS = [
  { name: 'gpt-4', provider: 'openai' },
  { name: 'gpt-3.5-turbo', provider: 'openai' },
  { name: 'claude-3-opus', provider: 'anthropic' },
  { name: 'claude-3-sonnet', provider: 'anthropic' },
  { name: 'llama-3-8b', provider: 'local' },
  { name: 'qwen-7b', provider: 'local' },
];

function gaussianRandom(mean: number, std: number): number {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * std;
}

function logNormalRandom(mean: number, sigma: number): number {
  const z = gaussianRandom(0, 1);
  return Math.exp(mean + sigma * z);
}

function getHourlyTrend(hour: number): number {
  const base = 0.3 + 0.7 * Math.sin((hour - 6) * Math.PI / 12);
  return Math.max(0.1, base);
}

export function generate24hStats(): StatsDataPoint[] {
  const data: StatsDataPoint[] = [];
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  for (let h = 23; h >= 0; h--) {
    const timestamp = now - h * oneHour;
    const date = new Date(timestamp);
    const hour = date.getHours();
    const timeLabel = `${hour.toString().padStart(2, '0')}:00`;
    const trend = getHourlyTrend(hour);

    for (const model of MODELS) {
      const baseCalls = Math.floor(trend * (100 + Math.random() * 200));
      const callCount = Math.max(10, Math.floor(gaussianRandom(baseCalls, baseCalls * 0.2)));
      
      const baseLatency = model.provider === 'openai' ? 800 :
                         model.provider === 'anthropic' ? 1200 : 400;
      const avgLatency = Math.max(100, Math.floor(logNormalRandom(Math.log(baseLatency), 0.3)));
      const p95Latency = Math.floor(avgLatency * (1.5 + Math.random() * 1));

      const errorRateBase = model.provider === 'local' ? 0.02 : 0.008;
      const errorRate = Math.max(0.001, gaussianRandom(errorRateBase, errorRateBase * 0.5));
      const errorCount = Math.floor(callCount * errorRate);

      data.push({
        timestamp,
        timeLabel,
        model: model.name,
        provider: model.provider,
        callCount,
        avgLatency,
        p95Latency,
        errorCount,
        errorRate: Math.round(errorRate * 10000) / 100,
      });
    }
  }

  return data;
}

export function generateRealTimeStats(): StatsDataPoint {
  const now = Date.now();
  const minute = new Date(now).getMinutes();
  const model = MODELS[Math.floor(Math.random() * MODELS.length)];
  const hour = new Date(now).getHours();
  const trend = getHourlyTrend(hour);

  return {
    timestamp: now,
    timeLabel: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
    model: model.name,
    provider: model.provider,
    callCount: Math.floor(trend * (5 + Math.random() * 15)),
    avgLatency: Math.floor(300 + Math.random() * 1500),
    p95Latency: Math.floor(600 + Math.random() * 2500),
    errorCount: Math.random() < 0.1 ? 1 : 0,
    errorRate: Math.random() < 0.1 ? Math.round(Math.random() * 5 * 100) / 100 : 0,
  };
}

export function aggregateStats(data: StatsDataPoint[]): AggregatedStats {
  const byProvider: AggregatedStats['byProvider'] = {};
  let totalCalls = 0;
  let totalLatency = 0;
  let totalErrors = 0;

  for (const point of data) {
    totalCalls += point.callCount;
    totalLatency += point.avgLatency * point.callCount;
    totalErrors += point.errorCount;

    if (!byProvider[point.provider]) {
      byProvider[point.provider] = {
        totalCalls: 0,
        avgLatency: 0,
        errorRate: 0,
      };
    }
    const p = byProvider[point.provider];
    p.totalCalls += point.callCount;
    p.avgLatency += point.avgLatency * point.callCount;
    p.errorRate += point.errorCount;
  }

  for (const provider of Object.keys(byProvider)) {
    const p = byProvider[provider];
    p.avgLatency = p.totalCalls > 0 ? Math.floor(p.avgLatency / p.totalCalls) : 0;
    p.errorRate = p.totalCalls > 0 ? Math.round((p.errorRate / p.totalCalls) * 10000) / 100 : 0;
  }

  return {
    totalCalls,
    avgLatency: totalCalls > 0 ? Math.floor(totalLatency / totalCalls) : 0,
    errorRate: totalCalls > 0 ? Math.round((totalErrors / totalCalls) * 10000) / 100 : 0,
    byProvider,
  };
}

export function filterStats(
  data: StatsDataPoint[],
  options: { model?: string; timeRange?: number }
): StatsDataPoint[] {
  let filtered = [...data];

  if (options.model) {
    filtered = filtered.filter(d => 
      d.model === options.model || d.provider === options.model
    );
  }

  if (options.timeRange) {
    const cutoff = Date.now() - options.timeRange;
    filtered = filtered.filter(d => d.timestamp >= cutoff);
  }

  return filtered.sort((a, b) => a.timestamp - b.timestamp);
}
