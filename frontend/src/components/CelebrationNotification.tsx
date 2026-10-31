import React from 'react';
import { useGame } from '../context/GameContext';
import { Award, Sparkles, Star, Trophy, X, CheckCircle2 } from 'lucide-react';

export const CelebrationNotification: React.FC = () => {
  const { celebration, dismissCelebration } = useGame();

  if (!celebration) return null;

  const isMajor = celebration.points >= 50 || celebration.type === 'case_solved';

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-lg px-4 pointer-events-none animate-in fade-in slide-in-from-top-6 duration-300">
      {/* Background Ambient Glow */}
      <div className={`absolute inset-0 rounded-2xl blur-2xl opacity-60 -z-10 ${
        isMajor
          ? 'bg-gradient-to-r from-amber-500/40 via-yellow-400/30 to-amber-500/40'
          : 'bg-gradient-to-r from-[#4DA8FF]/40 via-cyan-400/30 to-[#43D6A0]/40'
      }`} />

      {/* Confetti & Sparkles Overlay */}
      <div className="absolute -inset-4 overflow-hidden pointer-events-none -z-10">
        {[...Array(16)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full animate-ping"
            style={{
              top: `${Math.random() * 80 + 10}%`,
              left: `${Math.random() * 90 + 5}%`,
              width: `${Math.random() * 6 + 3}px`,
              height: `${Math.random() * 6 + 3}px`,
              backgroundColor: i % 2 === 0 ? '#FBBF24' : '#38BDF8',
              animationDuration: `${Math.random() * 1.5 + 1}s`,
              animationDelay: `${Math.random() * 0.5}s`
            }}
          />
        ))}
      </div>

      {/* Celebratory Card Body */}
      <div className={`relative pointer-events-auto rounded-2xl border p-5 shadow-2xl backdrop-blur-xl transition-all duration-300 ${
        isMajor
          ? 'bg-[#18150C]/95 border-amber-400/60 shadow-amber-500/20 text-white ring-2 ring-amber-400/30'
          : 'bg-[#0B1526]/95 border-[#4DA8FF]/60 shadow-[#4DA8FF]/20 text-white ring-1 ring-[#4DA8FF]/30'
      }`}>
        <div className="flex items-start gap-4">
          {/* Trophy / Star Medallion */}
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border shadow-lg ${
            isMajor
              ? 'bg-gradient-to-br from-amber-400 to-yellow-600 text-black border-amber-300 shadow-amber-500/40 animate-pulse'
              : 'bg-gradient-to-br from-[#4DA8FF] to-blue-700 text-white border-blue-400 shadow-blue-500/30'
          }`}>
            {isMajor ? <Trophy className="w-7 h-7" /> : <Star className="w-7 h-7 fill-white/80" />}
          </div>

          {/* Text Content */}
          <div className="flex-1 min-w-0 pr-6">
            <div className="flex items-center gap-2 mb-1">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider font-mono ${
                isMajor
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                  : 'bg-[#4DA8FF]/20 text-[#4DA8FF] border border-[#4DA8FF]/40'
              }`}>
                <Sparkles className="w-3 h-3" />
                POINTS CELEBRATION!
              </span>

              <span className={`font-mono text-sm font-black px-2.5 py-0.5 rounded-md ${
                isMajor
                  ? 'bg-amber-400 text-black shadow-md shadow-amber-500/30'
                  : 'bg-[#4DA8FF] text-black shadow-md shadow-[#4DA8FF]/30'
              }`}>
                +{celebration.points} XP
              </span>
            </div>

            <h4 className="text-base font-extrabold text-white tracking-tight leading-snug">
              {celebration.title}
            </h4>

            <p className="text-xs text-slate-200 mt-1 leading-relaxed font-medium">
              {celebration.subtitle}
            </p>

            {celebration.details && (
              <p className="text-[11px] text-slate-400 mt-1.5 italic truncate font-sans">
                "{celebration.details}"
              </p>
            )}
          </div>

          {/* Dismiss button */}
          <button
            onClick={dismissCelebration}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-700/60 transition-colors"
            title="Dismiss celebration"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Sparkle Bar */}
        <div className="mt-3.5 pt-3 border-t border-slate-700/60 flex items-center justify-between text-[11px] font-mono">
          <span className="text-slate-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Detective Service Record Updated</span>
          </span>
          <span className={`font-bold ${isMajor ? 'text-amber-300' : 'text-[#4DA8FF]'}`}>
            COMMENDATION RECORDED
          </span>
        </div>
      </div>
    </div>
  );
};
