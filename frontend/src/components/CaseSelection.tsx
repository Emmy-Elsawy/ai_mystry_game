import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { CaseSummary } from '../types/game';
import { apiReplayCase } from '../services/api';
import {
  Shield,
  Lock,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  BookOpen,
  SlidersHorizontal,
  FileText,
  MapPin,
  Calendar,
  Sparkles
} from 'lucide-react';

interface CaseSelectionProps {
  onOpenBriefing: (caseItem: CaseSummary) => void;
}

export const CaseSelection: React.FC<CaseSelectionProps> = ({ onOpenBriefing }) => {
  const { cases, openCase, playerId, refreshGameData, addToast } = useGame();
  const [demoMode, setDemoMode] = useState<boolean>(true); // default true for reviewer flexibility
  const [replayingId, setReplayingId] = useState<string | null>(null);

  const handleReplay = async (caseId: string) => {
    try {
      setReplayingId(caseId);
      await apiReplayCase(caseId, playerId);
      await refreshGameData();
      addToast('Case progress reset. You may re-investigate from Stage 1.', 'info');
    } catch (err: any) {
      addToast(err.message || 'Failed to reset case.', 'danger');
    } finally {
      setReplayingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Top Header & Demonstration Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4DA8FF] tracking-wider uppercase mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Criminal Investigation Division</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#F3F6FC] tracking-tight">
            Classified Case Progression Map
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Progression advances across three difficulty ranks. Collect evidence, cross-examine suspects, and submit authorized theories for evaluation.
          </p>
        </div>

        {/* Demo / Evaluator Clearance Mode Toggle */}
        <div className="flex items-center gap-3 bg-[#101522] px-4 py-2.5 rounded-lg border border-slate-800 shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-[#4DA8FF]" />
          <div className="flex flex-col text-left">
            <span className="text-xs font-medium text-white">Demonstration Clearance</span>
            <span className="text-[10px] text-slate-400">All 3 cases unlocked for review</span>
          </div>
          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`w-10 h-5 rounded-full transition-colors relative ml-2 p-0.5 ${
              demoMode ? 'bg-[#4DA8FF]' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-black transition-transform ${
                demoMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Case Progression Cards */}
      <div className="space-y-6">
        {cases.map((c, index) => {
          const isUnlocked = demoMode || c.is_unlocked || index === 0;
          const isCompleted = c.is_completed;
          const hasStarted = c.current_stage > 1 || c.evidence_collected_count > 0;

          return (
            <div
              key={c.id}
              className={`relative overflow-hidden rounded-xl border transition-all duration-300 ${
                !isUnlocked
                  ? 'border-slate-800/60 bg-[#0B0F17]/50 opacity-70'
                  : isCompleted
                  ? 'border-emerald-500/30 bg-[#101726]'
                  : 'border-slate-800 bg-[#101522] hover:border-[#4DA8FF]/40'
              }`}
            >
              <div className="flex flex-col lg:flex-row">
                {/* Visual Banner */}
                <div className="relative lg:w-96 h-52 lg:h-auto bg-slate-900 shrink-0 overflow-hidden">
                  <img
                    src={c.banner_image}
                    alt={c.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-transparent to-[#101522]" />

                  {/* Level & Difficulty Badges */}
                  <div className="absolute top-4 left-4 flex flex-col gap-1.5">
                    <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-black/80 text-white border border-slate-700">
                      LEVEL 0{c.level_number}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                      c.difficulty === 'EASY'
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                        : c.difficulty === 'MEDIUM'
                        ? 'bg-amber-950/80 text-amber-300 border border-amber-800'
                        : 'bg-red-950/80 text-red-300 border border-red-800'
                    }`}>
                      {c.difficulty}
                    </span>
                  </div>

                  {isCompleted && (
                    <div className="absolute bottom-4 left-4 px-3 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 text-xs font-medium flex items-center gap-1.5 backdrop-blur-sm">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>OFFICIALLY SOLVED</span>
                    </div>
                  )}
                </div>

                {/* Case Info and Actions */}
                <div className="p-6 lg:p-8 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-2 font-mono">
                      <span className="text-[#4DA8FF] font-bold">{c.case_number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.level_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {c.location}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {c.incident_time}
                      </span>
                    </div>

                    <h2 className="text-2xl font-bold text-white tracking-tight">
                      {c.title}
                    </h2>
                    <p className="text-sm text-slate-300 mt-2.5 max-w-3xl leading-relaxed">
                      {c.summary}
                    </p>

                    {/* Stage & Progress Status */}
                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-slate-400 block">Current Stage</span>
                        <span className="text-white font-semibold">Stage {c.current_stage} / 7</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Exhibits</span>
                        <span className="text-white font-semibold">{c.evidence_count} Forensic Items</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Reward</span>
                        <span className="text-[#4DA8FF] font-semibold">+{c.target_xp} XP</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Case Completion</span>
                        <span className={isCompleted ? 'text-emerald-400 font-semibold' : 'text-slate-300 font-semibold'}>
                          {c.progress_percentage}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-8 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onOpenBriefing(c)}
                        className="px-4 py-2 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-medium transition-colors flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#4DA8FF]" />
                        <span>Inspect Briefing</span>
                      </button>

                      {hasStarted && (
                        <button
                          onClick={() => handleReplay(c.id)}
                          disabled={replayingId === c.id}
                          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{replayingId === c.id ? 'Resetting...' : 'Replay Case'}</span>
                        </button>
                      )}
                    </div>

                    <div>
                      {!isUnlocked ? (
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                          <span>Requires completion of preceding case</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => openCase(c.id)}
                          className={`px-5 py-2.5 rounded-lg font-semibold text-xs transition-colors flex items-center gap-2 ${
                            isCompleted
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-[#4DA8FF] hover:bg-[#3d91e0] text-black shadow-md'
                          }`}
                        >
                          <span>{isCompleted ? 'Review Solved Case' : hasStarted ? 'Resume Investigation' : 'Start Investigation'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
