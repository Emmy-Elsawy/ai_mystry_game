import React, { useEffect, useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/Toast';
import { AuthScreen } from './components/AuthScreen';
import { Headquarters } from './components/Headquarters';
import { CaseSelection } from './components/CaseSelection';
import { InvestigationRoom } from './components/InvestigationRoom';
import { AchievementsView } from './components/AchievementsView';
import { CaseBriefingModal } from './components/CaseBriefingModal';
import { CelebrationNotification } from './components/CelebrationNotification';
import { CaseSummary } from './types/game';

const MainRouter: React.FC = () => {
  const { currentScreen, openCase } = useGame();
  const [briefingCase, setBriefingCase] = useState<CaseSummary | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentScreen]);

  if (currentScreen === 'AUTH') {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[#080B12] text-[#F3F6FC] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16">
        {currentScreen === 'HQ' && <Headquarters />}
        {currentScreen === 'CASES' && (
          <CaseSelection onOpenBriefing={(c) => setBriefingCase(c)} />
        )}
        {currentScreen === 'INVESTIGATION' && <InvestigationRoom />}
        {currentScreen === 'ACHIEVEMENTS' && <AchievementsView />}
      </main>

      {/* Case Briefing Dossier Modal */}
      {briefingCase && (
        <CaseBriefingModal
          caseItem={briefingCase}
          onClose={() => setBriefingCase(null)}
          onStart={(id) => {
            setBriefingCase(null);
            openCase(id);
          }}
        />
      )}

      {/* Subdued Footer */}
      <footer className="border-t border-slate-800/80 bg-[#06080E] py-6 px-6 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>AI MYSTERY INVESTIGATION · CRIMINAL FORENSIC DIVISION</span>
          <span>GROUND TRUTH DETERMINATION SYSTEM</span>
        </div>
      </footer>

      <ToastContainer />
      <CelebrationNotification />
    </div>
  );
};

export default function App() {
  return (
    <GameProvider>
      <MainRouter />
    </GameProvider>
  );
}
