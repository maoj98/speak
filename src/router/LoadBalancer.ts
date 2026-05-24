import type { LoadBalanceStrategy } from './types';

export class LoadBalancer {
  private roundRobinIndex: Map<string, number> = new Map();

  select(
    providerIds: string[],
    strategy: LoadBalanceStrategy,
    weights: Record<string, number>,
    latencies?: Record<string, number>
  ): string {
    if (providerIds.length === 0) {
      throw new Error('没有可用的 Provider');
    }

    if (providerIds.length === 1) {
      return providerIds[0];
    }

    const key = providerIds.join(',');

    switch (strategy) {
      case 'round_robin':
        return this.roundRobin(providerIds, key);
      case 'weighted':
        return this.weightedRandom(providerIds, weights);
      case 'least_latency':
        return this.leastLatency(providerIds, latencies || {});
      default:
        return this.weightedRandom(providerIds, weights);
    }
  }

  selectAll(
    providerIds: string[],
    strategy: LoadBalanceStrategy,
    weights: Record<string, number>,
    count: number
  ): string[] {
    const results: string[] = [];
    const available = [...providerIds];

    for (let i = 0; i < count && available.length > 0; i++) {
      const selected = this.select(available, strategy, weights);
      results.push(selected);
      const idx = available.indexOf(selected);
      if (idx > -1) {
        available.splice(idx, 1);
      }
    }

    return results;
  }

  private roundRobin(providerIds: string[], key: string): string {
    const currentIndex = this.roundRobinIndex.get(key) || 0;
    const selected = providerIds[currentIndex % providerIds.length];
    this.roundRobinIndex.set(key, (currentIndex + 1) % providerIds.length);
    return selected;
  }

  private weightedRandom(
    providerIds: string[],
    weights: Record<string, number>
  ): string {
    const totalWeight = providerIds.reduce((sum, id) => {
      return sum + (weights[id] || 1);
    }, 0);

    let random = Math.random() * totalWeight;

    for (const id of providerIds) {
      const weight = weights[id] || 1;
      random -= weight;
      if (random <= 0) {
        return id;
      }
    }

    return providerIds[providerIds.length - 1];
  }

  private leastLatency(
    providerIds: string[],
    latencies: Record<string, number>
  ): string {
    let minLatency = Infinity;
    let selected = providerIds[0];

    for (const id of providerIds) {
      const latency = latencies[id] ?? Infinity;
      if (latency < minLatency) {
        minLatency = latency;
        selected = id;
      }
    }

    return selected;
  }

  reset(): void {
    this.roundRobinIndex.clear();
  }
}

export const loadBalancer = new LoadBalancer();
