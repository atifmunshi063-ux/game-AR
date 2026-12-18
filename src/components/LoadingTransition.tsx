import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { GameMode, MODE_CONFIGS } from '../game/rules';

interface LoadingTransitionProps {
  mode: GameMode;
  isSquadMatch: boolean;
}

export const LoadingTransition: React.FC<LoadingTransitionProps> = ({
  mode,
  isSquadMatch,
}) => {
  const cfg = MODE_CONFIGS[mode];

  return (
    <div
      data-testid="loading-screen"
      className="fixed inset-0 z-30 bg-[#080A0F]/95 flex flex-col justify-between safe-area-hud px-6 sm:px-12 py-6"
    >
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-wider text-white">
          REALITY STRIKE
        </span>
        <span className="font-mono-tabular text-xs text-[#00D9FF] uppercase tracking-widest">
          Calibrating AR Optics
        </span>
      </div>

      <div className="max-w-3xl w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-6 bg-[#0d121c] border border-slate-800 rounded-xl p-5 sm:p-7">
        <div>
          <div className="text-xs font-mono-tabular text-[#FF3B5C] uppercase tracking-wider">
            {isSquadMatch ? 'Squad AR Deployment' : 'Solo AR Deployment'}
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-white mt-1">
            {cfg.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5 max-w-md">
            {cfg.summary}
          </p>
        </div>

        <div className="w-full sm:w-64 shrink-0 space-y-2">
          <div className="flex justify-between text-xs font-mono-tabular text-slate-300">
            <span>Initializing Pose &amp; Blaster</span>
            <span className="text-[#00D9FF]">READY</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-xs overflow-hidden">
            <div className="h-full bg-[#00D9FF] w-full transition-all duration-300" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-[#9AA3B2]">
        <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>Play only in a safe, stationary environment. Never aim at people or vehicles.</span>
      </div>
    </div>
  );
};
