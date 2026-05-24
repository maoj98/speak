import { GripVertical, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import type { FallbackConfig } from '@/router/types';

interface FallbackCardProps {
  config: FallbackConfig;
  providerName: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onUpdate: (updates: Partial<FallbackConfig>) => void;
  onRemove: () => void;
}

const providerColors: Record<string, string> = {
  openai: 'border-emerald-500/30 bg-emerald-500/5',
  anthropic: 'border-violet-500/30 bg-violet-500/5',
  local: 'border-orange-500/30 bg-orange-500/5',
};

export default function FallbackCard({
  config,
  providerName,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onUpdate,
  onRemove,
}: FallbackCardProps) {
  const borderClass = providerColors[config.providerId] || 'border-cyan-500/30';

  return (
    <div
      className={`p-4 rounded-xl border ${borderClass} backdrop-blur-sm transition-all duration-200 hover:shadow-md`}
    >
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1 pt-1">
          <GripVertical size={16} className="text-slate-500 cursor-grab" />
          <button
            onClick={onMoveUp}
            disabled={!canMoveUp}
            className="p-1 hover:bg-slate-700/50 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronUp size={14} className="text-slate-400" />
          </button>
          <button
            onClick={onMoveDown}
            disabled={!canMoveDown}
            className="p-1 hover:bg-slate-700/50 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronDown size={14} className="text-slate-400" />
          </button>
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-200">
                #{config.order} {providerName}
              </span>
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => onUpdate({ enabled: e.target.checked })}
                  className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-slate-900"
                />
                <span className="text-slate-400">启用</span>
              </label>
            </div>
            <button
              onClick={onRemove}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-slate-400">超时 (ms)</label>
              <input
                type="number"
                value={config.timeoutMs}
                onChange={(e) => onUpdate({ timeoutMs: Number(e.target.value) })}
                className="w-full px-3 py-1.5 text-sm bg-slate-800 border border-slate-600 rounded-lg focus:border-cyan-500 focus:outline-none text-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">最大重试</label>
              <input
                type="number"
                value={config.maxRetries}
                onChange={(e) => onUpdate({ maxRetries: Number(e.target.value) })}
                className="w-full px-3 py-1.5 text-sm bg-slate-800 border border-slate-600 rounded-lg focus:border-cyan-500 focus:outline-none text-slate-200"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">触发错误类型 (逗号分隔)</label>
            <input
              type="text"
              value={config.onErrors.join(', ')}
              onChange={(e) => onUpdate({
                onErrors: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
              })}
              className="w-full px-3 py-1.5 text-sm bg-slate-800 border border-slate-600 rounded-lg focus:border-cyan-500 focus:outline-none text-slate-200"
              placeholder="timeout, rate_limit, server_error"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
