import { useState, useCallback, useRef, useEffect } from 'react';
import type { SSEMessage, ProviderType, ProviderConfig } from '@/providers/types';
import { ProviderFactory } from '@/providers/ProviderFactory';
import type { BaseProvider } from '@/providers/BaseProvider';
import { modelMatcher } from '@/router/ModelMatcher';
import type { ChatOptions } from '@/providers/types';
import type { RouterStrategy } from '@/router/types';

interface UseSSEOptions {
  providerConfigs: { id: string; name: string; type: string }[];
  routerStrategy: RouterStrategy;
  targetModel?: string;
}

interface ProviderResponse {
  providerId: string;
  providerName: string;
  content: string;
  isStreaming: boolean;
  isDone: boolean;
  latency: number;
  error?: string;
}

interface ChatTurn {
  id: string;
  prompt: string;
  timestamp: number;
  responses: Map<string, ProviderResponse>;
}

interface MergedResponse {
  providerId: string;
  providerName: string;
  turns: Array<{
    prompt: string;
    response: ProviderResponse;
    timestamp: number;
  }>;
  currentResponse?: ProviderResponse;
}

export function useSSE({ providerConfigs, routerStrategy, targetModel }: UseSSEOptions) {
  const [currentResponses, setCurrentResponses] = useState<Map<string, ProviderResponse>>(new Map());
  const [history, setHistory] = useState<ChatTurn[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllers = useRef<Map<string, AbortController>>(new Map());
  const providersRef = useRef<BaseProvider[]>([]);
  const currentPromptRef = useRef<string>('');
  const currentResponsesRef = useRef<Map<string, ProviderResponse>>(new Map());

  useEffect(() => {
    currentResponsesRef.current = currentResponses;
  }, [currentResponses]);

  useEffect(() => {
    const configs = providerConfigs.filter(p => 
      routerStrategy.fallbackChain.some(f => f.providerId === p.id && f.enabled)
    );
    providersRef.current = ProviderFactory.createAll(
      configs.map(c => ({
        ...c,
        type: c.type as ProviderType,
        models: [],
        enabled: true,
        timeout: 30000,
        baseUrl: '',
      } as ProviderConfig))
    );
  }, [providerConfigs, routerStrategy.fallbackChain]);

  const sendMessage = useCallback(async (
    prompt: string,
    options?: ChatOptions
  ) => {
    if (!prompt.trim()) return;

    abortControllers.current.forEach(ctrl => ctrl.abort());
    abortControllers.current.clear();

    currentPromptRef.current = prompt;

    const model = targetModel || options?.model || 'all-models';
    const matchedProviders = modelMatcher.match(model, routerStrategy.modelMatchRules) ||
      providerConfigs.filter(p => p.type !== 'local').map(p => p.id);

    const targetProviders = matchedProviders.filter(id =>
      providerConfigs.some(p => p.id === id)
    );

    const initialResponses = new Map<string, ProviderResponse>();
    for (const providerId of targetProviders) {
      const config = providerConfigs.find(p => p.id === providerId);
      if (config) {
        initialResponses.set(providerId, {
          providerId,
          providerName: config.name,
          content: '',
          isStreaming: true,
          isDone: false,
          latency: 0,
        });
      }
    }
    setCurrentResponses(initialResponses);
    currentResponsesRef.current = initialResponses;
    setIsStreaming(true);

    const streamPromises = targetProviders.map(async (providerId) => {
      const provider = providersRef.current.find(p => p.getId() === providerId);
      if (!provider) return;

      const controller = new AbortController();
      abortControllers.current.set(providerId, controller);

      try {
        for await (const message of provider.chat(prompt, options)) {
          if (controller.signal.aborted) break;

          handleMessage(message);
        }
      } catch (error) {
        handleError(providerId, error instanceof Error ? error.message : '未知错误');
      }
    });

    await Promise.allSettled(streamPromises);
    setIsStreaming(false);

    const completedResponses = new Map(currentResponsesRef.current);
    completedResponses.forEach((resp, id) => {
      completedResponses.set(id, { ...resp, isStreaming: false, isDone: true });
    });

    const newTurn: ChatTurn = {
      id: `turn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      prompt: currentPromptRef.current,
      timestamp: Date.now(),
      responses: new Map(completedResponses),
    };

    setHistory(prev => {
      const lastTurn = prev[prev.length - 1];
      if (lastTurn && lastTurn.prompt === newTurn.prompt && 
          Math.abs(lastTurn.timestamp - newTurn.timestamp) < 1000) {
        return prev;
      }
      return [...prev, newTurn];
    });

    setCurrentResponses(new Map());
    currentResponsesRef.current = new Map();
  }, [targetModel, providerConfigs, routerStrategy.modelMatchRules]);

  const handleMessage = useCallback((message: SSEMessage) => {
    setCurrentResponses(prev => {
      const next = new Map(prev);
      const current = next.get(message.providerId);
      if (current) {
        next.set(message.providerId, {
          ...current,
          content: current.content + message.delta,
          isDone: message.done,
          isStreaming: !message.done,
          latency: message.latency,
        });
      }
      currentResponsesRef.current = next;
      return next;
    });
  }, []);

  const handleError = useCallback((providerId: string, error: string) => {
    setCurrentResponses(prev => {
      const next = new Map(prev);
      const current = next.get(providerId);
      if (current) {
        next.set(providerId, {
          ...current,
          isDone: true,
          isStreaming: false,
          error,
        });
      }
      currentResponsesRef.current = next;
      return next;
    });
  }, []);

  const stopStreaming = useCallback(() => {
    abortControllers.current.forEach(ctrl => ctrl.abort());
    abortControllers.current.clear();
    setIsStreaming(false);
  }, []);

  const clearResponses = useCallback(() => {
    stopStreaming();
    setCurrentResponses(new Map());
    currentResponsesRef.current = new Map();
    setHistory([]);
  }, [stopStreaming]);

  const mergedResponses = new Map<string, MergedResponse>();
  const allProviderIds = new Set([
    ...history.flatMap(turn => Array.from(turn.responses.keys())),
    ...Array.from(currentResponses.keys()),
  ]);

  allProviderIds.forEach(providerId => {
    const config = providerConfigs.find(p => p.id === providerId);
    if (!config) return;

    const turns: MergedResponse['turns'] = [];

    history.forEach(turn => {
      const resp = turn.responses.get(providerId);
      if (resp) {
        turns.push({
          prompt: turn.prompt,
          response: resp,
          timestamp: turn.timestamp,
        });
      }
    });

    const currentResponse = currentResponses.get(providerId);

    mergedResponses.set(providerId, {
      providerId,
      providerName: config.name,
      turns,
      currentResponse,
    });
  });

  return {
    responses: mergedResponses,
    currentResponses,
    history,
    isStreaming,
    sendMessage,
    stopStreaming,
    clearResponses,
  };
}
