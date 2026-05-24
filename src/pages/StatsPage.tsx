import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  ReferenceLine,
} from 'recharts';
import { RefreshCw, Activity, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useConfigStore } from '@/config/configStore';

const providerColors: Record<string, string> = {
  openai: '#10b981',
  anthropic: '#8b5cf6',
  local: '#f97316',
};

const providerNames: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  local: '本地模型',
};

export default function StatsPage() {
  const { statsData, aggregatedStats, isStatsLoading, loadStats, refreshStats, filterStatsData } = useAppStore();
  const { providers } = useConfigStore();
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<number>(24 * 60 * 60 * 1000);

  useEffect(() => {
    loadStats();
    const interval = setInterval(() => {
      refreshStats();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadStats, refreshStats]);

  const filteredData = filterStatsData({
    model: selectedProvider === 'all' ? undefined : selectedProvider,
    timeRange,
  });

  type ChartDataPoint = {
    timeLabel: string;
    [key: string]: string | number;
  };

  const callCountData = filteredData.reduce((acc: ChartDataPoint[], point) => {
    const existing = acc.find(d => d.timeLabel === point.timeLabel);
    if (existing) {
      existing[point.provider] = (existing[point.provider] as number) + point.callCount;
    } else {
      const newPoint: ChartDataPoint = { timeLabel: point.timeLabel };
      providers.forEach(p => {
        newPoint[p.id] = p.id === point.provider ? point.callCount : 0;
      });
      acc.push(newPoint);
    }
    return acc;
  }, [] as ChartDataPoint[]);

  const latencyData = filteredData.reduce((acc: ChartDataPoint[], point) => {
    const existing = acc.find(d => d.timeLabel === point.timeLabel);
    if (existing) {
      const countKey = `${point.provider}_count`;
      if (!existing[countKey]) {
        existing[countKey] = 0;
        existing[point.provider] = 0;
      }
      const count = (existing[countKey] as number) + 1;
      const prevAvg = existing[point.provider] as number;
      existing[point.provider] = ((prevAvg * (count - 1)) + point.avgLatency) / count;
      existing[countKey] = count;
    } else {
      const newPoint: ChartDataPoint = { timeLabel: point.timeLabel };
      providers.forEach(p => {
        newPoint[p.id] = p.id === point.provider ? point.avgLatency : 0;
        newPoint[`${p.id}_count`] = p.id === point.provider ? 1 : 0;
      });
      acc.push(newPoint);
    }
    return acc;
  }, [] as ChartDataPoint[]);

  const errorRateData = filteredData.reduce((acc: ChartDataPoint[], point) => {
    const existing = acc.find(d => d.timeLabel === point.timeLabel);
    if (existing) {
      existing[point.provider] = Math.max(
        existing[point.provider] as number,
        point.errorRate
      );
    } else {
      const newPoint: ChartDataPoint = { timeLabel: point.timeLabel };
      providers.forEach(p => {
        newPoint[p.id] = p.id === point.provider ? point.errorRate : 0;
      });
      acc.push(newPoint);
    }
    return acc;
  }, [] as ChartDataPoint[]);

  const StatCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    color,
  }: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ElementType;
    color: string;
  }) => (
    <div className="p-5 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:border-slate-600/50 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2 rounded-lg ${color.replace('text-', 'bg-').replace('400', '500/20')}`}>
          <Icon size={20} className={color} />
        </div>
      </div>
    </div>
  );

  if (isStatsLoading && statsData.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <RefreshCw size={32} className="animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">请求统计</h2>
          <p className="text-sm text-slate-400 mt-1">
            实时监控各模型的调用量、延迟和错误率
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(Number(e.target.value))}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value={60 * 60 * 1000}>最近 1 小时</option>
            <option value={6 * 60 * 60 * 1000}>最近 6 小时</option>
            <option value={12 * 60 * 60 * 1000}>最近 12 小时</option>
            <option value={24 * 60 * 60 * 1000}>最近 24 小时</option>
          </select>
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">全部 Provider</option>
            {providers.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={refreshStats}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm text-slate-300 transition-colors"
          >
            <RefreshCw size={14} />
            刷新
          </button>
        </div>
      </div>

      {aggregatedStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="总调用量"
            value={aggregatedStats.totalCalls.toLocaleString()}
            subtitle="24 小时累计"
            icon={Activity}
            color="text-cyan-400"
          />
          <StatCard
            title="平均延迟"
            value={`${aggregatedStats.avgLatency}ms`}
            subtitle="所有模型平均"
            icon={Clock}
            color="text-emerald-400"
          />
          <StatCard
            title="错误率"
            value={`${aggregatedStats.errorRate}%`}
            subtitle="24 小时平均"
            icon={AlertTriangle}
            color={aggregatedStats.errorRate > 2 ? 'text-red-400' : 'text-emerald-400'}
          />
          <StatCard
            title="活跃模型"
            value={Object.keys(aggregatedStats.byProvider).length}
            subtitle="在线 Provider"
            icon={TrendingUp}
            color="text-violet-400"
          />
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-6">
        <div className="p-5 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50">
          <h3 className="text-lg font-semibold text-white mb-4">调用量趋势</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={callCountData}>
                <defs>
                  {providers.map(p => (
                    <linearGradient key={p.id} id={`color${p.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={providerColors[p.id]} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={providerColors[p.id]} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#f1f5f9',
                  }}
                />
                <Legend />
                {providers.map(p => (
                  <Area
                    key={p.id}
                    type="monotone"
                    dataKey={p.id}
                    name={providerNames[p.id] || p.name}
                    stroke={providerColors[p.id]}
                    fill={`url(#color${p.id})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">平均延迟对比</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={latencyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f1f5f9',
                    }}
                    formatter={(value: number) => [`${Math.round(value)}ms`, '']}
                  />
                  <Legend />
                  {providers.map(p => (
                    <Bar
                      key={p.id}
                      dataKey={p.id}
                      name={providerNames[p.id] || p.name}
                      fill={providerColors[p.id]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-5 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">错误率趋势</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={errorRateData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <ReferenceLine y={2} stroke="#ef4444" strokeDasharray="5 5" label={{ value: '告警阈值 2%', fill: '#ef4444', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f1f5f9',
                    }}
                    formatter={(value: number) => [`${value.toFixed(2)}%`, '']}
                  />
                  <Legend />
                  {providers.map(p => (
                    <Line
                      key={p.id}
                      type="monotone"
                      dataKey={p.id}
                      name={providerNames[p.id] || p.name}
                      stroke={providerColors[p.id]}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                      activeDot={{ r: 5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
