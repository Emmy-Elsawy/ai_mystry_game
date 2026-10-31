import React from 'react';
import { useGame } from '../context/GameContext';
import { Award, Shield, CheckCircle2, Lock, Star, ChevronRight, Compass } from 'lucide-react';

export const AchievementsView: React.FC = () => {
  const { playerStats, playerRank, playerXp, playerName, setCurrentScreen } = useGame();

  const achievements = playerStats ? playerStats.achievements : [];
  const unlockedCount = achievements.filter(a => a.unlocked_at).length;

  const ranks = [
    { rank: 'Rookie Detective', minXp: 0, maxXp: 199, desc: 'Entry-level credentials. Initial forensic clearance.' },
    { rank: 'Junior Investigator', minXp: 200, maxXp: 449, desc: 'Certified in contradiction cross-referencing.' },
    { rank: 'Field Investigator', minXp: 450, maxXp: 799, desc: 'Specialized in high-stakes aviation and financial fraud.' },
    { rank: 'Senior Detective', minXp: 800, maxXp: 1199, desc: 'Lead investigator for multi-jurisdictional cyber syndicates.' },
    { rank: 'Master Investigator', minXp: 1200, maxXp: '2000+', desc: 'Supreme investigative authority and ground truth mastery.' }
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4DA8FF] tracking-wider uppercase mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Bureau Commendations & Career Records</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Detective Service Record
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Track your earned badges, deductive experience points, and progression through the official bureau detective ranks.
          </p>
        </div>

        <button
          onClick={() => setCurrentScreen('CASES')}
          className="px-4 py-2 bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 self-start"
        >
          <Compass className="w-4 h-4 text-[#4DA8FF]" />
          <span>Case Map</span>
        </button>
      </div>

      {/* Detective Profile Badge Strip */}
      <div className="rounded-xl border border-slate-800 bg-[#101522] p-6 lg:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#151C2B] border border-[#4DA8FF]/40 flex items-center justify-center text-[#4DA8FF] shadow-lg shadow-[#4DA8FF]/10 shrink-0">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs font-mono text-[#4DA8FF] font-semibold">{playerRank}</div>
            <h2 className="text-2xl font-bold text-white">{playerName}</h2>
            <div className="flex items-center gap-3 text-xs text-slate-400 font-mono mt-1">
              <span>XP: <strong className="text-white">{playerXp}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Commendations: <strong className="text-[#43D6A0]">{unlockedCount} / {achievements.length}</strong></span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs font-mono text-slate-300">
          <div className="text-slate-400 text-[10px] mb-1">SPECIAL RECOGNITION STATUS</div>
          <div className="text-[#4DA8FF] font-bold text-sm">
            {unlockedCount >= 7 ? 'MASTER OF EVIDENCE' : unlockedCount >= 4 ? 'FIELD OPERATIVE' : 'ROOKIE SERVICE'}
          </div>
        </div>
      </div>

      {/* Achievements Badges Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Official Commendation Badges ({unlockedCount}/{achievements.length})
          </h3>
          <span className="text-xs text-slate-400 font-mono">+50 to +75 XP Per Badge</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map(ach => {
            const isUnlocked = !!ach.unlocked_at;

            return (
              <div
                key={ach.id}
                className={`p-5 rounded-xl border transition-all flex flex-col justify-between ${
                  isUnlocked
                    ? 'border-amber-500/30 bg-gradient-to-b from-[#181C26] to-[#101522] text-slate-200 shadow-md'
                    : 'border-slate-800 bg-[#0B0F17]/70 text-slate-400 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-lg border ${
                      isUnlocked
                        ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                        : 'bg-slate-800/60 border-slate-700 text-slate-500'
                    }`}>
                      <Award className="w-5 h-5" />
                    </div>

                    <span className="font-mono text-[10px] uppercase font-bold">
                      {isUnlocked ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          UNLOCKED
                        </span>
                      ) : (
                        <span className="text-slate-500 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          CLASSIFIED
                        </span>
                      )}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white">{ach.title}</h4>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {ach.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 text-[10px] font-mono text-slate-400">
                  {isUnlocked && ach.unlocked_at ? (
                    <span>Date: {new Date(ach.unlocked_at).toLocaleDateString()}</span>
                  ) : (
                    <span>Objective Pending</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rank Ladder Progression Table */}
      <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">
          Bureau Detective Rank Hierarchy
        </h3>

        <div className="space-y-2">
          {ranks.map(r => {
            const isCurrent = r.rank === playerRank;
            return (
              <div
                key={r.rank}
                className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  isCurrent
                    ? 'border-[#4DA8FF] bg-[#152238] text-white shadow-md'
                    : 'border-slate-800 bg-[#0B0F17] text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Star className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#4DA8FF] fill-[#4DA8FF]' : 'text-slate-600'}`} />
                  <div>
                    <span className="font-bold text-sm block">{r.rank}</span>
                    <span className="text-slate-400 text-[11px]">{r.desc}</span>
                  </div>
                </div>

                <div className="font-mono text-right shrink-0">
                  <span className="text-slate-400 block text-[10px]">REQUIREMENT</span>
                  <span className={isCurrent ? 'text-[#4DA8FF] font-bold' : 'text-slate-300'}>
                    {r.minXp} – {r.maxXp} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
