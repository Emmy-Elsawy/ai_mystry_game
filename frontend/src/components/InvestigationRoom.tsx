import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import {
  CaseDetail,
  EvidenceItem,
  Suspect,
  Recommendation,
  InvestigationState
} from '../types/game';
import {
  apiFetchCaseDetail,
  apiFetchRecommendations,
  apiFetchHint,
  apiRecordAction,
  apiSubmitTheory,
  apiReplayCase
} from '../services/api';
import { sound } from '../services/audio';
import { EvidenceBoard } from './EvidenceBoard';
import { FinalReveal } from './FinalReveal';
import {
  Shield,
  FileText,
  Search,
  Users,
  Share2,
  Sparkles,
  Award,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Eye,
  Bookmark,
  Send,
  Lock,
  Layers,
  Clock,
  RotateCcw,
  Compass,
  Check,
  X
} from 'lucide-react';

export const InvestigationRoom: React.FC = () => {
  const {
    activeCaseId,
    playerId,
    setCurrentScreen,
    refreshGameData,
    addToast,
    celebratePoints
  } = useGame();

  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [investigation, setInvestigation] = useState<InvestigationState | null>(null);
  const [currentStage, setCurrentStage] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'INCIDENT' | 'EVIDENCE' | 'SUSPECTS' | 'BOARD' | 'AI_ASSISTANT' | 'THEORY' | 'TIMELINE'>('INCIDENT');
  const [loading, setLoading] = useState(true);

  // Evidence state
  const [evidenceFilter, setEvidenceFilter] = useState<string>('ALL');
  const [inspectingEvidence, setInspectingEvidence] = useState<EvidenceItem | null>(null);
  const evidenceDialogRef = useRef<HTMLDivElement>(null);
  const evidenceDialogCloseRef = useRef<HTMLButtonElement>(null);

  // Suspect state
  const [selectedSuspect, setSelectedSuspect] = useState<Suspect | null>(null);

  // Recommendations state
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Hint state
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [hints, setHints] = useState<string[]>([]);
  const [loadingHint, setLoadingHint] = useState(false);

  // Theory builder state
  const [accusedSuspectId, setAccusedSuspectId] = useState<string>('');
  const [theoryEvidenceIds, setTheoryEvidenceIds] = useState<string[]>([]);
  const [theoryReasoning, setTheoryReasoning] = useState<string>('');
  const [submittingTheory, setSubmittingTheory] = useState<boolean>(false);
  const [theoryError, setTheoryError] = useState<string>('');

  const loadCase = async () => {
    try {
      if (!caseData) setLoading(true);
      const res = await apiFetchCaseDetail(activeCaseId, playerId);
      setCaseData(res.case);
      setInvestigation(res.investigation);
      setCurrentStage(res.current_stage || 1);
      if (res.case.suspects.length > 0 && !selectedSuspect) {
        setSelectedSuspect(res.case.suspects[0]);
      }
    } catch (err: any) {
      addToast(err.message || 'Error loading case files.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadRecommendations = async () => {
    try {
      setLoadingRecs(true);
      const res = await apiFetchRecommendations(activeCaseId, playerId);
      setRecommendations(res.recommendations);
      if (res.recommendations.length > 0) {
        await apiRecordAction(activeCaseId, playerId, 'recommendation_shown', {
          evidence_ids: res.recommendations.map(item => item.evidence_id)
        });
      }
    } catch {
      // safe fallback
    } finally {
      setLoadingRecs(false);
    }
  };

  useEffect(() => {
    loadCase();
  }, [activeCaseId, playerId]);

  useEffect(() => {
    if (!inspectingEvidence) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    evidenceDialogCloseRef.current?.focus();
    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setInspectingEvidence(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = evidenceDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDialogKeyDown);
      previousFocus?.focus();
    };
  }, [inspectingEvidence]);

  useEffect(() => {
    let lastInteraction = Date.now();
    const markInteraction = () => { lastInteraction = Date.now(); };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach(event => window.addEventListener(event, markInteraction, { passive: true }));
    const timer = window.setInterval(() => {
      const recentlyActive = Date.now() - lastInteraction <= 60_000;
      if (document.visibilityState === 'visible' && recentlyActive) {
        apiRecordAction(activeCaseId, playerId, 'investigation_time', { seconds: 15 }).catch(() => undefined);
      }
    }, 15_000);
    return () => {
      window.clearInterval(timer);
      events.forEach(event => window.removeEventListener(event, markInteraction));
    };
  }, [activeCaseId, playerId]);

  useEffect(() => {
    if (caseData) {
      loadRecommendations();
    }
  }, [activeCaseId, currentStage, investigation?.viewed_evidence.length, investigation?.collected_evidence.length]);
    // A new clue changes what the best hint is, so start again at level 1
  useEffect(() => {
    setHintLevel(0);
    setHints([]);
  }, [activeCaseId, investigation?.viewed_evidence.length, investigation?.collected_evidence.length]);

  const handleGetHint = async () => {
    const next = Math.min(hintLevel + 1, 3);
    try {
      setLoadingHint(true);
      const res = await apiFetchHint(activeCaseId, playerId, next);
      setHintLevel(next);
      setHints(prev => [...prev.slice(0, next - 1), res.hint]);
    } catch (err: any) {
      addToast(err.message || 'Could not get a hint.', 'danger');
    } finally {
      setLoadingHint(false);
    }
  };

  // Stage advance helper
  const handleStageSelect = async (stageNum: number) => {
    sound.playInspect();
    const oldStage = currentStage;
    setCurrentStage(stageNum);
    if (stageNum === 1) setActiveTab('INCIDENT');
    else if (stageNum === 2) setActiveTab('EVIDENCE');
    else if (stageNum === 3) setActiveTab('SUSPECTS');
    else if (stageNum === 4) setActiveTab('BOARD');
    else if (stageNum === 5) setActiveTab('AI_ASSISTANT');
    else if (stageNum === 6) setActiveTab('THEORY');
    else if (stageNum === 7) setActiveTab('THEORY');

    if (stageNum > oldStage) {
      celebratePoints(
        25,
        'STAGE OBJECTIVE ADVANCED!',
        `Promoted to Stage 0${stageNum}: ${
          stageNum === 2 ? 'Evidence Collection' :
          stageNum === 3 ? 'Suspect Cross-Examination' :
          stageNum === 4 ? 'Connect the Clues' :
          stageNum === 5 ? 'AI Analysis' :
          stageNum === 6 ? 'Theory Submission' : 'Final Reveal'
        }`,
        'Investigation progression logged to service record.',
        'xp'
      );
    }

    await apiRecordAction(activeCaseId, playerId, 'stage_transition', { new_stage: stageNum });
    refreshGameData();
  };

  // Inspect and collect evidence
  const handleInspect = async (item: EvidenceItem) => {
    setInspectingEvidence(item);
    sound.playInspect();

    // Record viewed
    if (!investigation?.viewed_evidence.includes(item.id)) {
      celebratePoints(
        10,
        'FORENSIC EXHIBIT INSPECTED!',
        'New Discovery Added to Field Journal',
        item.title,
        'xp'
      );
      await apiRecordAction(activeCaseId, playerId, 'evidence_viewed', { evidence_id: item.id });
      setInvestigation(prev => prev ? { ...prev, viewed_evidence: [...prev.viewed_evidence, item.id] } : null);
      refreshGameData();
    }
  };

  const handleCollect = async (item: EvidenceItem) => {
    if (investigation?.collected_evidence.includes(item.id)) {
      addToast('Exhibit is already logged in your investigation binder.', 'info');
      return;
    }

    sound.playCollect();
    celebratePoints(
      15,
      'EXHIBIT SECURED TO BINDER!',
      'Key Evidence Cataloged for Cross-Examination',
      item.title,
      'xp'
    );
    await apiRecordAction(activeCaseId, playerId, 'evidence_collected', { evidence_id: item.id });
    setInvestigation(prev => prev ? { ...prev, collected_evidence: [...prev.collected_evidence, item.id] } : null);
    refreshGameData();
  };

  const handleFollowRecommendation = async (rec: Recommendation) => {
    const item = caseData?.evidence.find(e => e.id === rec.evidence_id);
    if (item) {
      handleInspect(item);
      setActiveTab('EVIDENCE');
      sound.playInspect();
      celebratePoints(
        15,
        'DETECTIVE LEAD FOLLOWED!',
        'AI Assistant Recommendation Investigated',
        rec.title,
        'xp'
      );
      await apiRecordAction(activeCaseId, playerId, 'recommendation_followed', { evidence_id: rec.evidence_id });
      refreshGameData();
    }
  };

  const toggleTheoryEvidence = (id: string) => {
    sound.playInspect();
    if (theoryEvidenceIds.includes(id)) {
      setTheoryEvidenceIds(theoryEvidenceIds.filter(i => i !== id));
    } else {
      if (theoryEvidenceIds.length >= 4) {
        addToast('Maximum 4 decisive supporting exhibits can be attached to formal theory.', 'info');
        return;
      }
      setTheoryEvidenceIds([...theoryEvidenceIds, id]);
    }
  };

  const handleSubmitTheory = async (e: React.FormEvent) => {
    e.preventDefault();
    setTheoryError('');

    if (!accusedSuspectId) {
      setTheoryError('You must select a primary accused suspect.');
      return;
    }
    if (theoryEvidenceIds.length === 0) {
      setTheoryError('Attach at least 1 verified exhibit to substantiate your accusation.');
      return;
    }
    if (theoryReasoning.trim().length < 25) {
      setTheoryError('Please detail your deductive chain of reasoning (minimum 25 characters).');
      return;
    }

    try {
      setSubmittingTheory(true);
      const res = await apiSubmitTheory(
        activeCaseId,
        playerId,
        accusedSuspectId,
        theoryEvidenceIds,
        theoryReasoning
      );

      if (res.solved) {
        celebratePoints(
          res.xp_awarded,
          'CASE OFFICIALLY SOLVED!',
          'Perpetrator Apprehended by Ground Truth Proof',
          `Deductive Score: ${res.score}/100 · Decisive Evidence Corroborated!`,
          'case_solved'
        );
      } else {
        celebratePoints(
          res.xp_awarded,
          'THEORY EVALUATION COMPLETE',
          'Investigative Analysis Registered on File',
          `Deductive Score: ${res.score}/100 · Review Ground Truth Debrief below.`,
          'xp'
        );
      }

      await loadCase();
      await refreshGameData();
      setCurrentStage(7);
      // Auto switch to Stage 7
    } catch (err: any) {
      setTheoryError(err.message || 'Theory submission failed.');
    } finally {
      setSubmittingTheory(false);
    }
  };

  if (loading || !caseData) {
    return (
      <div className="max-w-7xl mx-auto py-24 px-6 text-center space-y-4">
        <div className="w-12 h-12 border-2 border-[#4DA8FF] border-t-transparent rounded-full animate-spin mx-auto" />
        <h2 className="text-xl font-bold text-white">Opening Investigation Workspace...</h2>
        <p className="text-xs text-slate-400 font-mono">Securing confidential evidence manifests and forensic logs...</p>
      </div>
    );
  }

  // If Stage 7 and theory already submitted, render cinematic final reveal
  const isTheorySubmitted = !!investigation?.theory_submitted;
  if (currentStage === 7 && isTheorySubmitted) {
    return (
      <FinalReveal
        caseId={activeCaseId}
        playerId={playerId}
        onReturnHq={() => setCurrentScreen('HQ')}
        onNextCase={(nextId) => {
          loadCase();
          addToast(`Commencing ${nextId.toUpperCase()}`, 'info');
        }}
        onReplay={async () => {
          await apiReplayCase(activeCaseId, playerId);
          await loadCase();
          setCurrentStage(1);
          setActiveTab('INCIDENT');
          addToast('Case progress reset for fresh replay.', 'info');
        }}
        onAddToast={addToast}
      />
    );
  }

  const collectedList = caseData.evidence.filter(e => investigation?.collected_evidence.includes(e.id));
  const filteredEvidence = caseData.evidence.filter(e => {
    if (evidenceFilter === 'ALL') return true;
    return e.type.toLowerCase() === evidenceFilter.toLowerCase();
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Bar: Case Header & Stage Navigation */}
      <div className="p-5 rounded-xl bg-[#101522] border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[#151C2B] text-[#4DA8FF] border border-slate-700">
              {caseData.case_number}
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {caseData.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                <span className="text-amber-400 font-semibold">{caseData.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{caseData.location}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-mono font-medium">Session Active</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentScreen('CASES')}
              className="px-3 py-1.5 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-700/80 transition-colors flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[#4DA8FF]" />
              <span>Case Map</span>
            </button>
            <button
              onClick={() => setCurrentScreen('HQ')}
              className="px-3 py-1.5 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-700/80 transition-colors"
            >
              Exit to HQ
            </button>
          </div>
        </div>

        {/* Stage Progress Stepper Bar (Stages 1 to 7) */}
        <div className="pt-2 border-t border-slate-800/80 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-[700px]">
            {[
              { num: 1, label: 'The Incident' },
              { num: 2, label: 'Evidence Collection' },
              { num: 3, label: 'Suspect Dossiers' },
              { num: 4, label: 'Evidence Board' },
              { num: 5, label: 'AI Analysis' },
              { num: 6, label: 'Theory Builder' },
              { num: 7, label: 'Final Reveal' }
            ].map(stage => {
              const isActive = currentStage === stage.num;
              const isPast = currentStage > stage.num;

              return (
                <button
                  key={stage.num}
                  onClick={() => handleStageSelect(stage.num)}
                  className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-[#4DA8FF] text-black font-bold shadow-md'
                      : isPast
                      ? 'bg-[#151C2B] text-[#43D6A0] hover:bg-slate-800'
                      : 'bg-[#0B0F17] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0 ${
                    isActive
                      ? 'bg-black text-[#4DA8FF]'
                      : isPast
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {isPast ? <Check className="w-3 h-3" /> : stage.num}
                  </span>
                  <span className="truncate">{stage.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Investigation Workspace: Left Navigation Tabs + Center Content + Right Assistant Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sub-Navigation (3 Cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="p-3 bg-[#101522] border border-slate-800 rounded-xl space-y-1">
            {[
              { id: 'INCIDENT', label: 'Incident Report', icon: FileText, stageTarget: 1 },
              { id: 'EVIDENCE', label: `Evidence Archive (${collectedList.length}/${caseData.evidence.length})`, icon: FolderOpen, stageTarget: 2 },
              { id: 'SUSPECTS', label: `Suspect Dossiers (${caseData.suspects.length})`, icon: Users, stageTarget: 3 },
              { id: 'BOARD', label: 'Connection Board', icon: Share2, stageTarget: 4 },
              { id: 'AI_ASSISTANT', label: 'AI Detective Assistant', icon: Sparkles, stageTarget: 5 },
              { id: 'THEORY', label: 'Submit Theory', icon: Send, stageTarget: 6 }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    sound.playInspect();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                    isSelected
                      ? 'bg-[#151C2B] text-[#4DA8FF] border border-[#4DA8FF]/30'
                      : 'text-slate-300 hover:bg-[#151C2B]/50 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#4DA8FF]' : 'text-slate-400'}`} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Case Fact Sheet */}
          <div className="p-4 rounded-xl bg-[#101522] border border-slate-800 space-y-3 text-xs">
            <h4 className="font-bold text-[#4DA8FF] uppercase tracking-wider text-[11px]">
              Case Quick Facts
            </h4>
            <div className="space-y-1.5 text-slate-300 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Target XP:</span>
                <span className="text-white">+{caseData.target_xp}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Exhibits Logged:</span>
                <span className="text-emerald-400">{collectedList.length} of {caseData.evidence.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Suspects Listed:</span>
                <span className="text-white">{caseData.suspects.length} Persons</span>
              </div>
            </div>
          </div>
        </div>

        {/* Center Workspace (6 Cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* TAB 1: INCIDENT REPORT */}
          {activeTab === 'INCIDENT' && (
            <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#4DA8FF]" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Stage 1: The Initial Incident Report
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400">{caseData.incident_time}</span>
              </div>

              <div className="rounded-lg overflow-hidden border border-slate-800 h-44 bg-slate-900">
                <img
                  src={caseData.banner_image}
                  alt={caseData.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
                  First Responders Incident Narrative
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-[#0B0F17] p-4 rounded-lg border border-slate-800">
                  {caseData.incident_report}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-400">Read the narrative carefully, then proceed to review forensic clues.</span>
                <button
                  onClick={() => handleStageSelect(2)}
                  className="px-4 py-2 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <span>Advance to Evidence</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: EVIDENCE ARCHIVE */}
          {activeTab === 'EVIDENCE' && (
            <div className="space-y-4">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['ALL', 'FINANCIAL', 'FORENSIC', 'DOCUMENT', 'DIGITAL', 'PHYSICAL', 'STATEMENT'].map(f => (
                  <button
                    key={f}
                    onClick={() => setEvidenceFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      evidenceFilter === f
                        ? 'bg-[#4DA8FF] text-black font-bold'
                        : 'bg-[#101522] text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Evidence Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredEvidence.map(item => {
                  const isCollected = investigation?.collected_evidence.includes(item.id);
                  const isViewed = investigation?.viewed_evidence.includes(item.id);

                  return (
                    <div
                      key={item.id}
                      className={`p-5 rounded-xl border transition-all duration-200 flex flex-col justify-between ${
                        isCollected
                          ? 'border-[#43D6A0]/40 bg-[#0F241C]'
                          : isViewed
                          ? 'border-slate-700 bg-[#151C2B]'
                          : 'border-slate-800 bg-[#101522] hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between font-mono text-[11px] mb-2">
                          <span className="text-[#4DA8FF] font-bold">{item.id.toUpperCase()}</span>
                          <span className="text-slate-400 uppercase">{item.type}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInspect(item)}
                          aria-label={`Inspect ${item.id.toUpperCase()} ${item.title}`}
                          className="text-left text-sm font-bold text-white leading-snug hover:text-[#4DA8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] rounded"
                        >
                          {item.title}
                        </button>
                        <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <span className="text-slate-400 text-[11px] truncate max-w-[120px]">{item.source}</span>
                        <div className="flex items-center gap-2">
                          {isCollected ? (
                            <span className="text-emerald-400 text-[11px] font-mono flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              LOGGED
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                handleCollect(item);
                              }}
                              aria-label={`Add ${item.id.toUpperCase()} ${item.title} to binder`}
                              className="px-2.5 py-1 rounded bg-[#151C2B] hover:bg-[#4DA8FF] text-slate-300 hover:text-black font-semibold text-[11px] border border-slate-700 transition-colors"
                            >
                              + Binder
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SUSPECT DOSSIERS */}
          {activeTab === 'SUSPECTS' && selectedSuspect && (
            <div className="space-y-6">
              {/* Suspect Selector Pill Row */}
              <div className="grid grid-cols-3 gap-3">
                {caseData.suspects.map(suspect => {
                  const isSelected = selectedSuspect.id === suspect.id;
                  return (
                    <button
                      key={suspect.id}
                      onClick={() => {
                        setSelectedSuspect(suspect);
                        sound.playInspect();
                      }}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-[#4DA8FF] bg-[#152238] shadow-md'
                          : 'border-slate-800 bg-[#101522] hover:bg-[#131929]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-mono font-bold text-xs text-[#4DA8FF] mb-2">
                        {suspect.avatar_code}
                      </div>
                      <div className="text-xs font-bold text-white truncate">{suspect.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{suspect.role}</div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Suspect Comprehensive File */}
              <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-6">
                <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-[#151C2B] border border-slate-700 flex items-center justify-center font-mono text-xl font-bold text-[#4DA8FF]">
                      {selectedSuspect.avatar_code}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{selectedSuspect.name}</h3>
                      <p className="text-xs text-[#4DA8FF]">{selectedSuspect.role}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#0B0F17] border border-slate-800 text-[11px] font-mono text-slate-400">
                    PERSON OF INTEREST
                  </span>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div>
                    <h4 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider mb-1.5">
                      Background Profile
                    </h4>
                    <p className="text-slate-300 bg-[#0B0F17] p-3 rounded-lg border border-slate-800 leading-relaxed">
                      {selectedSuspect.background}
                    </p>
                  </div>

                  {selectedSuspect.statement && (
                  <div>
                    <h4 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider mb-1.5">
                      Interrogation Statement
                    </h4>
                    <blockquote className="text-slate-200 italic bg-[#0B0F17] p-3 rounded-lg border border-slate-800 leading-relaxed">
                      "{selectedSuspect.statement}"
                    </blockquote>
                  </div>
                  )}

                  {selectedSuspect.alibi && (
                  <div>
                    <h4 className="text-xs font-bold text-[#4DA8FF] uppercase tracking-wider mb-1.5">
                      Declared Alibi
                    </h4>
                    <p className="text-slate-300 bg-[#0B0F17] p-3 rounded-lg border border-slate-800 leading-relaxed">
                      {selectedSuspect.alibi}
                    </p>
                  </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Cross-reference statements on the evidence board.</span>
                  <button
                    onClick={() => handleStageSelect(4)}
                    className="px-4 py-2 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <span>Connect Clues on Board</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EVIDENCE BOARD */}
          {activeTab === 'BOARD' && (
            <EvidenceBoard
              caseId={activeCaseId}
              playerId={playerId}
              collectedEvidence={collectedList}
              allEvidence={caseData.evidence}
              onOpenEvidenceDetail={handleInspect}
              onRefresh={loadCase}
              onAddToast={addToast}
            />
          )}

          {/* TAB 5: AI DETECTIVE ASSISTANT (Dedicated View) */}
          {activeTab === 'AI_ASSISTANT' && (
            <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#4DA8FF]" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    AI Deductive Assistant & Recommendations
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Explainable Algorithm</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                The forensic recommendation model analyzes your current viewed evidence, collected binder items, and unresolved contradictions to suggest the highest-leverage investigative leads.
              </p>
                          <div className="p-4 rounded-xl bg-[#0B0F17] border border-slate-800 space-y-3">
             <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Detective Hints</span>
                  <button
                    onClick={handleGetHint}
                    disabled={loadingHint || hintLevel >= 3}
                    className="px-3 py-1.5 rounded text-[11px] font-semibold bg-blue-950 text-blue-300 border border-blue-800 disabled:opacity-40"
                  >
                    {loadingHint ? 'Thinking...' : hintLevel === 0 ? 'Get a hint' : hintLevel >= 3 ? 'No more hints' : 'Need more help?'}
                  </button>
                </div>
                {hints.map((h, i) => (
                  <p key={i} className="text-xs text-slate-300 leading-relaxed">
                    <span className="font-mono text-[#4DA8FF] mr-2">Level {i + 1}</span>{h}
                  </p>
                ))}
              </div>

              {loadingRecs ? (
                <div className="py-12 text-center text-xs text-slate-400 font-mono">
                  Calculating forensic lead vectors...
                </div>
              ) : recommendations.length === 0 ? (
                <div className="p-6 rounded-lg bg-[#0B0F17] border border-slate-800 text-center text-xs text-slate-400">
                  All high-priority clues have been inspected. You are equipped to synthesize your formal theory.
                </div>
              ) : (
                <div className="space-y-3">
                  {recommendations.map(rec => (
                    <div
                      key={rec.evidence_id}
                      className="p-4 rounded-xl bg-[#0B0F17] border border-slate-800 hover:border-[#4DA8FF]/40 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#4DA8FF] font-bold">
                          {rec.evidence_id.toUpperCase()}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          rec.priority === 'CRITICAL'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : 'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}>
                          {rec.priority}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white">{rec.title}</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{rec.reason}</p>

                      <div className="pt-2">
                        <button
                          onClick={() => handleFollowRecommendation(rec)}
                          className="px-3 py-1.5 rounded-lg bg-[#151C2B] hover:bg-[#4DA8FF] text-slate-200 hover:text-black font-semibold text-xs border border-slate-700 transition-colors flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Recommended Exhibit</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: THEORY BUILDER */}
          {activeTab === 'THEORY' && (
            <div className="p-6 rounded-xl bg-[#101522] border border-slate-800 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#4DA8FF]" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Stage 6: Formulate Criminal Accusation Theory
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-amber-400 font-semibold">SERVER-EVALUATED</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Assemble your case. Accuse the perpetrator, attach up to 4 supporting forensic exhibits from your collected binder, and synthesize your deductive reasoning. Submitting this theory triggers the official server verdict evaluation.
              </p>

              {theoryError && (
                <div role="alert" aria-live="assertive" className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{theoryError}</span>
                </div>
              )}

              <form onSubmit={handleSubmitTheory} className="space-y-5">
                {/* 1. Accused Suspect Select */}
                <div>
                  <p className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    01. Name Primary Culprit
                  </p>
                  <div role="group" aria-label="Select the primary suspect" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {caseData.suspects.map(s => {
                      const isChosen = accusedSuspectId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setAccusedSuspectId(s.id)}
                          aria-pressed={isChosen}
                          aria-label={`${s.name}, ${s.role}`}
                          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                            isChosen
                              ? 'border-[#4DA8FF] bg-[#152238] shadow-md'
                              : 'border-slate-800 bg-[#0B0F17] hover:bg-[#131929]'
                          }`}
                        >
                          <span className="block text-xs font-bold text-white">{s.name}</span>
                          <span className="block text-[10px] text-slate-400 truncate">{s.role}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Attach Supporting Evidence */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      02. Attach Supporting Exhibits ({theoryEvidenceIds.length}/4)
                    </p>
                    <span className="text-[11px] text-slate-400">Select an exhibit to attach or detach</span>
                  </div>

                  <div role="group" aria-label="Attach supporting exhibits" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1">
                    {caseData.evidence.map(item => {
                      const isAttached = theoryEvidenceIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleTheoryEvidence(item.id)}
                          aria-pressed={isAttached}
                          aria-label={`${isAttached ? 'Detach' : 'Attach'} ${item.id.toUpperCase()} ${item.title}`}
                          className={`p-3 rounded-lg border cursor-pointer text-xs transition-colors flex items-center justify-between ${
                            isAttached
                              ? 'border-[#4DA8FF] bg-[#152238] text-white font-semibold'
                              : 'border-slate-800 bg-[#0B0F17] text-slate-300 hover:bg-[#131929]'
                          }`}
                        >
                          <span className="truncate mr-2">
                            <span className="font-mono text-[#4DA8FF] mr-2">{item.id.toUpperCase()}</span>
                            <span>{item.title}</span>
                          </span>
                          <span aria-hidden="true" className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isAttached ? 'bg-[#4DA8FF] border-[#4DA8FF] text-black' : 'border-slate-700'
                          }`}>
                            {isAttached && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Deductive Reasoning Explanation */}
                <div>
                  <label htmlFor="theory-reasoning" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    03. Deductive Reasoning & Forensic Argument
                  </label>
                  <textarea
                    id="theory-reasoning"
                    rows={4}
                    required
                    value={theoryReasoning}
                    onChange={e => setTheoryReasoning(e.target.value)}
                    placeholder="Explain why the accused suspect is responsible, how the attached exhibits refute their alibi or establish means/motive, and how contradictions were resolved..."
                    className="w-full p-3.5 bg-[#0B0F17] border border-slate-700 rounded-lg text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] transition-colors leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingTheory}
                  className="w-full py-3 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-bold text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{submittingTheory ? 'Submitting to Evaluation Engine...' : 'Submit Formal Case Theory'}</span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right Assistant Panel (3 Cols) */}
        <div className="lg:col-span-3 space-y-4">
          {/* AI Detective Assistant Lead Box */}
          <div className="p-4 rounded-xl bg-[#101522] border border-[#4DA8FF]/30 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4DA8FF] uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Recommended Next Clue</span>
            </div>

            {loadingRecs ? (
              <div className="py-4 text-center text-xs text-slate-400 font-mono">
                Querying recommendation engine...
              </div>
            ) : recommendations.length > 0 ? (
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#4DA8FF] font-bold">{recommendations[0].evidence_id.toUpperCase()}</span>
                    <span className="text-red-400">{recommendations[0].priority}</span>
                  </div>
                  <h5 className="font-bold text-white text-xs leading-snug">{recommendations[0].title}</h5>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{recommendations[0].reason}</p>
                </div>

                <button
                  onClick={() => handleFollowRecommendation(recommendations[0])}
                  className="w-full py-2 bg-[#4DA8FF]/10 hover:bg-[#4DA8FF]/20 text-[#4DA8FF] border border-[#4DA8FF]/30 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect Recommended Clue</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                All critical leads have been reviewed. Ready for theory submission.
              </p>
            )}
          </div>

          {/* Stage Objectives Checklist */}
          <div className="p-4 rounded-xl bg-[#101522] border border-slate-800 space-y-3 text-xs">
            <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">
              Stage Objectives
            </h4>
            <div className="space-y-2 text-slate-300">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Review Incident Briefing</span>
              </div>
              <div className="flex items-start gap-2">
                {collectedList.length >= 3 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600 shrink-0 mt-0.5" />
                )}
                <span>Archive $\ge$ 3 Evidence Exhibits ({collectedList.length}/3)</span>
              </div>
              <div className="flex items-start gap-2">
                {investigation && investigation.analyzed_pairs.length >= 1 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600 shrink-0 mt-0.5" />
                )}
                <span>Analyze Evidence Pair on Board</span>
              </div>
              <div className="flex items-start gap-2">
                {isTheorySubmitted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600 shrink-0 mt-0.5" />
                )}
                <span>Submit Final Accusation</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Detail Modal (When an exhibit is opened for inspection) */}
      {inspectingEvidence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div ref={evidenceDialogRef} role="dialog" aria-modal="true" aria-labelledby="evidence-dialog-title" className="w-full max-w-lg bg-[#101522] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-[#4DA8FF] font-bold">{inspectingEvidence.id.toUpperCase()}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300 uppercase">{inspectingEvidence.type}</span>
              </div>
              <button
                ref={evidenceDialogCloseRef}
                onClick={() => setInspectingEvidence(null)}
                aria-label={`Close details for ${inspectingEvidence.title}`}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              <h3 id="evidence-dialog-title" className="text-lg font-bold text-white">
                {inspectingEvidence.title}
              </h3>

              <div className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-200 leading-relaxed font-sans">
                {inspectingEvidence.description}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">CHAIN OF CUSTODY</span>
                  <span className="text-slate-300">{inspectingEvidence.source}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">RECORD TIMESTAMP</span>
                  <span className="text-slate-300">{inspectingEvidence.timestamp}</span>
                </div>
              </div>
            </div>

            <div className="p-4 px-6 border-t border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-3">
              <button
                onClick={() => setInspectingEvidence(null)}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleCollect(inspectingEvidence);
                  setInspectingEvidence(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs transition-colors flex items-center gap-1.5"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Save to Investigation Binder</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

