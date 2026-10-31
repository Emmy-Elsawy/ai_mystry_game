import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { apiFetchActionTimeline } from '../services/api';
import { ActionLog } from '../types/game';
import {
  Shield,
  Briefcase,
  Search,
  Award,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  TrendingUp,
  Compass
} from 'lucide-react';

export const Headquarters: React.FC = () => {
  const {
    playerName,
    playerRank,
    playerXp,
    playerId,
    cases,
    openCase,
    setCurrentScreen,
    setActiveCaseId,
    activeCaseId,
    playerStats
  } = useGame();

  const [recentActions, setRecentActions] = useState<ActionLog[]>([]);

  useEffect(() => {
    apiFetchActionTimeline('', playerId)
      .then(logs => setRecentActions(logs.slice(0, 6)))
      .catch(() => {});
  }, [playerId]);

  const activeCase = cases.find(c => c.id === activeCaseId) || cases[0];

  const getRankProgress = () => {
    const thresholds = [
      { rank: 'Rookie Detective', nextXp: 200 },
      { rank: 'Junior Investigator', nextXp: 450 },
      { rank: 'Field Investigator', nextXp: 800 },
      { rank: 'Senior Detective', nextXp: 1200 },
      { rank: 'Master Investigator', nextXp: 2000 }
    ];
    const current = thresholds.find(t => t.rank === playerRank) || thresholds[0];
    const pct = Math.min(100, Math.round((playerXp / current.nextXp) * 100));
    return { pct, nextXp: current.nextXp };
  };

  const rankInfo = getRankProgress();

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
      {/* Welcome Banner & Detective Credential */}
      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#101522] p-8 lg:p-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#4DA8FF]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4DA8FF] tracking-wider uppercase mb-2">
              <Shield className="w-3.5 h-3.5" />
              <span>Headquarters · Active Clearance</span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-[#F3F6FC] tracking-tight">
              Welcome back, {playerName}.
            </h1>
            <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
              Three official classified investigations are registered in the bureau archives. Review incident dossiers, discover hidden forensic contradictions, and submit decisive theories.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {activeCase && (
              <button
                onClick={() => openCase(activeCase.id)}
                className="px-5 py-3 rounded-lg bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#4DA8FF]/20"
              >
                <span>Continue Case: {activeCase.case_number}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setCurrentScreen('CASES')}
              className="px-4 py-3 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4 text-[#4DA8FF]" />
              <span>All Cases</span>
            </button>
          </div>
        </div>

        {/* Detective Career Progress Bar */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <div className="text-xs text-slate-400">Current Detective Rank</div>
            <div className="text-lg font-bold text-[#F3F6FC]">{playerRank}</div>
          </div>
          <div className="md:col-span-2">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
              <span>Experience: <strong className="text-[#4DA8FF]">{playerXp} XP</strong></span>
              <span>Next Threshold: {rankInfo.nextXp} XP</span>
            </div>
            <div className="h-2 w-full bg-[#151C2B] rounded-full overflow-hidden border border-slate-700/50">
              <div
                className="h-full bg-gradient-to-r from-[#4DA8FF] to-[#43D6A0] transition-all duration-500 rounded-full"
                style={{ width: `${rankInfo.pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Detective Statistics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#101522] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Cases Solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl lg:text-3xl font-extrabold text-[#F3F6FC] font-mono">
            {playerStats ? playerStats.completed_cases_count : 0} <span className="text-sm font-normal text-slate-500">/ 3</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">Official Investigations</div>
        </div>

        <div className="p-5 rounded-xl bg-[#101522] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Active Cases</span>
            <Briefcase className="w-4 h-4 text-[#4DA8FF]" />
          </div>
          <div className="text-2xl lg:text-3xl font-extrabold text-[#F3F6FC] font-mono">
            {cases.filter(c => !c.is_completed).length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Ready for investigation</div>
        </div>

        <div className="p-5 rounded-xl bg-[#101522] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Evidence Examined</span>
            <Search className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl lg:text-3xl font-extrabold text-[#F3F6FC] font-mono">
            {playerStats ? playerStats.evidence_examined_count : 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Verified forensic exhibits</div>
        </div>

        <div className="p-5 rounded-xl bg-[#101522] border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Achievements</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl lg:text-3xl font-extrabold text-[#F3F6FC] font-mono">
            {playerStats ? playerStats.achievements.filter(a => a.unlocked_at).length : 0} <span className="text-sm font-normal text-slate-500">/ 7</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">Commendations earned</div>
        </div>
      </div>

      {/* Active Investigation Spotlight */}
      {activeCase && (
        <div className="rounded-xl border border-[#4DA8FF]/30 bg-gradient-to-r from-[#101522] via-[#151C2B] to-[#101522] p-6 lg:p-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 min-w-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden shrink-0 border border-slate-700/80 bg-slate-900">
                <img
                  src={activeCase.banner_image}
                  alt={activeCase.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="min-w-0 w-full">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mb-1">
                  <span className="font-mono text-[#4DA8FF]">{activeCase.case_number}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-400">{activeCase.difficulty} DIFFICULTY</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCase.location}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {activeCase.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 line-clamp-2 max-w-2xl leading-relaxed">
                  {activeCase.summary}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-400 font-mono">
                  <span>Current Stage: <strong className="text-white">Stage {activeCase.current_stage}/7</strong></span>
                  <span>Progress: <strong className="text-[#43D6A0]">{activeCase.progress_percentage}%</strong></span>
                  <span>Reward: <strong className="text-[#4DA8FF]">+{activeCase.target_xp} XP</strong></span>
                </div>
              </div>
            </div>

            <button
              onClick={() => openCase(activeCase.id)}
              className="w-full lg:w-auto px-6 py-3.5 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 shrink-0 shadow-lg"
            >
              <span>{activeCase.is_completed ? 'Re-examine Case' : 'Resume Investigation'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Official Cases Archive Carousel / Grid */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#F3F6FC] tracking-tight">
              Classified Case Dossiers
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Three progressive difficulty tiers. Each case features authentic evidence, suspect interrogations, and deductive theory evaluation.
            </p>
          </div>
          <button
            onClick={() => setCurrentScreen('CASES')}
            className="text-xs text-[#4DA8FF] hover:underline flex items-center gap-1 font-medium"
          >
            <span>View Case Map</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cases.map(c => {
            return (
              <div
                key={c.id}
                className="group rounded-xl border border-slate-800 bg-[#101522] overflow-hidden hover:border-[#4DA8FF]/40 transition-all duration-300 flex flex-col"
              >
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  <img
                    src={c.banner_image}
                    alt={c.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101522] via-[#101522]/40 to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-black/60 text-white backdrop-blur-sm border border-slate-700/80">
                      {c.case_number}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold backdrop-blur-sm ${
                      c.difficulty === 'EASY'
                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/60'
                        : c.difficulty === 'MEDIUM'
                        ? 'bg-amber-950/70 text-amber-300 border border-amber-800/60'
                        : 'bg-red-950/70 text-red-300 border border-red-800/60'
                    }`}>
                      {c.difficulty}
                    </span>
                  </div>

                  {c.is_completed && (
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>SOLVED</span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-mono text-[#4DA8FF] tracking-wider uppercase mb-1">
                      {c.level_name}
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#4DA8FF] transition-colors leading-snug">
                      {c.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                      {c.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <div className="text-xs text-slate-400 font-mono">
                      <span>{c.evidence_count} Exhibits</span>
                      <span className="mx-1.5">·</span>
                      <span className="text-[#4DA8FF]">+{c.target_xp} XP</span>
                    </div>

                    <button
                      onClick={() => openCase(c.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#151C2B] hover:bg-[#4DA8FF] text-slate-200 hover:text-black text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <span>{c.is_completed ? 'Review' : 'Investigate'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two-Column Bottom Strip: Recent Investigation Timeline & Career Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity Timeline */}
        <div className="rounded-xl border border-slate-800 bg-[#101522] p-6">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#4DA8FF]" />
              <h3 className="text-sm font-bold text-white">Investigation Timeline</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Real-time log</span>
          </div>

          {recentActions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No actions recorded yet. Begin investigating to log case events.
            </div>
          ) : (
            <div className="space-y-3.5">
              {recentActions.map(act => (
                <div key={act.id} className="flex items-start gap-3 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#4DA8FF] mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-slate-200 font-medium">
                      {act.action_type === 'evidence_viewed' && 'Examined forensic exhibit'}
                      {act.action_type === 'evidence_collected' && 'Archived evidence to investigation binder'}
                      {act.action_type === 'pair_analyzed' && 'Analyzed evidence connection pair'}
                      {act.action_type === 'recommendation_followed' && 'Followed AI detective lead recommendation'}
                      {act.action_type === 'stage_transition' && 'Advanced investigation stage'}
                      {!['evidence_viewed', 'evidence_collected', 'pair_analyzed', 'recommendation_followed', 'stage_transition'].includes(act.action_type) && act.action_type}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      {act.case_id.toUpperCase()} · {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detective Career Badges */}
        <div className="rounded-xl border border-slate-800 bg-[#101522] p-6">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Earned Commendations</h3>
            </div>
            <button
              onClick={() => setCurrentScreen('ACHIEVEMENTS')}
              className="text-xs text-[#4DA8FF] hover:underline"
            >
              View all 7
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(playerStats ? playerStats.achievements : []).slice(0, 4).map(ach => {
              const isUnlocked = !!ach.unlocked_at;
              return (
                <div
                  key={ach.id}
                  className={`p-3 rounded-lg border text-xs transition-all ${
                    isUnlocked
                      ? 'border-amber-500/30 bg-amber-950/20 text-slate-200'
                      : 'border-slate-800 bg-[#0B0F19] text-slate-400 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <Award className={`w-3.5 h-3.5 ${isUnlocked ? 'text-amber-400' : 'text-slate-500'}`} />
                    <span className="truncate">{ach.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {ach.description}
                  </p>
                  <div className="mt-2 text-[10px] font-mono">
                    {isUnlocked ? (
                      <span className="text-emerald-400">UNLOCKED</span>
                    ) : (
                      <span className="text-slate-400">CLASSIFIED</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
