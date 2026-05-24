import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  Settings,
  BarChart3,
  Terminal,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { useConfigStore } from '@/config/configStore';
import { useAppStore } from '@/store/useAppStore';

const navItems = [
  { path: '/', label: '对话测试', icon: MessageSquare },
  { path: '/router', label: '路由策略', icon: Settings },
  { path: '/stats', label: '统计面板', icon: BarChart3 },
  { path: '/admin/stats', label: 'Admin Stats', icon: Terminal },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const { lastUpdated, reloadProviders } = useConfigStore();
  const { toast, hideToast } = useAppStore();

  const handleHotReload = async () => {
    await reloadProviders();
    useAppStore.getState().showToast('配置已热加载', 'success');
  };

  const getToastStyles = () => {
    if (!toast) return '';
    const base = 'fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg transform transition-all duration-300';
    switch (toast.type) {
      case 'success':
        return `${base} bg-emerald-500/90 text-white border border-emerald-400/50`;
      case 'error':
        return `${base} bg-red-500/90 text-white border border-red-400/50`;
      default:
        return `${base} bg-cyan-500/90 text-white border border-cyan-400/50`;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      {toast && (
        <div className={getToastStyles()} onClick={hideToast}>
          {toast.message}
        </div>
      )}

      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-16'
        } bg-slate-800/50 backdrop-blur-sm border-r border-slate-700/50 transition-all duration-300 flex flex-col`}
      >
        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-cyan-400 to-violet-500 rounded-lg flex items-center justify-center">
                <Terminal size={18} />
              </div>
              <h1 className="font-bold text-lg bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                模型网关
              </h1>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-400 border border-cyan-500/30'
                    : 'hover:bg-slate-700/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon size={20} className={isActive ? 'text-cyan-400' : 'group-hover:text-cyan-400 transition-colors'} />
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {sidebarOpen && lastUpdated && (
          <div className="p-4 border-t border-slate-700/50">
            <button
              onClick={handleHotReload}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50 rounded-lg transition-colors"
            >
              <RefreshCw size={14} />
              热加载配置
            </button>
            <p className="mt-2 text-xs text-slate-500 text-center">
              最后更新: {new Date(lastUpdated).toLocaleTimeString()}
            </p>
          </div>
        )}
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
