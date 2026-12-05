import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { EvidenceItem, PairAnalysisResult } from '../types/game';
import { apiAnalyzePair, apiRecordAction } from '../services/api';
import { sound } from '../services/audio';
import {
  Share2,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  Layers,
  FileText
} from 'lucide-react';

interface EvidenceBoardProps {
  caseId: string;
  playerId: string;
  collectedEvidence: EvidenceItem[];
  allEvidence: EvidenceItem[];
  onOpenEvidenceDetail: (evidence: EvidenceItem) => void;
  onRefresh: () => void;
  onAddToast: (msg: string, type?: 'info' | 'success' | 'danger' | 'xp') => void;
}

export const EvidenceBoard: React.FC<EvidenceBoardProps> = ({
  caseId,
  playerId,
  collectedEvidence,
  allEvidence,
  onOpenEvidenceDetail,
  onRefresh,
  onAddToast
}) => {
  const { celebratePoints } = useGame();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<PairAnalysisResult | null>(null);
  const [analyzedHistory, setAnalyzedHistory] = useState<PairAnalysisResult[]>([]);

  useEffect(() => {
    setAnalysisResult(null);
    setAnalyzedHistory([]);
    setSelectedIds([]);
  }, [caseId]);

  const toggleSelect = (id: string) => {
    sound.playInspect();
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
      return;
    }
    if (selectedIds.length >= 2) {
      setSelectedIds([selectedIds[1], id]);
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleAnalyze = async () => {
    if (selectedIds.length !== 2) {
      onAddToast('Please select exactly two evidence items to analyze correlation.', 'info');
      return;
    }

    try {
      setAnalyzing(true);
      const res = await apiAnalyzePair(caseId, selectedIds[0], selectedIds[1], playerId);
      setAnalysisResult(res.result);
      setAnalyzedHistory(prev => [res.result, ...prev.filter(p => !(
        (p.evidence_1 === res.result.evidence_1 && p.evidence_2 === res.result.evidence_2) ||
        (p.evidence_1 === res.result.evidence_2 && p.evidence_2 === res.result.evidence_1)
      ))]);

      if (res.result.connection_type === 'contradiction') {
        sound.playContradiction();
        celebratePoints(
          75,
          'CRITICAL CONTRADICTION EXPOSED!',
          'Major Factual Conflict Discovered on the Board',
          res.result.explanation,
          'badge'
        );
      } else if (res.result.connection_type === 'supportive') {
        sound.playConnection();
        celebratePoints(
          20,
          'CORROBORATING LEAD VERIFIED!',
          'Evidence Alignment Confirmed',
          res.result.explanation,
          'xp'
        );
      } else {
        sound.playInspect();
        celebratePoints(
          10,
          'Forensic Analysis Recorded',
          'Cross-Examination Complete',
          res.result.explanation,
          'xp'
        );
      }

      // Record pair analyzed action
      await apiRecordAction(caseId, playerId, 'pair_analyzed', {
        evidence_1: selectedIds[0],
        evidence_2: selectedIds[1],
        result_type: res.result.connection_type
      });

      onRefresh();
    } catch (err: any) {
      onAddToast(err.message || 'Correlation analysis failed.', 'danger');
    } finally {
      setAnalyzing(false);
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setAnalysisResult(null);
  };

  const displayList = collectedEvidence.length > 0 ? collectedEvidence : allEvidence.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Evidence Board Header & Control Bar */}
      <div className="p-5 rounded-xl bg-[#101522] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4DA8FF] tracking-wider uppercase mb-1">
            <Share2 className="w-4 h-4" />
            <span>Interactive Evidence Connection Board</span>
          </div>
          <p className="text-xs text-slate-300">
            Select any two evidence exhibits to evaluate forensic corroboration or discover hidden contradictions.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={clearSelection}
            disabled={selectedIds.length === 0}
            className="px-3 py-2 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-700/80 transition-colors disabled:opacity-40"
          >
            Clear Selection
          </button>

          <button
            onClick={handleAnalyze}
            disabled={selectedIds.length !== 2 || analyzing}
            className="px-5 py-2.5 rounded-lg bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{analyzing ? 'Analyzing Forensic Graph...' : `Analyze Connection (${selectedIds.length}/2)`}</span>
          </button>
        </div>
      </div>

      {/* Analysis Result Banner (When two items are analyzed) */}
      {analysisResult && (
        <div
          className={`p-5 rounded-xl border transition-all duration-500 ${
            analysisResult.connection_type === 'contradiction'
              ? 'bg-red-950/30 border-red-500/50 shadow-xl shadow-red-950/20'
              : analysisResult.connection_type === 'supportive'
              ? 'bg-blue-950/30 border-[#4DA8FF]/50 shadow-xl shadow-blue-950/20'
              : 'bg-slate-900/50 border-slate-800'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-lg shrink-0 ${
              analysisResult.connection_type === 'contradiction'
                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                : analysisResult.connection_type === 'supportive'
                ? 'bg-[#4DA8FF]/20 text-[#4DA8FF] border border-[#4DA8FF]/40'
                : 'bg-slate-800 text-slate-400'
            }`}>
              {analysisResult.connection_type === 'contradiction' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : analysisResult.connection_type === 'supportive' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <HelpCircle className="w-5 h-5" />
              )}
            </div>

            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2.5 text-xs font-mono">
                <span className={`font-bold uppercase ${
                  analysisResult.connection_type === 'contradiction'
                    ? 'text-red-400'
                    : analysisResult.connection_type === 'supportive'
                    ? 'text-[#4DA8FF]'
                    : 'text-slate-400'
                }`}>
                  {analysisResult.key_discovery || `${analysisResult.connection_type.toUpperCase()} RELATIONSHIP`}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400">Confidence: {analysisResult.confidence}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-500">{analysisResult.analysis_engine === 'gemini' ? 'Gemini review' : 'Local rules'}</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
                {analysisResult.explanation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Evidence Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 text-xs text-slate-400">
          <span>Select up to 2 exhibits for cross-analysis:</span>
          <span>{selectedIds.length} of 2 selected</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayList.map(item => {
            const isSelected = selectedIds.includes(item.id);
            const selectionOrder = selectedIds.indexOf(item.id) + 1;

            return (
              <div
                key={item.id}
                className={`relative p-5 rounded-xl border transition-all duration-200 flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#4DA8FF] bg-[#152238] shadow-lg shadow-[#4DA8FF]/15 scale-[1.01]'
                    : 'border-slate-800 bg-[#101522] hover:border-slate-700 hover:bg-[#131929]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[11px]">
                    <span className="text-[#4DA8FF] font-semibold">{item.id.toUpperCase()}</span>
                    <span className="text-slate-400 uppercase">{item.type}</span>
                  </div>

                  <h4 className="text-sm font-bold text-white leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-300 mt-2 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate max-w-[140px]">{item.source}</span>
                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    aria-pressed={isSelected}
                    aria-label={`${isSelected ? 'Remove' : 'Select'} ${item.title} ${isSelected ? 'from' : 'for'} cross-analysis`}
                    className="text-[#4DA8FF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] rounded"
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEvidenceDetail(item)}
                    className="text-[#4DA8FF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] rounded"
                  >
                    Inspect details
                  </button>
                </div>

                {isSelected && (
                  <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[#4DA8FF] text-black font-mono font-bold text-xs flex items-center justify-center shadow-md">
                    {selectionOrder}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* History of Discovered Connections on Board */}
      {analyzedHistory.length > 0 && (
        <div className="p-5 rounded-xl bg-[#101522] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Discovered Relationship History ({analyzedHistory.length})
            </h4>
            <span className="text-[11px] text-slate-400 font-mono">Logged to investigation binder</span>
          </div>

          <div className="space-y-2">
            {analyzedHistory.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border text-xs flex items-start gap-3 ${
                  item.connection_type === 'contradiction'
                    ? 'border-red-900/60 bg-red-950/20 text-red-200'
                    : item.connection_type === 'supportive'
                    ? 'border-blue-900/60 bg-blue-950/20 text-blue-200'
                    : 'border-slate-800 bg-[#0B0F17] text-slate-300'
                }`}
              >
                <span className="font-mono font-bold shrink-0">
                  {item.evidence_1.toUpperCase()} ↔ {item.evidence_2.toUpperCase()}
                </span>
                <span className="text-slate-300 flex-1">{item.explanation}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

