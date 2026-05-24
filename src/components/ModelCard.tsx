import { useEffect, useRef } from 'react';
import { CheckCircle, XCircle, Loader2, RefreshCw, MessageCircle } from 'lucide-react';
import StreamingText from './StreamingText';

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
  prompt: string;
  response: ProviderResponse;
  timestamp: number;
}

interface ModelCardProps {
  providerId: string;
  providerName: string;
  turns: ChatTurn[];
  currentResponse?: ProviderResponse;
  onRetry?: () => void;
}

const providerColors: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  openai: {
    bg: 'from-emerald-500/10 to-emerald-600/5',
    border: 'border-emerald-500/30',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
  },
  anthropic: {
    bg: 'from-violet-500/10 to-violet-600/5',
    border: 'border-violet-500/30',
    text: 'text-violet-400',
    dot: 'bg-violet-400',
  },
  local: {
    bg: 'from-orange-500/10 to-orange-600/5',
    border: 'border-orange-500/30',
    text: 'text-orange-400',
    dot: 'bg-orange-400',
  },
};

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function ModelCard({
  providerId,
  providerName,
  turns,
  currentResponse,
  onRetry,
}: ModelCardProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const colors = providerColors[providerId] || providerColors.openai;

  const isStreaming = currentResponse?.isStreaming || false;
  const hasContent = turns.length > 0 || (currentResponse && currentResponse.content);
  const lastResponse = turns.length > 0 ? turns[turns.length - 1].response : currentResponse;
  const error = currentResponse?.error || (turns.length > 0 ? turns[turns.length - 1].response.error : undefined);
  const latency = currentResponse?.latency || lastResponse?.latency || 0;
  const isDone = currentResponse ? currentResponse.isDone : turns.length > 0;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [turns.length, currentResponse?.content]);

  return (
    <div
      className={`flex flex-col h-full bg-gradient-to-br ${colors.bg} backdrop-blur-sm rounded-xl border ${
        error ? 'border-red-500/50' : colors.border
      } transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${colors.dot} ${isStreaming ? 'animate-pulse' : ''}`} />
          <span className={`font-semibold ${colors.text}`}>{providerName}</span>
        </div>
        <div className="flex items-center gap-3">
          {isStreaming && (
            <span className="flex items-center gap-1 text-xs text-cyan-400">
              <Loader2 size={12} className="animate-spin" />
              生成中
            </span>
          )}
          {isDone && !error && lastResponse && (
            <span className="flex items-center gap-1 text-xs text-emerald-400">
              <CheckCircle size={12} />
              {latency}ms
            </span>
          )}
          {error && (
            <span className="flex items-center gap-1 text-xs text-red-400">
              <XCircle size={12} />
              错误
            </span>
          )}
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 p-4 overflow-y-auto min-h-[300px] max-h-[500px] space-y-4">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <XCircle size={32} className="text-red-400 mb-3" />
            <p className="text-red-400 text-sm mb-3">{error}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
              >
                <RefreshCw size={12} />
                重试
              </button>
            )}
          </div>
        ) : hasContent ? (
          <>
            {turns.map((turn, index) => (
              <div key={index} className="space-y-2">
                {index > 0 && <div className="border-t border-slate-700/50 my-4" />}
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MessageCircle size={12} className={colors.text} />
                  <span className="font-medium text-slate-300">Q: {turn.prompt}</span>
                  <span className="ml-auto text-slate-500">{formatTime(turn.timestamp)}</span>
                </div>
                <div className="pl-4 border-l-2 border-slate-700">
                  <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {turn.response.content}
                  </p>
                </div>
              </div>
            ))}

            {currentResponse && currentResponse.content && (
              <div className="space-y-2">
                {turns.length > 0 && <div className="border-t border-slate-700/50 my-4" />}
                {turns.length === 0 && (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <MessageCircle size={12} className={colors.text} />
                    <span className="font-medium text-slate-300">正在生成...</span>
                  </div>
                )}
                <div className="pl-4 border-l-2 border-slate-700">
                  <StreamingText
                    content={currentResponse.content}
                    isStreaming={currentResponse.isStreaming}
                    className="text-slate-200 text-sm leading-relaxed"
                    scrollContainerRef={scrollContainerRef}
                  />
                </div>
              </div>
            )}
          </>
        ) : isStreaming ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={24} className="animate-spin text-cyan-400" />
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-500 text-sm">
            等待输入...
          </div>
        )}
      </div>
    </div>
  );
}
