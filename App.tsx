
import React, { useState } from 'react';
import { AppView } from './types';
import Dashboard from './components/Dashboard';
import LiveConversation from './components/LiveConversation';
import VisionLab from './components/VisionLab';
import CreativeStudio from './components/CreativeStudio';
import ResearchGrounding from './components/ResearchGrounding';
import Sidebar from './components/Sidebar';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);

  const renderView = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return <Dashboard onViewChange={setCurrentView} />;
      case AppView.LIVE_CHAT:
        return <LiveConversation />;
      case AppView.VISION:
        return <VisionLab />;
      case AppView.CREATIVE:
        return <CreativeStudio />;
      case AppView.RESEARCH:
        return <ResearchGrounding />;
      default:
        return <Dashboard onViewChange={setCurrentView} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      <Sidebar activeView={currentView} onNavigate={setCurrentView} />
      <main className="flex-1 relative overflow-y-auto">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(30,41,59,0.3),rgba(15,23,42,0.6))] pointer-events-none"></div>
        <div className="relative z-10">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
