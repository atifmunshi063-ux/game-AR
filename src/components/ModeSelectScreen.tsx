import React from 'react';
import { ArrowLeft, Crosshair, Play, Shield, Timer } from 'lucide-react';
import { GameMode, MODE_CONFIGS } from '../game/rules';

interface ModeSelectScreenProps {
  selectedMode: GameMode;
  bestScores: Record<GameMode, number>;
  onSelectMode: (mode: GameMode) => void;
  onLaunch: (mode: GameMode) => void;
  onBack: () => void;
}

const MODES: Array<{
  id: GameMode;
  badge: string;
  specs: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'survival',
    badge: 'Wave Combat',
    specs: '12-Cell Mag · Escalating Drones',
    icon: <Shield className="w-4 h-4 text-[#FF3B5C]" />,
  },
  {
    id: 'time_attack',
    badge: '60s Blitz',
    specs: '16-Cell Mag · Up to 5x Combo',
    icon: <Timer className="w-4 h-4 text-[#00D9FF]" />,
  },
  {
    id: 'training',
    badge: 'Calibration',
    specs: 'Unlimited Cells · Holo Targets',
    icon: <Crosshair className="w-4 h-4 text-emerald-400" />,
  },
];

export const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({
  selectedMode,
  bestScores,
  onSelectMode,
  onLaunch,
  onBack,
}) => {
  return (
    <div
      data-testid="mode-select-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between bg-[#080A0F]/86 safe-area-hud px-5 sm:px-10 py-4 sm:py-6"
    >
      {/* Top Header Row */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#101624] hover:bg-[#182236] border border-slate-700 text-xs sm:text-sm text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D9FF]" />
            <span>Back</span>
          </button>
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#00D9FF]">
              Mission Deployment
            </div>
            <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-tight">
              SELECT OPERATION MODE
            </h1>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={() => onLaunch(selectedMode)}
          className="inline-flex items-center gap-2 px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg bg-[#FF3B5C] hover:bg-[#ff5270] text-white font-display font-bold text-sm sm:text-base tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Launch {MODE_CONFIGS[selectedMode].name}</span>
        </button>
      </header>

      {/* Horizontal 3-Column Mode Cards */}
      <div
        role="radiogroup"
        aria-label="Operation Modes"
        className="grid grid-cols-3 gap-3 sm:gap-5 my-auto py-3 max-w-6xl w-full mx-auto"
      >
        {MODES.map((item) => {
          const cfg = MODE_CONFIGS[item.id];
          const active = selectedMode === item.id;
          const best = bestScores[item.id] ?? 0;

          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectMode(item.id)}
              onDoubleClick={() => onLaunch(item.id)}
              className={`text-left rounded-xl border p-3.5 sm:p-5 flex flex-col justify-between transition-colors cursor-pointer min-h-[170px] sm:min-h-[240px] ${
                active
                  ? 'bg-[#10192b] border-[#00D9FF] text-white'
                  : 'bg-[#0b101b]/90 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#9AA3B2]">
                    {item.icon}
                    <span>{item.badge}</span>
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-xs ${
                      active ? 'bg-[#00D9FF]' : 'bg-slate-700'
                    }`}
                  />
                </div>
                <h2 className="font-display text-base sm:text-2xl font-bold text-white leading-snug">
                  {cfg.name}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#9AA3B2] leading-relaxed line-clamp-3">
                  {cfg.summary}
                </p>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-800/90 flex items-end justify-between gap-2">
                <div className="text-[11px] text-[#9AA3B2] truncate">{item.specs}</div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#9AA3B2]">Best</div>
                  <div className="font-mono-tabular text-sm sm:text-base font-bold text-[#00D9FF]">
                    {best.toLocaleString()}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Hint */}
      <footer className="flex items-center justify-between text-xs text-[#9AA3B2]">
        <span>Landscape AR combat calibrated for 16:9 and 20:9 displays</span>
        <span>Press Enter or Launch to deploy</span>
      </footer>
    </div>
  );
};
