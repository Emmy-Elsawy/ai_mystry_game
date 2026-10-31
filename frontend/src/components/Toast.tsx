import React from 'react';
import { useGame } from '../context/GameContext';
import { CheckCircle2, AlertTriangle, Info, Award } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts } = useGame();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map(toast => {
        let Icon = Info;
        let borderClass = 'border-slate-700 bg-[#101522] text-[#F3F6FC]';

        if (toast.type === 'success') {
          Icon = CheckCircle2;
          borderClass = 'border-emerald-500/40 bg-[#0F241C] text-emerald-200';
        } else if (toast.type === 'danger') {
          Icon = AlertTriangle;
          borderClass = 'border-red-500/50 bg-[#291316] text-red-200';
        } else if (toast.type === 'xp') {
          Icon = Award;
          borderClass = 'border-blue-500/50 bg-[#0F1E36] text-blue-200';
        }

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-3.5 rounded-lg border shadow-xl backdrop-blur-md transition-all duration-300 pointer-events-auto ${borderClass}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-xs font-medium leading-relaxed">{toast.message}</p>
          </div>
        );
      })}
    </div>
  );
};
