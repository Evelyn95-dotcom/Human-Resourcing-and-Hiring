
import React from 'react';
import { AppView } from '../types';

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate }) => {
  const navItems = [
    { id: AppView.DASHBOARD, label: 'HR Hub', icon: '🏠' },
    { id: AppView.LIVE_CHAT, label: 'AI Interview', icon: '🎙️' },
    { id: AppView.VISION, label: 'Resume Lab', icon: '📄' },
    { id: AppView.CREATIVE, label: 'Branding Studio', icon: '🎨' },
    { id: AppView.RESEARCH, label: 'Talent Market', icon: '🔍' },
  ];

  return (
    <aside className="w-64 glass border-r border-slate-800 flex flex-col h-full hidden md:flex">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
          HR & Hiring
        </h1>
        <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-semibold">Talent Intelligence</p>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              activeView === item.id
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-900/50 rounded-lg p-3 flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold">
            HR
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">HR Recruiter AI</p>
            <p className="text-[10px] text-emerald-500 flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
              Gemini 3 Pro Online
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
