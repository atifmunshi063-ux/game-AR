import React from 'react';
import {
  ChevronRight,
  Code2,
  Coins,
  Crosshair,
  Play,
  ShieldAlert,
  Sliders,
  Smartphone,
  Users,
} from 'lucide-react';
import { getLevelProgress } from '../game/rules';

interface TitleScreenProps {
  username: string;
  totalXp: number;
  currency: number;
  onPlayClick: () => void;
  onMultiplayerClick: () => void;
  onTrainingClick: () => void;
  onSettingsClick: () => void;
  onCompatibilityClick: () => void;
  onUnitySourceClick: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  username,
  totalXp,
  currency,
  onPlayClick,
  onMultiplayerClick,
  onTrainingClick,
  onSettingsClick,
  onCompatibilityClick,
  onUnitySourceClick,
}) => {
  const levelInfo = getLevelProgress(totalXp);

  return (
    <div
      data-testid="main-menu"
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none safe-area-hud px-4 sm:px-7 lg:px-14 py-2 sm:py-3 lg:py-5"
    >
      {/* Atmospheric horizontal obsidian gradient scrim over live 3D background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,10,15,0.92) 0%, rgba(8,10,15,0.58) 48%, rgba(8,10,15,0.88) 100%)',
        }}
      />

      {/* TOP BAR: Quick Utility Triggers (Left) + Player Profile Card (Top-Right Corner) */}
      <header className="relative z-10 flex items-center justify-between gap-3 pointer-events-auto shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCompatibilityClick}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-lg bg-[#0d121d]/90 hover:bg-[#151e30] border border-slate-800 text-[11px] lg:text-xs text-[#9AA3B2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#00D9FF]" />
            <span>Device Compatibility</span>
          </button>
          <button
            type="button"
            onClick={onUnitySourceClick}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-lg bg-[#0d121d]/90 hover:bg-[#151e30] border border-slate-800 text-[11px] lg:text-xs text-[#9AA3B2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5 text-[#FF3B5C]" />
            <span>Unity ARCore C#</span>
          </button>
        </div>

        {/* TOP CORNER PLAYER PROFILE */}
        <div
          data-testid="player-profile-bar"
          className="bg-[#0d121d]/92 border border-slate-800 rounded-xl px-2.5 py-1 lg:px-4 lg:py-2 flex items-center gap-2.5 lg:gap-3"
        >
          <div className="w-7 h-7 lg:w-10 lg:h-10 rounded-lg overflow-hidden border border-[#00D9FF]/50 bg-[#080A0F] shrink-0">
            <img
              src="/src/assets/images/operator_avatar_1797581227108.jpg"
              alt={`${username} avatar`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs lg:text-sm font-bold text-white truncate">
                {username}
              </span>
              <span className="font-mono-tabular text-[10px] lg:text-[11px] font-bold text-[#00D9FF] whitespace-nowrap">
                LVL {levelInfo.level}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-14 lg:w-20 h-1.5 bg-slate-800 rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#00D9FF]"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
              <span className="font-mono-tabular text-[9px] lg:text-[10px] text-[#9AA3B2] whitespace-nowrap">
                {levelInfo.currentXp}/{levelInfo.nextLevelXp} XP
              </span>
            </div>
          </div>

          <div className="pl-2 lg:pl-2.5 border-l border-slate-800 flex items-center gap-1.5 shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono-tabular text-xs lg:text-sm font-bold text-white">
              {currency.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      {/* MAIN HORIZONTAL CONSOLE SPLIT: LEFT (Logo + Operator Art) / RIGHT (Primary Actions) */}
      <main className="relative z-10 flex-1 min-h-0 grid grid-cols-12 gap-4 lg:gap-8 items-center pointer-events-auto my-1">
        {/* LEFT SIDE: Logo + Futuristic Drone Operator Artwork */}
        <div className="col-span-7 lg:col-span-7 h-full flex items-center gap-3.5 lg:gap-6 min-h-0 overflow-hidden">
          <div className="relative w-[195px] md:w-[225px] lg:w-auto lg:h-[85%] lg:max-h-[380px] aspect-[4/3] rounded-xl overflow-hidden border border-slate-800/80 bg-[#080A0F] shrink-0 hidden sm:block">
            <img
              src="/src/assets/images/operator_keyart_1797581226268.jpg"
              alt="Reality Strike tactical drone operator"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, transparent 55%, rgba(8,10,15,0.92) 100%)',
              }}
            />
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[9px] lg:text-[10px] font-mono-tabular text-[#9AA3B2]">
              <span>UNIT 01 · AR RECON</span>
              <span className="text-[#00D9FF]">LIVE OPTICS READY</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 lg:mb-2">
              <svg viewBox="0 0 44 44" className="w-6 h-6 lg:w-10 lg:h-10 shrink-0" aria-hidden="true">
                <polygon
                  points="22,2 40,12 40,32 22,42 4,32 4,12"
                  fill="rgba(0,217,255,0.12)"
                  stroke="#00D9FF"
                  strokeWidth="2"
                />
                <circle cx="22" cy="22" r="8" fill="none" stroke="#FF3B5C" strokeWidth="2" />
                <circle cx="22" cy="22" r="2.5" fill="#FF3B5C" />
              </svg>
              <span className="font-mono-tabular text-[10px] lg:text-xs tracking-[0.2em] text-[#00D9FF] uppercase whitespace-nowrap">
                Tactical AR Combat
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-6xl font-bold tracking-tight text-white leading-[0.98]">
              REALITY
              <br />
              STRIKE
            </h1>

            <p className="mt-1.5 lg:mt-3 text-[11px] lg:text-sm text-[#9AA3B2] max-w-sm leading-snug lg:leading-relaxed line-clamp-3 lg:line-clamp-none">
              Engage autonomous hostile drones anchored directly inside your real-world environment.
            </p>
          </div>
        </div>

        {/* RIGHT SIDE: Console FPS Navigation Stack */}
        <nav
          aria-label="Main Menu Actions"
          className="col-span-5 lg:col-span-5 flex flex-col gap-1.5 lg:gap-3 max-w-[270px] lg:max-w-sm ml-auto w-full"
        >
          <button
            type="button"
            data-start="true"
            onClick={onPlayClick}
            className="w-full px-4 lg:px-5 py-2 lg:py-4 rounded-xl bg-[#FF3B5C] hover:bg-[#ff5270] active:bg-[#e02d4c] text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 lg:gap-3 font-display font-bold text-sm lg:text-xl tracking-wider uppercase">
              <Play className="w-4 h-4 lg:w-5 lg:h-5 fill-current" />
              <span>Play</span>
            </span>
            <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>

          <button
            type="button"
            onClick={onMultiplayerClick}
            className="w-full px-4 lg:px-5 py-2 lg:py-3.5 rounded-xl bg-[#0e1523]/95 hover:bg-[#162136] border border-[#00D9FF]/40 text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 lg:gap-3 font-display font-semibold text-xs lg:text-lg tracking-wider uppercase">
              <Users className="w-4 h-4 lg:w-5 lg:h-5 text-[#00D9FF]" />
              <span>Multiplayer</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#9AA3B2]" />
          </button>

          <button
            type="button"
            onClick={onTrainingClick}
            className="w-full px-4 lg:px-5 py-2 lg:py-3.5 rounded-xl bg-[#0e1523]/95 hover:bg-[#162136] border border-slate-800 text-slate-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 lg:gap-3 font-display font-semibold text-xs lg:text-lg tracking-wider uppercase">
              <Crosshair className="w-4 h-4 lg:w-5 lg:h-5 text-[#00D9FF]" />
              <span>Training</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#9AA3B2]" />
          </button>

          <button
            type="button"
            onClick={onSettingsClick}
            className="w-full px-4 lg:px-5 py-2 lg:py-3.5 rounded-xl bg-[#0e1523]/95 hover:bg-[#162136] border border-slate-800 text-slate-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 lg:gap-3 font-display font-semibold text-xs lg:text-lg tracking-wider uppercase">
              <Sliders className="w-4 h-4 lg:w-5 lg:h-5 text-[#9AA3B2]" />
              <span>Settings</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#9AA3B2]" />
          </button>
        </nav>
      </main>

      {/* BOTTOM SAFE FOOTER */}
      <footer className="relative z-10 flex items-center justify-between gap-4 text-[10px] lg:text-[11px] text-[#9AA3B2] pointer-events-none shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">Play only in a safe, stationary environment. Never aim at people or vehicles.</span>
        </div>
        <span className="hidden sm:inline font-mono-tabular whitespace-nowrap shrink-0">
          Landscape AR · 16:9 / 20:9
        </span>
      </footer>
    </div>
  );
};
