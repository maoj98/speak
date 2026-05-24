import { useState } from 'react';
import { Plus, RotateCcw, Save, Trash2, GripVertical } from 'lucide-react';
import WeightSlider from '@/components/WeightSlider';
import FallbackCard from '@/components/FallbackCard';
import { useConfigStore } from '@/config/configStore';
import { useAppStore } from '@/store/useAppStore';
import type { ModelMatchRule, MatchType, LoadBalanceStrategy, FallbackConfig } from '@/router/types';

export default function RouterPage() {
  const { routerStrategy, providers, updateRouterStrategy, resetToDefaults } = useConfigStore();
  const { showToast } = useAppStore();
  const [activeTab, setActiveTab] = useState<'rules' | 'loadbalance' | 'fallback'>('rules');
  const [editingRule, setEditingRule] = useState<ModelMatchRule | null>(null);

  const totalWeight = Object.values(routerStrategy.loadBalancing.weights).reduce((a, b) => a + b, 0);

  const handleSaveStrategy = () => {
    showToast('路由策略已保存，立即生效', 'success');
  };

  const handleReset = () => {
    resetToDefaults();
    showToast('已恢复默认配置', 'info');
  };

  const handleWeightChange = (providerId: string, weight: number) => {
    const newWeights = {
      ...routerStrategy.loadBalancing.weights,
      [providerId]: weight,
    };
    updateRouterStrategy({
      loadBalancing: {
        ...routerStrategy.loadBalancing,
        weights: newWeights,
      },
    });
  };

  const handleStrategyChange = (strategy: LoadBalanceStrategy) => {
    updateRouterStrategy({
      loadBalancing: {
        ...routerStrategy.loadBalancing,
        strategy,
      },
    });
  };

  const handleAddRule = () => {
    const newRule: ModelMatchRule = {
      id: `rule-${Date.now()}`,
      pattern: '',
      type: 'prefix',
      targetProviders: [],
      priority: 5,
      enabled: true,
    };
    setEditingRule(newRule);
  };

  const handleSaveRule = () => {
    if (!editingRule) return;
    const exists = routerStrategy.modelMatchRules.some(r => r.id === editingRule.id);
    const newRules = exists
      ? routerStrategy.modelMatchRules.map(r => r.id === editingRule.id ? editingRule : r)
      : [...routerStrategy.modelMatchRules, editingRule];
    
    updateRouterStrategy({ modelMatchRules: newRules });
    setEditingRule(null);
    showToast('规则已保存', 'success');
  };

  const handleDeleteRule = (ruleId: string) => {
    const newRules = routerStrategy.modelMatchRules.filter(r => r.id !== ruleId);
    updateRouterStrategy({ modelMatchRules: newRules });
    showToast('规则已删除', 'info');
  };

  const handleUpdateRule = (field: keyof ModelMatchRule, value: unknown) => {
    if (!editingRule) return;
    setEditingRule({ ...editingRule, [field]: value });
  };

  const handleUpdateFallback = (providerId: string, updates: Partial<FallbackConfig>) => {
    const newChain = routerStrategy.fallbackChain.map(f =>
      f.providerId === providerId ? { ...f, ...updates } : f
    );
    updateRouterStrategy({ fallbackChain: newChain });
  };

  const handleMoveFallback = (providerId: string, direction: 'up' | 'down') => {
    const sorted = [...routerStrategy.fallbackChain].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex(f => f.providerId === providerId);
    if (idx === -1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
    
    const newChain = sorted.map((f, i) => ({ ...f, order: i + 1 }));
    updateRouterStrategy({ fallbackChain: newChain });
  };

  const tabs = [
    { key: 'rules', label: '模型匹配规则' },
    { key: 'loadbalance', label: '负载均衡' },
    { key: 'fallback', label: 'Fallback 链' },
  ] as const;

  const matchTypeOptions: { value: MatchType; label: string; desc: string }[] = [
    { value: 'prefix', label: '前缀匹配', desc: '模型名以指定前缀开头' },
    { value: 'regex', label: '正则匹配', desc: '使用正则表达式匹配' },
    { value: 'exact', label: '精确匹配', desc: '模型名完全相等' },
  ];

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">路由策略配置</h2>
          <p className="text-sm text-slate-400 mt-1">
            配置模型匹配规则、负载均衡策略和故障转移链
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 py-2 text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 rounded-lg transition-colors"
          >
            <RotateCcw size={14} />
            恢复默认
          </button>
          <button
            onClick={handleSaveStrategy}
            className="flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400 text-white rounded-lg transition-all font-medium shadow-lg shadow-cyan-500/20"
          >
            <Save size={14} />
            保存配置
          </button>
        </div>
      </div>

      <div className="flex gap-2 bg-slate-800/50 p-1 rounded-lg w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === tab.key
                ? 'bg-slate-700 text-cyan-400 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'rules' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">匹配规则</h3>
              <button
                onClick={handleAddRule}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg transition-colors"
              >
                <Plus size={14} />
                添加规则
              </button>
            </div>

            {editingRule && (
              <div className="p-4 bg-slate-800/80 backdrop-blur-sm rounded-xl border border-cyan-500/30 space-y-4">
                <h4 className="text-sm font-medium text-cyan-400">
                  {routerStrategy.modelMatchRules.some(r => r.id === editingRule.id) ? '编辑规则' : '新建规则'}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400">匹配类型</label>
                    <select
                      value={editingRule.type}
                      onChange={(e) => handleUpdateRule('type', e.target.value as MatchType)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                    >
                      {matchTypeOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400">优先级 (1-10)</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={editingRule.priority}
                      onChange={(e) => handleUpdateRule('priority', Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-400">匹配模式</label>
                  <input
                    type="text"
                    value={editingRule.pattern}
                    onChange={(e) => handleUpdateRule('pattern', e.target.value)}
                    placeholder="例如: gpt- 或 ^claude-"
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-400">目标 Provider</label>
                  <div className="flex flex-wrap gap-2">
                    {providers.map(p => (
                      <label key={p.id} className="flex items-center gap-1.5 text-sm text-slate-300">
                        <input
                          type="checkbox"
                          checked={editingRule.targetProviders.includes(p.id)}
                          onChange={(e) => {
                            const targets = e.target.checked
                              ? [...editingRule.targetProviders, p.id]
                              : editingRule.targetProviders.filter(id => id !== p.id);
                            handleUpdateRule('targetProviders', targets);
                          }}
                          className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-700 text-cyan-500"
                        />
                        {p.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setEditingRule(null)}
                    className="px-4 py-1.5 text-sm text-slate-400 hover:text-slate-200"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveRule}
                    className="px-4 py-1.5 text-sm bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg"
                  >
                    保存
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {routerStrategy.modelMatchRules
                .sort((a, b) => b.priority - a.priority)
                .map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center gap-3 p-4 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 hover:border-slate-600/50 transition-all"
                  >
                    <GripVertical size={16} className="text-slate-500 cursor-grab" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-xs rounded ${
                          rule.type === 'prefix' ? 'bg-emerald-500/20 text-emerald-400' :
                          rule.type === 'regex' ? 'bg-violet-500/20 text-violet-400' :
                          'bg-cyan-500/20 text-cyan-400'
                        }`}>
                          {rule.type}
                        </span>
                        <code className="text-sm text-slate-200 font-mono">{rule.pattern}</code>
                        <span className="text-xs text-slate-500">优先级: {rule.priority}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-400">目标:</span>
                        {rule.targetProviders.map(id => {
                          const p = providers.find(p => p.id === id);
                          return (
                            <span key={id} className="text-xs text-slate-300">
                              {p?.name || id}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => {
                            const newRules = routerStrategy.modelMatchRules.map(r =>
                              r.id === rule.id ? { ...r, enabled: e.target.checked } : r
                            );
                            updateRouterStrategy({ modelMatchRules: newRules });
                          }}
                          className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-700 text-cyan-500"
                        />
                      </label>
                      <button
                        onClick={() => setEditingRule(rule)}
                        className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded"
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === 'loadbalance' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">负载均衡策略</h3>
              <div className="grid grid-cols-3 gap-4 mb-6">
                {(['round_robin', 'weighted', 'least_latency'] as const).map((strategy) => (
                  <button
                    key={strategy}
                    onClick={() => handleStrategyChange(strategy)}
                    className={`p-4 rounded-xl border transition-all text-left ${
                      routerStrategy.loadBalancing.strategy === strategy
                        ? 'border-cyan-500/50 bg-cyan-500/10'
                        : 'border-slate-700/50 bg-slate-800/50 hover:border-slate-600/50'
                    }`}
                  >
                    <div className={`font-medium mb-1 ${
                      routerStrategy.loadBalancing.strategy === strategy ? 'text-cyan-400' : 'text-slate-200'
                    }`}>
                      {strategy === 'round_robin' ? '轮询' :
                       strategy === 'weighted' ? '加权轮询' : '最低延迟'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {strategy === 'round_robin' ? '依次循环分配请求' :
                       strategy === 'weighted' ? '按权重比例分配' : '选择延迟最低的节点'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-4">权重配置</h3>
              <div className="p-5 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 space-y-5">
                {providers.map((provider) => (
                  <WeightSlider
                    key={provider.id}
                    providerId={provider.id}
                    providerName={provider.name}
                    weight={routerStrategy.loadBalancing.weights[provider.id] || 0}
                    totalWeight={totalWeight}
                    onChange={handleWeightChange}
                    disabled={routerStrategy.loadBalancing.strategy !== 'weighted'}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fallback' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Fallback 链</h3>
            <p className="text-sm text-slate-400">
              当主 Provider 失败时，按照以下顺序尝试备选 Provider
            </p>
            <div className="space-y-3">
              {routerStrategy.fallbackChain
                .sort((a, b) => a.order - b.order)
                .map((config, idx, arr) => {
                  const provider = providers.find(p => p.id === config.providerId);
                  return provider ? (
                    <FallbackCard
                      key={config.providerId}
                      config={config}
                      providerName={provider.name}
                      canMoveUp={idx > 0}
                      canMoveDown={idx < arr.length - 1}
                      onMoveUp={() => handleMoveFallback(config.providerId, 'up')}
                      onMoveDown={() => handleMoveFallback(config.providerId, 'down')}
                      onUpdate={(updates) => handleUpdateFallback(config.providerId, updates)}
                      onRemove={() => handleUpdateFallback(config.providerId, { enabled: false })}
                    />
                  ) : null;
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
