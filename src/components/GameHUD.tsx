import React from 'react';
import { Camera, Crosshair, Pause, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { FloatingDamageEvent, HudSnapshot } from '../three/RealityStrikeEngine';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  damagePopups: FloatingDamageEvent[];
  hitMarkerState: { active: boolean; isKill: boolean; key: number };
  warningBanner: string | null;
  onFire: () => void;
  onReload: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onRequestLiveCamera: () => void;
}

function formatTimer(seconds: number | null): string {
  if (seconds === null) return '';
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  damagePopups,
  hitMarkerState,
  warningBanner,
  onFire,
  onReload,
  onPause,
  onToggleMute,
  onRequestLiveCamera,
}) => {
  const trackingLabel =
    hud.trackingMode === 'webxr'
      ? 'WebXR ARCore'
      : hud.trackingMode === 'camera_gyro'
      ? 'Live Camera + Gyro'
      : '3D Tactical Range';

  const trackingShortLabel =
    hud.trackingMode === 'webxr'
      ? 'ARCore'
      : hud.trackingMode === 'camera_gyro'
      ? 'Live AR'
      : '3D Range';

  const healthPct = Math.max(0, Math.min(100, Math.round((hud.health / hud.maxHealth) * 100)));
  const lowHealth = healthPct <= 30;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Peripheral critical health warning vignette */}
      {lowHealth && hud.mode !== 'training' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(244, 63, 94, 0.55)',
          }}
        />
      )}

      {/* TOP BAR CLUSTERS */}
      <div className="absolute top-0 left-0 right-0 p-2.5 sm:p-6 flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Score & Combo */}
        <div className="bg-[#070d18]/78 border border-cyan-500/25 rounded-lg px-2.5 py-1.5 sm:px-4 sm:py-2.5 min-w-0 sm:min-w-[148px]">
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            <span>Score</span>
            {hud.combo > 1 && (
              <span className="font-mono-tabular text-cyan-300 font-bold">
                {hud.multiplier}x
              </span>
            )}
          </div>
          <div
            data-testid="hud-score"
            className="font-display font-bold text-xl sm:text-3xl text-white font-mono-tabular hud-text-stroke leading-tight"
          >
            {hud.score.toLocaleString()}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-400 font-mono-tabular mt-0.5 whitespace-nowrap">
            {hud.mode === 'survival'
              ? `W${hud.wave} · ${hud.waveKills}/${hud.waveTargetKills}`
              : hud.mode === 'time_attack'
              ? `${hud.shotsHit} Hits`
              : `Training`}
          </div>
        </div>

        {/* Top-Center: Tracking Status & Timer */}
        <div className="flex flex-col items-center gap-1.5 min-w-0">
          <div className="bg-[#070d18]/82 border border-slate-700/80 rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 flex items-center gap-2 sm:gap-3 pointer-events-auto">
            <span className="text-[11px] sm:text-xs font-medium text-cyan-300 whitespace-nowrap">
              <span className="sm:hidden">{trackingShortLabel}</span>
              <span className="hidden sm:inline">{trackingLabel}</span>
            </span>
            {hud.timeRemainingSec !== null && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  |
                </span>
                <span
                  data-testid="hud-timer"
                  className={`font-mono-tabular text-xs sm:text-sm font-bold ${
                    hud.timeRemainingSec <= 10 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {formatTimer(hud.timeRemainingSec)}
                </span>
              </>
            )}
            {hud.trackingMode === 'desktop_3d' && (
              <button
                type="button"
                aria-label="Use Camera"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRequestLiveCamera();
                }}
                tabIndex={-1}
                className="inline-flex items-center gap-1.5 text-xs text-slate-200 hover:text-cyan-300 pl-2 border-l border-slate-700 cursor-pointer whitespace-nowrap"
                title="Use Live Camera Feed"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Use Camera</span>
              </button>
            )}
          </div>

          {warningBanner && (
            <div className="bg-amber-950/90 border border-amber-500/50 text-amber-200 text-xs px-3 py-1.5 rounded-md max-w-[260px] sm:max-w-md text-center">
              {warningBanner}
            </div>
          )}
        </div>

        {/* Top-Right: Mute [M] & Pause [P] */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-[#070d18]/82 hover:bg-[#101c30] border border-slate-700 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>
          <button
            type="button"
            aria-label="Pause Game"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-[#070d18]/82 hover:bg-[#101c30] border border-slate-700 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER CROSSHAIR + HIT MARKER + RELOAD RING */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="w-14 h-14">
          <circle
            cx="32"
            cy="32"
            r="14"
            fill="none"
            stroke={hud.crosshairLocked ? '#f43f5e' : '#22d3ee'}
            strokeWidth="1.5"
            strokeOpacity={hud.crosshairLocked ? 0.95 : 0.65}
            strokeDasharray="6 6"
          />
          <line x1="32" y1="8" x2="32" y2="20" stroke={hud.crosshairLocked ? '#f43f5e' : '#22d3ee'} strokeWidth="2" />
          <line x1="32" y1="44" x2="32" y2="56" stroke={hud.crosshairLocked ? '#f43f5e' : '#22d3ee'} strokeWidth="2" />
          <line x1="8" y1="32" x2="20" y2="32" stroke={hud.crosshairLocked ? '#f43f5e' : '#22d3ee'} strokeWidth="2" />
          <line x1="44" y1="32" x2="56" y2="32" stroke={hud.crosshairLocked ? '#f43f5e' : '#22d3ee'} strokeWidth="2" />
          <circle cx="32" cy="32" r="2.2" fill={hud.crosshairLocked ? '#f43f5e' : '#ffffff'} />
        </svg>

        {hitMarkerState.active && (
          <svg
            key={hitMarkerState.key}
            viewBox="0 0 40 40"
            className="w-10 h-10 absolute left-1/2 top-1/2 animate-hit-marker"
          >
            <line x1="8" y1="8" x2="15" y2="15" stroke={hitMarkerState.isKill ? '#f43f5e' : '#ffffff'} strokeWidth="2.5" />
            <line x1="32" y1="8" x2="25" y2="15" stroke={hitMarkerState.isKill ? '#f43f5e' : '#ffffff'} strokeWidth="2.5" />
            <line x1="8" y1="32" x2="15" y2="25" stroke={hitMarkerState.isKill ? '#f43f5e' : '#ffffff'} strokeWidth="2.5" />
            <line x1="32" y1="32" x2="25" y2="25" stroke={hitMarkerState.isKill ? '#f43f5e' : '#ffffff'} strokeWidth="2.5" />
          </svg>
        )}

        {hud.isReloading && (
          <div className="mt-1 text-center text-[11px] font-mono-tabular text-amber-300 font-semibold hud-text-stroke">
            RELOADING {Math.round(hud.reloadProgress * 100)}%
          </div>
        )}
      </div>

      {/* FLOATING DAMAGE POPUPS */}
      {damagePopups.map((popup) => (
        <div
          key={popup.id}
          style={{ left: `${popup.x}px`, top: `${popup.y}px` }}
          className={`fixed pointer-events-none font-display font-bold hud-text-stroke animate-float-damage ${
            popup.isKill
              ? 'text-lg text-rose-400'
              : popup.isCrit
              ? 'text-base text-amber-300'
              : 'text-sm text-cyan-300'
          }`}
        >
          {popup.text}
        </div>
      ))}

      {/* BOTTOM BAR CLUSTERS */}
      <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-6 flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left: Shield / Health & Targets */}
        <div className="bg-[#070d18]/80 border border-slate-700/80 rounded-lg px-2.5 py-2 sm:px-4 sm:py-2.5 min-w-0 w-[132px] sm:w-[184px] shrink-0">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400 mb-1">
            <span>Shield</span>
            <span className="font-mono-tabular text-white font-semibold">{healthPct}%</span>
          </div>
          <div className="w-full h-1.5 sm:h-2 bg-slate-800 rounded-xs overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                lowHealth ? 'bg-rose-500' : 'bg-cyan-400'
              }`}
              style={{ width: `${healthPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400 mt-1 font-mono-tabular">
            <span>Targets</span>
            <span className="text-cyan-300 font-semibold">{hud.targetsRemaining}</span>
          </div>
        </div>

        {/* Bottom-Right: Ammo, Reload & Fire Control */}
        <div className="flex items-end gap-1.5 sm:gap-2.5 pointer-events-auto shrink-0">
          <div className="bg-[#070d18]/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center gap-2 sm:gap-3">
            <div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
                Cells
              </div>
              <div
                data-testid="hud-ammo"
                className={`font-mono-tabular text-base sm:text-xl font-bold leading-tight ${
                  !hud.unlimitedAmmo && hud.ammo <= 3 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {hud.unlimitedAmmo ? 'INF' : `${hud.ammo}/${hud.maxAmmo}`}
              </div>
            </div>

            {!hud.unlimitedAmmo && (
              <button
                type="button"
                aria-label="Reload Energy Blaster"
                tabIndex={-1}
                disabled={hud.isReloading || hud.ammo >= hud.maxAmmo}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReload();
                }}
                className="px-2 sm:px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCw className={`w-3.5 h-3.5 ${hud.isReloading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Reload</span>
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="hud-fire-btn"
            aria-label="Fire Energy Blaster"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onFire();
            }}
            className="h-[48px] sm:h-[58px] px-4 sm:px-6 rounded-lg bg-rose-600 hover:bg-rose-500 active:bg-rose-700 border border-rose-400/50 text-white font-display font-bold tracking-wider uppercase text-xs sm:text-sm inline-flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-4 h-4" />
            <span>Fire</span>
          </button>
        </div>
      </div>
    </div>
  );
};
