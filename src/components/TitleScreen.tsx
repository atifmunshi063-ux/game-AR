import React from 'react';
import { Crosshair, ShieldAlert, Smartphone, Sliders, Code2, Play } from 'lucide-react';
import { GameMode, MODE_CONFIGS } from '../game/rules';

interface TitleScreenProps {
  selectedMode: GameMode;
  bestScores: Record<GameMode, number>;
  onSelectMode: (mode: GameMode) => void;
  onStart: (mode: GameMode) => void;
  onOpenSettings: () => void;
  onOpenCompatibility: () => void;
  onOpenUnitySource: () => void;
}

const MODE_ORDER: GameMode[] = ['training', 'survival', 'time_attack'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedMode,
  bestScores,
  onSelectMode,
  onStart,
  onOpenSettings,
  onOpenCompatibility,
  onOpenUnitySource,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Left-weighted calm dark scrim leaving the right 3D drone showcase unobstructed */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(6,11,20,0.94) 0%, rgba(6,11,20,0.78) 44%, rgba(6,11,20,0.22) 100%)',
        }}
      />

      {/* Main content container */}
      <main className="relative z-10 flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 max-w-2xl pointer-events-auto">
        {/* Custom Inline SVG Emblem & Title Lockup */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <svg
              viewBox="0 0 44 44"
              className="w-10 h-10 shrink-0"
              aria-hidden="true"
            >
              <polygon
                points="22,2 40,12 40,32 22,42 4,32 4,12"
                fill="rgba(6,182,212,0.12)"
                stroke="#06b6d4"
                strokeWidth="2"
              />
              <circle cx="22" cy="22" r="8" fill="none" stroke="#f43f5e" strokeWidth="2" />
              <line x1="22" y1="6" x2="22" y2="14" stroke="#06b6d4" strokeWidth="2" />
              <line x1="22" y1="30" x2="22" y2="38" stroke="#06b6d4" strokeWidth="2" />
              <line x1="6" y1="22" x2="14" y2="22" stroke="#06b6d4" strokeWidth="2" />
              <line x1="30" y1="22" x2="38" y2="22" stroke="#06b6d4" strokeWidth="2" />
              <circle cx="22" cy="22" r="2.5" fill="#f43f5e" />
            </svg>
            <span className="text-xs font-mono-tabular tracking-[0.2em] text-cyan-400 uppercase">
              Real-Time AR Tactical Shooter
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.02]">
            REALITY STRIKE
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
            Aim your live camera or 3D sightline at hovering enemy drones, lock the central reticle, and clear the airspace.
          </p>
        </div>

        {/* Game Mode Selector */}
        <div className="space-y-2.5 mb-6" role="radiogroup" aria-label="Game Mode">
          {MODE_ORDER.map((modeId) => {
            const cfg = MODE_CONFIGS[modeId];
            const active = selectedMode === modeId;
            const best = bestScores[modeId] ?? 0;

            return (
              <button
                key={modeId}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectMode(modeId)}
                className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                  active
                    ? 'bg-[#0e1b2c] border-cyan-400/80 text-white'
                    : 'bg-[#0b1220]/85 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${
                        active ? 'bg-cyan-400' : 'bg-slate-600'
                      }`}
                    />
                    <span className="font-display text-base sm:text-lg font-semibold tracking-wide">
                      {cfg.name}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5 pl-4.5">
                    {cfg.summary}
                  </p>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider">Best</div>
                  <div className="font-mono-tabular text-sm font-semibold text-cyan-300">
                    {best.toLocaleString()}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Primary Play CTA + Secondary Utility Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart(selectedMode)}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-display font-bold text-base tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play {MODE_CONFIGS[selectedMode].name}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-lg bg-[#0d1626] hover:bg-[#152238] border border-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onOpenCompatibility}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-lg bg-[#0d1626] hover:bg-[#152238] border border-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4 text-cyan-400" />
            <span>Device Compatibility</span>
          </button>

          <button
            type="button"
            onClick={onOpenUnitySource}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-lg bg-[#0d1626] hover:bg-[#152238] border border-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Code2 className="w-4 h-4 text-rose-400" />
            <span>Unity ARCore C#</span>
          </button>
        </div>
      </main>

      {/* Bottom Safe-Area Control Hints & Safety Notice */}
      <footer className="relative z-10 px-6 sm:px-12 lg:px-16 pb-5 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-400 pointer-events-none">
        <div className="flex items-center gap-2">
          <Crosshair className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>Drag or WASD/Arrows to Aim · Click or Space to Fire · R Reload · P Pause</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-400">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Play only in a safe, stationary environment. Never aim at people or vehicles.</span>
        </div>
      </footer>
    </div>
  );
};
