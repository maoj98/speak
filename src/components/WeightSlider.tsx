interface WeightSliderProps {
  providerId: string;
  providerName: string;
  weight: number;
  totalWeight: number;
  onChange: (providerId: string, weight: number) => void;
  disabled?: boolean;
}

const providerColors: Record<string, string> = {
  openai: 'from-emerald-400 to-emerald-600',
  anthropic: 'from-violet-400 to-violet-600',
  local: 'from-orange-400 to-orange-600',
};

export default function WeightSlider({
  providerId,
  providerName,
  weight,
  totalWeight,
  onChange,
  disabled = false,
}: WeightSliderProps) {
  const percentage = totalWeight > 0 ? Math.round((weight / totalWeight) * 100) : 0;
  const gradient = providerColors[providerId] || 'from-cyan-400 to-cyan-600';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">{providerName}</span>
        <span className="text-sm text-cyan-400 font-mono">{weight} ({percentage}%)</span>
      </div>
      <div className="relative">
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${gradient} transition-all duration-300`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={weight}
          onChange={(e) => onChange(providerId, Number(e.target.value))}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        <div
          className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gradient-to-r ${gradient} border-2 border-slate-900 shadow-lg pointer-events-none transition-all duration-150`}
          style={{ left: `calc(${percentage}% - 8px)` }}
        />
      </div>
    </div>
  );
}
