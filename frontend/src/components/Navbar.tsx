import React from 'react';
import { useGame } from '../context/GameContext';
import { Volume2, VolumeX, LogOut, Shield } from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    playerName,
    playerRank,
    playerXp,
    audioEnabled,
    toggleAudio,
    logoutUser,
    activeCaseId
  } = useGame();

  if (currentScreen === 'AUTH') return null;

  return (
    <header className="sticky top-0 z-40 bg-[#080B12]/95 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-6 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 xl:gap-8">
        {/* Zone 1: Brand wordmark single text element */}
        <button
          onClick={() => setCurrentScreen('HQ')}
          className="text-sm sm:text-lg font-bold tracking-tight text-[#F3F6FC] hover:text-[#4DA8FF] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2"
        >
          <Shield className="w-5 h-5 text-[#4DA8FF]" />
          <span>AI MYSTERY INVESTIGATION</span>
        </button>

        {/* Zone 2: 4-5 clean single-line nav links */}
        <nav className="hidden xl:flex items-center gap-4 text-sm font-medium text-slate-300">
          <button
            onClick={() => setCurrentScreen('HQ')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentScreen === 'HQ' ? 'text-[#4DA8FF] font-semibold' : 'hover:text-[#F3F6FC]'
            }`}
          >
            Headquarters
          </button>
          <button
            onClick={() => setCurrentScreen('CASES')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentScreen === 'CASES' ? 'text-[#4DA8FF] font-semibold' : 'hover:text-[#F3F6FC]'
            }`}
          >
            Case Archives
          </button>
          <button
            onClick={() => setCurrentScreen('INVESTIGATION')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentScreen === 'INVESTIGATION' ? 'text-[#4DA8FF] font-semibold' : 'hover:text-[#F3F6FC]'
            }`}
          >
            Active Case
          </button>
          <button
            onClick={() => setCurrentScreen('ACHIEVEMENTS')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentScreen === 'ACHIEVEMENTS' ? 'text-[#4DA8FF] font-semibold' : 'hover:text-[#F3F6FC]'
            }`}
          >
            Achievements
          </button>
        </nav>

        {/* Zone 3: Audio toggle + Player Dossier + Sign Out */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            onClick={toggleAudio}
            title={audioEnabled ? 'Mute Audio FX' : 'Enable Audio FX'}
            className="p-2 rounded-lg bg-slate-800/60 hover:bg-slate-700/60 text-slate-300 hover:text-white transition-colors"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-[#4DA8FF]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-semibold text-[#F3F6FC] leading-tight truncate max-w-[140px]">
              {playerName}
            </span>
            <span className="text-[11px] text-[#4DA8FF] font-medium leading-tight font-mono">
              {playerRank} · {playerXp} XP
            </span>
          </div>

          <button
            onClick={logoutUser}
            title="Sign Out of Session"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-red-400 bg-slate-800/50 hover:bg-red-950/30 rounded-lg border border-slate-700/60 hover:border-red-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
