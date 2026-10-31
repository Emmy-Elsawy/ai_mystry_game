import React from 'react';
import { CaseSummary } from '../types/game';
import { X, Shield, ArrowRight, MapPin, Calendar, Target, AlertCircle, FileText } from 'lucide-react';

interface CaseBriefingModalProps {
  caseItem: CaseSummary | null;
  onClose: () => void;
  onStart: (caseId: string) => void;
}

export const CaseBriefingModal: React.FC<CaseBriefingModalProps> = ({
  caseItem,
  onClose,
  onStart
}) => {
  if (!caseItem) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#101522] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Classified Dossier Top Strip */}
        <div className="relative h-32 bg-slate-900 overflow-hidden shrink-0">
          <img
            src={caseItem.banner_image}
            alt={caseItem.title}
            className="w-full h-full object-cover opacity-40"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101522] via-[#101522]/60 to-transparent" />

          <div className="absolute top-4 left-6 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-red-950/80 text-red-300 border border-red-800">
              CLASSIFIED // EYES ONLY
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-black/60 text-slate-300 border border-slate-700">
              {caseItem.case_number}
            </span>
          </div>

          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg bg-black/60 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-6 right-6">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {caseItem.title}
            </h2>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-[#0B0F17] border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">DIFFICULTY</span>
              <span className="text-amber-400 font-semibold">{caseItem.difficulty}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">LOCATION</span>
              <span className="text-slate-200 truncate block">{caseItem.location}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">INCIDENT TIME</span>
              <span className="text-slate-200 truncate block">{caseItem.incident_time}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">XP COMMENDATION</span>
              <span className="text-[#4DA8FF] font-semibold">+{caseItem.target_xp} XP</span>
            </div>
          </div>

          {/* Official Incident Summary */}
          <div>
            <h4 className="text-xs font-semibold text-[#4DA8FF] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>Official Incident Summary</span>
            </h4>
            <p className="text-slate-300 leading-relaxed bg-[#151C2B]/70 p-4 rounded-lg border border-slate-800">
              {caseItem.summary}
            </p>
          </div>

          {/* Mission Objectives */}
          <div>
            <h4 className="text-xs font-semibold text-[#4DA8FF] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>Investigative Directives</span>
            </h4>
            <div className="space-y-2 text-slate-300">
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800/80">
                <span className="text-[#4DA8FF] font-mono font-bold">01.</span>
                <span>Examine all forensic exhibits and document traces in the Evidence Archive.</span>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800/80">
                <span className="text-[#4DA8FF] font-mono font-bold">02.</span>
                <span>Interrogate persons of interest and cross-reference statements against known timestamps.</span>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800/80">
                <span className="text-[#4DA8FF] font-mono font-bold">03.</span>
                <span>Connect evidence on the interactive board to uncover forensic contradictions.</span>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800/80">
                <span className="text-[#4DA8FF] font-mono font-bold">04.</span>
                <span>Formulate and submit your final theory to trigger the official server reveal.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-4 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            Back to Case Selection
          </button>
          <button
            onClick={() => onStart(caseItem.id)}
            className="px-5 py-2.5 rounded-lg bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg"
          >
            <span>Begin Investigation</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
