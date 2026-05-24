import { useState, useEffect } from 'react';
import { Send, Square, Trash2, Zap } from 'lucide-react';
import ModelCard from '@/components/ModelCard';
import { useConfigStore } from '@/config/configStore';
import { useSSE } from '@/hooks/useSSE';

export default function ChatPage() {
  const [prompt, setPrompt] = useState('');
  const { providers, routerStrategy, loadConfig } = useConfigStore();

  const { responses, history, isStreaming, sendMessage, stopStreaming, clearResponses } = useSSE({
    providerConfigs: providers.map(p => ({
      id: p.id,
      name: p.name,
      type: p.type,
    })),
    routerStrategy,
    targetModel: 'all-models',
  });

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt) {
      sendMessage(trimmedPrompt);
      setPrompt('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleClearInput = () => {
    setPrompt('');
  };

  const handleClearAll = () => {
    clearResponses();
    setPrompt('');
  };

  const handleRetry = (providerId: string) => {
    sendMessage(prompt, { model: 'all-models' });
  };

  const responseArray = Array.from(responses.values());
  const enabledProviders = providers.filter(p =>
    routerStrategy.fallbackChain.some(f => f.providerId === p.id && f.enabled)
  );

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">多模型对话对比</h2>
          <p className="text-sm text-slate-400 mt-1">
            同时向多个模型发送请求，实时对比响应结果
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-cyan-500/20 text-cyan-400 rounded-full">
              <Zap size={12} className="animate-pulse" />
              正在生成...
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0">
        {enabledProviders.map((provider) => {
          const resp = responses.get(provider.id);
          return (
            <ModelCard
              key={provider.id}
              providerId={provider.id}
              providerName={provider.name}
              turns={resp?.turns || []}
              currentResponse={resp?.currentResponse}
              onRetry={() => handleRetry(provider.id)}
            />
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-auto">
        <div className="relative bg-slate-800/80 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入您的问题，按 Enter 发送，Shift+Enter 换行..."
            className="w-full px-5 py-4 bg-transparent border-none outline-none resize-none text-slate-100 placeholder:text-slate-500 min-h-[80px] max-h-[200px]"
            rows={2}
          />
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700/50">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearInput}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 rounded-lg transition-colors"
                title="清空输入框内容"
              >
                <Trash2 size={14} />
                清空输入
              </button>
              {(history.length > 0 || responses.size > 0) && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
                  title="清空所有对话历史"
                >
                  <Trash2 size={14} />
                  清除历史
                </button>
              )}
              <span className="text-xs text-slate-500 ml-2">
                {history.length > 0 ? `已进行 ${history.length} 轮对话 · ` : ''}
                将发送至 {routerStrategy.fallbackChain.filter(f => f.enabled).length} 个模型
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  className="flex items-center gap-1.5 px-5 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors font-medium"
                >
                  <Square size={14} />
                  停止
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!prompt.trim()}
                  className="flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all font-medium shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40"
                >
                  <Send size={14} />
                  发送
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
