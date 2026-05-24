import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, Check, RefreshCw, Download } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { StatsDataPoint, AggregatedStats } from '@/mock/stats';

interface AdminStatsResponse {
  success: boolean;
  timestamp: number;
  timeRange: string;
  filter: {
    model?: string;
  };
  summary: AggregatedStats;
  data: StatsDataPoint[];
}

export default function AdminStats() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { statsData, aggregatedStats, loadStats, refreshStats, filterStatsData } = useAppStore();
  const [jsonData, setJsonData] = useState<AdminStatsResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'json' | 'table'>('json');

  const modelFilter = searchParams.get('model') || undefined;
  const timeRangeParam = searchParams.get('timeRange');
  
  const timeRangeMs = timeRangeParam ? parseInt(timeRangeParam) : 24 * 60 * 60 * 1000;

  useEffect(() => {
    loadStats();
    const interval = setInterval(() => {
      refreshStats();
    }, 3000);
    return () => clearInterval(interval);
  }, [loadStats, refreshStats]);

  useEffect(() => {
    if (aggregatedStats && statsData.length > 0) {
      const filtered = filterStatsData({
        model: modelFilter,
        timeRange: timeRangeMs,
      });

      const filteredAggregated = filtered.length > 0 ? {
        totalCalls: filtered.reduce((sum, d) => sum + d.callCount, 0),
        avgLatency: Math.round(filtered.reduce((sum, d) => sum + d.avgLatency * d.callCount, 0) / filtered.reduce((sum, d) => sum + d.callCount, 0)),
        errorRate: Math.round((filtered.reduce((sum, d) => sum + d.errorCount, 0) / filtered.reduce((sum, d) => sum + d.callCount, 0)) * 10000) / 100,
        byProvider: filtered.reduce((acc, d) => {
          if (!acc[d.provider]) {
            acc[d.provider] = { totalCalls: 0, avgLatency: 0, errorRate: 0 };
          }
          acc[d.provider].totalCalls += d.callCount;
          acc[d.provider].avgLatency += d.avgLatency * d.callCount;
          acc[d.provider].errorRate += d.errorCount;
          return acc;
        }, {} as AggregatedStats['byProvider']),
      } : aggregatedStats;

      Object.keys(filteredAggregated.byProvider).forEach(provider => {
        const p = filteredAggregated.byProvider[provider];
        p.avgLatency = p.totalCalls > 0 ? Math.round(p.avgLatency / p.totalCalls) : 0;
        p.errorRate = p.totalCalls > 0 ? Math.round((p.errorRate / p.totalCalls) * 10000) / 100 : 0;
      });

      const response: AdminStatsResponse = {
        success: true,
        timestamp: Date.now(),
        timeRange: `${Math.round(timeRangeMs / (1000 * 60 * 60))}h`,
        filter: { model: modelFilter },
        summary: filteredAggregated,
        data: filtered,
      };

      setJsonData(response);
    }
  }, [statsData, aggregatedStats, modelFilter, timeRangeMs, filterStatsData]);

  const handleCopy = async () => {
    if (jsonData) {
      await navigator.clipboard.writeText(JSON.stringify(jsonData, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (jsonData) {
      const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stats-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Admin Stats API</h2>
          <p className="text-sm text-slate-400 mt-1">
            实时统计数据接口，支持按模型和时间范围过滤
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode(viewMode === 'json' ? 'table' : 'json')}
            className="px-3 py-1.5 text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 transition-colors"
          >
            {viewMode === 'json' ? '表格视图' : 'JSON 视图'}
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 transition-colors"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            {copied ? '已复制' : '复制'}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 transition-colors"
          >
            <Download size={14} />
            下载
          </button>
          <button
            onClick={refreshStats}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 rounded-lg text-cyan-400 transition-colors"
          >
            <RefreshCw size={14} />
            刷新
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">模型过滤:</span>
          <input
            type="text"
            value={modelFilter || ''}
            onChange={(e) => updateFilter('model', e.target.value)}
            placeholder="例如: openai, gpt-4"
            className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none w-48"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">时间范围:</span>
          <select
            value={timeRangeMs}
            onChange={(e) => updateFilter('timeRange', e.target.value)}
            className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value={3600000}>1 小时</option>
            <option value={21600000}>6 小时</option>
            <option value={43200000}>12 小时</option>
            <option value={86400000}>24 小时</option>
          </select>
        </div>
        <div className="text-xs text-slate-500 font-mono ml-auto">
          GET /admin/stats{searchParams.toString() ? `?${searchParams.toString()}` : ''}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-800/50 rounded-xl border border-slate-700/50">
        {viewMode === 'json' ? (
          <pre className="p-4 text-sm font-mono text-slate-300 overflow-auto">
            <code>
              {jsonData ? JSON.stringify(jsonData, null, 2) : '加载中...'}
            </code>
          </pre>
        ) : (
          <div className="p-4">
            {jsonData && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-cyan-400 mb-3">汇总统计</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-2 px-3 text-slate-400 font-medium">Provider</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">调用量</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">平均延迟</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">错误率</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(jsonData.summary.byProvider).map(([provider, data]) => (
                          <tr key={provider} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                            <td className="py-2 px-3 text-slate-200">{provider}</td>
                            <td className="text-right py-2 px-3 text-slate-300 font-mono">{data.totalCalls.toLocaleString()}</td>
                            <td className="text-right py-2 px-3 text-slate-300 font-mono">{data.avgLatency}ms</td>
                            <td className={`text-right py-2 px-3 font-mono ${data.errorRate > 2 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {data.errorRate}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-cyan-400 mb-3">详细数据点</h4>
                  <div className="overflow-x-auto max-h-[400px]">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-slate-800">
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-2 px-3 text-slate-400 font-medium">时间</th>
                          <th className="text-left py-2 px-3 text-slate-400 font-medium">模型</th>
                          <th className="text-left py-2 px-3 text-slate-400 font-medium">Provider</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">调用量</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">延迟</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">P95</th>
                          <th className="text-right py-2 px-3 text-slate-400 font-medium">错误率</th>
                        </tr>
                      </thead>
                      <tbody>
                        {jsonData.data.slice(-50).reverse().map((point, idx) => (
                          <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                            <td className="py-2 px-3 text-slate-400 font-mono">{point.timeLabel}</td>
                            <td className="py-2 px-3 text-slate-200">{point.model}</td>
                            <td className="py-2 px-3 text-slate-300">{point.provider}</td>
                            <td className="text-right py-2 px-3 text-slate-300 font-mono">{point.callCount}</td>
                            <td className="text-right py-2 px-3 text-slate-300 font-mono">{point.avgLatency}ms</td>
                            <td className="text-right py-2 px-3 text-slate-300 font-mono">{point.p95Latency}ms</td>
                            <td className={`text-right py-2 px-3 font-mono ${point.errorRate > 2 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {point.errorRate}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
