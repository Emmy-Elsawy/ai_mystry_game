import React, { useEffect, useState } from 'react';
import { OfficialReveal } from '../types/game';
import { apiFetchOfficialReveal, apiReplayCase } from '../services/api';
import { sound } from '../services/audio';
import {
  Shield,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  FileCheck,
  TrendingUp,
  User,
  Compass
} from 'lucide-react';

interface FinalRevealProps {
  caseId: string;
  playerId: string;
  onReturnHq: () => void;
  onNextCase: (nextCaseId: string) => void;
  onReplay: () => void;
  onAddToast: (msg: string, type?: 'info' | 'success' | 'danger' | 'xp') => void;
}

export const FinalReveal: React.FC<FinalRevealProps> = ({
  caseId,
  playerId,
  onReturnHq,
  onNextCase,
  onReplay,
  onAddToast
}) => {
  const [revealData, setRevealData] = useState<OfficialReveal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    apiFetchOfficialReveal(caseId, playerId)
      .then(data => {
        if (!isMounted) return;
        setRevealData(data);
        if (data.solved) {
          sound.playSuccess();
        } else {
          sound.playContradiction();
        }
      })
      .catch(err => {
        if (!isMounted) return;
        setError(err.message || 'Unable to retrieve reveal data');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [caseId, playerId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 px-6 text-center space-y-4">
        <div className="w-12 h-12 border-2 border-[#4DA8FF] border-t-transparent rounded-full animate-spin mx-auto" />
        <h2 className="text-xl font-bold text-white">Decrypting Bureau Case File...</h2>
        <p className="text-xs text-slate-400 font-mono">Verifying authorization token and evaluating deductive ground truth...</p>
      </div>
    );
  }

  if (error || !revealData) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-6 text-center space-y-4 bg-[#101522] border border-red-500/30 rounded-xl">
        <AlertTriangle className="w-10 h-10 text-red-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Classified Reveal Gated</h2>
        <p className="text-xs sm:text-sm text-slate-300">{error}</p>
        <button
          onClick={onReturnHq}
          className="mt-4 px-4 py-2 bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold"
        >
          Return to Headquarters
        </button>
      </div>
    );
  }

  const { solved, score, official_outcome, player_theory, player_rewards, investigation_summary } = revealData;
  const evaluation = player_theory.ai_evaluation;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8 animate-fade-in">
      {/* Cinematic Verdict Banner */}
      <div className={`relative overflow-hidden rounded-2xl border p-8 lg:p-10 ${
        solved
          ? 'border-emerald-500/40 bg-gradient-to-r from-[#0C1F17] via-[#102A20] to-[#0C1F17]'
          : 'border-red-500/40 bg-gradient-to-r from-[#200E11] via-[#2A1217] to-[#200E11]'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase">
              {solved ? (
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  CASE OFFICIALLY CLOSED // JUSTICE SERVED
                </span>
              ) : (
                <span className="text-red-400 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" />
                  INVESTIGATION INCONCLUSIVE // CULPRIT ESCAPED IDENTIFICATION
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {solved ? 'Perpetrator Identified & Apprehended' : 'Deduction Refuted by Forensic Proof'}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {solved
                ? 'Your submitted theory aligned with decisive forensic evidence and identified the true culprit. The district attorney has accepted the indictment.'
                : 'The evidence presented in your theory failed to overcome the alibi or misidentified the core culprit. Review the official ground truth findings below.'}
            </p>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center p-4 rounded-xl bg-black/40 border border-white/10 shrink-0 font-mono">
            <span className="text-xs text-slate-400">DEDUCTIVE SCORE</span>
            <span className={`text-4xl font-black ${solved ? 'text-emerald-400' : 'text-red-400'}`}>
              {score}<span className="text-lg font-normal text-slate-500">/100</span>
            </span>
            <span className="text-xs text-[#4DA8FF] font-semibold mt-1">+{player_rewards.xp_earned} XP EARNED</span>
          </div>
        </div>
      </div>

      {/* Culprit Dossier and Motive */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
              Identified Culprit
            </h3>
            <span className="text-[11px] font-mono text-red-400 font-semibold">ARREST WARRANT</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-300 font-bold text-lg font-mono shrink-0">
              {official_outcome.culprit_name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <h4 className="text-lg font-bold text-white">{official_outcome.culprit_name}</h4>
              <p className="text-xs text-slate-400">{official_outcome.culprit_role}</p>
            </div>
          </div>

          <div className="pt-2">
            <span className="text-xs text-slate-400 block font-mono">Criminal Motive:</span>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed bg-[#0B0F17] p-3 rounded-lg border border-slate-800">
              {official_outcome.motive}
            </p>
          </div>
        </div>

        {/* Official Debriefing */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
              Official Bureau Debriefing
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Case Incident Summary</span>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {official_outcome.official_debrief}
          </p>

          <div className="pt-2">
            <h4 className="text-xs font-bold text-slate-200 mb-2">Decisive Key Findings:</h4>
            <div className="space-y-1.5 text-xs text-slate-300">
              {official_outcome.key_findings.map((f, i) => (
                <div key={i} className="flex items-start gap-2 bg-[#0B0F17] p-2 rounded border border-slate-800/80">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Decisive Evidence Breakdown */}
      <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
        <h3 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
          Decisive Forensic Exhibits
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {official_outcome.decisive_evidence.map(item => (
            <div key={item.id} className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs space-y-1.5">
              <div className="font-mono text-[#4DA8FF] font-bold">{item.id.toUpperCase()}</div>
              <h5 className="font-bold text-white text-sm">{item.title}</h5>
              <p className="text-slate-400 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

            {/* Investigation Style */}
      {investigation_summary && (
        <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
          <h3 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
            Investigation Style
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['Evidence explored', `${investigation_summary.evidence_explored} / ${investigation_summary.evidence_total}`],
              ['Evidence not explored', `${investigation_summary.evidence_ignored}`],
              ['Active investigation time', `${Math.floor(investigation_summary.active_time_seconds / 60)}m ${investigation_summary.active_time_seconds % 60}s`],
              ['Key clues found', `${investigation_summary.key_clues_found} / ${investigation_summary.key_clues_total}`],
              ['Suspects investigated', `${investigation_summary.suspects_investigated} / ${investigation_summary.suspects_total}`],
              ['Contradictions found', `${investigation_summary.contradictions_found} / ${investigation_summary.contradictions_total}`],
              ['Connections analyzed', `${investigation_summary.pairs_analyzed}`],
              ['Recommendations followed', `${investigation_summary.recommendations_followed}`],
              ['Recommendation follow-through', `${investigation_summary.recommendation_follow_rate}%`],
              ['Hints requested', `${investigation_summary.hints_requested}`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between p-3 rounded-lg bg-[#0B0F17] border border-slate-800">
                <span className="text-xs text-slate-300">{label}</span>
                <span className="font-mono text-sm font-bold text-[#4DA8FF]">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Comparison: Player's Submitted Theory vs Ground Truth */}
      <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
            Your Submitted Deductive Theory
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Logged {new Date(player_theory.submitted_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <span className="text-slate-400 font-mono">Reasoning Argument:</span>
            <blockquote className="mt-1.5 p-3 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-200 italic leading-relaxed">
              "{player_theory.reasoning}"
            </blockquote>
          </div>
        </div>
      </div>

      {evaluation && (
        <section className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-4" aria-labelledby="theory-review-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <h3 id="theory-review-heading" className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">Theory Review</h3>
            <span className="text-[11px] font-mono text-slate-400">{evaluation.engine === 'gemini' ? 'Gemini grounded review' : 'Deterministic local review'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800">
              <span className="block text-xs text-slate-400">Reasoning consistency</span>
              <strong className="font-mono text-lg text-[#4DA8FF]">{evaluation.consistency_percent}%</strong>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800 sm:col-span-2">
              <span className="block text-xs text-slate-400">Official suspect check</span>
              <strong className="text-sm text-white">{evaluation.correct_suspect ? 'Matches the official case file' : 'Does not match the official case file'}</strong>
            </div>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{evaluation.feedback}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800">
              <span className="text-slate-400">Decisive exhibits supported: </span>
              <span className="font-mono text-emerald-300">{evaluation.supporting_evidence_ids.join(', ') || 'None identified'}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800">
              <span className="text-slate-400">Decisive exhibits not included: </span>
              <span className="font-mono text-amber-300">{evaluation.missed_evidence_ids.join(', ') || 'None'}</span>
            </div>
          </div>
          {evaluation.weak_assumptions.length > 0 && (
            <div className="text-xs text-slate-300">
              <h4 className="font-semibold text-slate-200 mb-1">Assumptions to revisit</h4>
              <ul className="list-disc pl-5 space-y-1">{evaluation.weak_assumptions.map((item, index) => <li key={index}>{item}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      {/* Next Actions Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onReturnHq}
            className="px-4 py-2.5 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5 text-[#4DA8FF]" />
            <span>Return to Headquarters</span>
          </button>

          <button
            onClick={onReplay}
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay Investigation</span>
          </button>
        </div>

        <div>
          {player_rewards.next_case_unlocked ? (
            <button
              onClick={() => onNextCase(player_rewards.next_case_unlocked!)}
              className="px-6 py-2.5 rounded-lg bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg"
            >
              <span>Advance to Next Investigation ({player_rewards.next_case_unlocked.toUpperCase()})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onReturnHq}
              className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg"
            >
              <Award className="w-4 h-4" />
              <span>All Investigations Completed</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
