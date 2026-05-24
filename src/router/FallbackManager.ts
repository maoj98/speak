import type { FallbackConfig } from './types';

export class FallbackManager {
  private retryCount: Map<string, number> = new Map();

  shouldFallback(
    error: string,
    config: FallbackConfig,
    providerId: string
  ): boolean {
    if (!config.enabled) return false;

    const retries = this.retryCount.get(providerId) || 0;
    if (retries >= config.maxRetries) {
      return true;
    }

    const errorLower = error.toLowerCase();
    return config.onErrors.some(err =>
      errorLower.includes(err.toLowerCase())
    );
  }

  getNextProvider(
    currentProviderId: string,
    fallbackChain: FallbackConfig[]
  ): FallbackConfig | null {
    const sortedChain = [...fallbackChain]
      .filter(f => f.enabled)
      .sort((a, b) => a.order - b.order);

    const currentIndex = sortedChain.findIndex(
      f => f.providerId === currentProviderId
    );

    if (currentIndex === -1 || currentIndex >= sortedChain.length - 1) {
      return null;
    }

    return sortedChain[currentIndex + 1];
  }

  incrementRetry(providerId: string): number {
    const current = this.retryCount.get(providerId) || 0;
    const next = current + 1;
    this.retryCount.set(providerId, next);
    return next;
  }

  resetRetry(providerId: string): void {
    this.retryCount.delete(providerId);
  }

  resetAll(): void {
    this.retryCount.clear();
  }

  getRetryCount(providerId: string): number {
    return this.retryCount.get(providerId) || 0;
  }
}

export const fallbackManager = new FallbackManager();
