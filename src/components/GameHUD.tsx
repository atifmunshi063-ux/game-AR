import React, { useRef, useState } from 'react';
import { Camera, Crosshair, Pause, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { FloatingDamageEvent, HudSnapshot } from '../three/RealityStrikeEngine';
import { LobbyPlayer } from './MultiplayerScreens';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  squadPlayers: LobbyPlayer[];
  damagePopups: FloatingDamageEvent[];
  hitMarkerState: { active: boolean; isKill: boolean; key: number };
  warningBanner: string | null;
  onFire: () => void;
  onReload: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onRequestLiveCamera: () => void;
  onJoystickMove: (nx: number, ny: number) => void;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  squadPlayers,
  damagePopups,
  hitMarkerState,
  warningBanner,
  onFire,
  onReload,
  onPause,
  onToggleMute,
  onRequestLiveCamera,
  onJoystickMove,
}) => {
  const trackingLabel =
    hud.trackingMode === 'webxr'
      ? 'WebXR ARCore'
      : hud.trackingMode === 'camera_gyro'
      ? 'Live Camera'
      : '3D Range';

  const healthPct = Math.max(0, Math.min(100, Math.round((hud.health / hud.maxHealth) * 100)));
  const lowHealth = healthPct <= 30;
  const displayTimer =
    hud.timeRemainingSec !== null ? formatTimer(hud.timeRemainingSec) : formatTimer(hud.elapsedSec);

  // Virtual left-thumb aim joystick state
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius && dist > 0) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxRadius, dy / maxRadius);
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div
      data-testid="landscape-hud"
      className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
    >
      {/* Low Health Vignette */}
      {lowHealth && hud.mode !== 'training' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(255, 59, 92, 0.55)',
          }}
        />
      )}

      {/* TOP HUD ROW: TOP-LEFT (Health + Teammates) | TOP-CENTER (Timer + Targets) | TOP-RIGHT (Score + Rank + Pause) */}
      <div className="absolute top-0 left-0 right-0 safe-area-hud compact-landscape-pad flex items-start justify-between gap-3">
        {/* TOP LEFT: Health Bar + Teammate Info */}
        <div className="bg-[#080A0F]/78 border border-slate-700/75 rounded-xl px-3.5 py-2 min-w-[175px] sm:min-w-[220px]">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#9AA3B2] mb-1">
            <span>Operator Health</span>
            <span className="font-mono-tabular font-bold text-white">{healthPct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-xs overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                lowHealth ? 'bg-[#FF3B5C]' : 'bg-[#00D9FF]'
              }`}
              style={{ width: `${healthPct}%` }}
            />
          </div>

          {squadPlayers.length > 0 ? (
            <div className="mt-1.5 flex items-center gap-2 text-[10px] font-mono-tabular text-[#9AA3B2]">
              <span className="text-[#00D9FF] uppercase">Squad:</span>
              {squadPlayers.slice(0, 3).map((mate) => (
                <span key={mate.id} className="truncate max-w-[64px] text-slate-300">
                  {mate.username.split('_')[0]}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-1 text-[10px] font-mono-tabular text-[#9AA3B2]">
              {hud.mode === 'survival'
                ? `Wave ${hud.wave} · ${hud.waveKills}/${hud.waveTargetKills} Kills`
                : hud.mode === 'time_attack'
                ? `Time Attack · ${hud.shotsHit} Hits`
                : 'Training Calibration'}
            </div>
          )}
        </div>

        {/* TOP CENTER: Match Timer + Target Count */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="bg-[#080A0F]/82 border border-slate-700/80 rounded-xl px-4 py-1.5 flex items-center gap-3">
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#9AA3B2]">Time</div>
              <div
                data-testid="hud-timer"
                className={`font-mono-tabular text-sm sm:text-base font-bold leading-tight ${
                  hud.timeRemainingSec !== null && hud.timeRemainingSec <= 10
                    ? 'text-[#FF3B5C]'
                    : 'text-white'
                }`}
              >
                {displayTimer}
              </div>
            </div>
            <span className="h-6 w-px bg-slate-700" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#9AA3B2]">Targets</div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-[#00D9FF] leading-tight">
                {hud.targetsRemaining}
              </div>
            </div>
          </div>

          {warningBanner && (
            <div className="bg-amber-950/90 border border-amber-500/50 text-amber-200 text-xs px-3 py-1 rounded-md">
              {warningBanner}
            </div>
          )}
        </div>

        {/* TOP RIGHT: Score, Player Ranking / Combo, Mute & Pause */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="bg-[#080A0F]/78 border border-[#00D9FF]/30 rounded-xl px-3.5 py-1.5 text-right min-w-[125px]">
            <div className="flex items-center justify-end gap-2 text-[10px] font-mono-tabular uppercase tracking-wider text-[#9AA3B2]">
              <span>Rank #{hud.score >= 1500 ? 1 : hud.score >= 500 ? 2 : 3}</span>
              {hud.combo > 1 && (
                <span className="text-[#00D9FF] font-bold">{hud.multiplier}x</span>
              )}
            </div>
            <div
              data-testid="hud-score"
              className="font-display font-bold text-xl sm:text-2xl text-white font-mono-tabular hud-text-stroke leading-tight"
            >
              {hud.score.toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#080A0F]/82 hover:bg-[#131b2b] border border-slate-700 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#FF3B5C]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#00D9FF]" />
            )}
          </button>

          <button
            type="button"
            aria-label="Pause Game"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#080A0F]/82 hover:bg-[#131b2b] border border-slate-700 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER: Aiming Crosshair + Target Lock Indicator + Live Target Distance */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="w-14 h-14">
          <circle
            cx="32"
            cy="32"
            r="14"
            fill="none"
            stroke={hud.crosshairLocked ? '#FF3B5C' : '#00D9FF'}
            strokeWidth="1.6"
            strokeOpacity={hud.crosshairLocked ? 0.98 : 0.7}
            strokeDasharray="6 6"
          />
          {hud.crosshairLocked && (
            <>
              <path d="M12 20 L12 12 L20 12" fill="none" stroke="#FF3B5C" strokeWidth="2" />
              <path d="M44 12 L52 12 L52 20" fill="none" stroke="#FF3B5C" strokeWidth="2" />
              <path d="M12 44 L12 52 L20 52" fill="none" stroke="#FF3B5C" strokeWidth="2" />
              <path d="M44 52 L52 52 L52 44" fill="none" stroke="#FF3B5C" strokeWidth="2" />
            </>
          )}
          <line
            x1="32"
            y1="8"
            x2="32"
            y2="20"
            stroke={hud.crosshairLocked ? '#FF3B5C' : '#00D9FF'}
            strokeWidth="2"
          />
          <line
            x1="32"
            y1="44"
            x2="32"
            y2="56"
            stroke={hud.crosshairLocked ? '#FF3B5C' : '#00D9FF'}
            strokeWidth="2"
          />
          <line
            x1="8"
            y1="32"
            x2="20"
            y2="32"
            stroke={hud.crosshairLocked ? '#FF3B5C' : '#00D9FF'}
            strokeWidth="2"
          />
          <line
            x1="44"
            y1="32"
            x2="56"
            y2="32"
            stroke={hud.crosshairLocked ? '#FF3B5C' : '#00D9FF'}
            strokeWidth="2"
          />
          <circle cx="32" cy="32" r="2.2" fill={hud.crosshairLocked ? '#FF3B5C' : '#FFFFFF'} />
        </svg>

        {hud.targetDistanceMeters !== null && (
          <div
            data-testid="target-distance"
            className="mt-0.5 font-mono-tabular text-[11px] font-bold text-[#FF3B5C] hud-text-stroke tracking-wider"
          >
            LOCK {hud.targetDistanceMeters.toFixed(1)}m
          </div>
        )}

        {hitMarkerState.active && (
          <svg
            key={hitMarkerState.key}
            viewBox="0 0 40 40"
            className="w-10 h-10 absolute left-1/2 top-1/2 animate-hit-marker"
          >
            <line
              x1="8"
              y1="8"
              x2="15"
              y2="15"
              stroke={hitMarkerState.isKill ? '#FF3B5C' : '#FFFFFF'}
              strokeWidth="2.5"
            />
            <line
              x1="32"
              y1="8"
              x2="25"
              y2="15"
              stroke={hitMarkerState.isKill ? '#FF3B5C' : '#FFFFFF'}
              strokeWidth="2.5"
            />
            <line
              x1="8"
              y1="32"
              x2="15"
              y2="25"
              stroke={hitMarkerState.isKill ? '#FF3B5C' : '#FFFFFF'}
              strokeWidth="2.5"
            />
            <line
              x1="32"
              y1="32"
              x2="25"
              y2="25"
              stroke={hitMarkerState.isKill ? '#FF3B5C' : '#FFFFFF'}
              strokeWidth="2.5"
            />
          </svg>
        )}

        {hud.isReloading && (
          <div className="mt-1 text-center text-[11px] font-mono-tabular text-amber-300 font-semibold hud-text-stroke">
            RELOADING {Math.round(hud.reloadProgress * 100)}%
          </div>
        )}
      </div>

      {/* FLOATING DAMAGE NUMBERS */}
      {damagePopups.map((popup) => (
        <div
          key={popup.id}
          style={{ left: `${popup.x}px`, top: `${popup.y}px` }}
          className={`fixed pointer-events-none font-display font-bold hud-text-stroke animate-float-damage ${
            popup.isKill
              ? 'text-lg text-[#FF3B5C]'
              : popup.isCrit
              ? 'text-base text-amber-300'
              : 'text-sm text-[#00D9FF]'
          }`}
        >
          {popup.text}
        </div>
      ))}

      {/* BOTTOM HUD ROW: BOTTOM-LEFT (Movement Joystick + AR Tracking) | BOTTOM-RIGHT (Ammo + Reload + Large Fire Button) */}
      <div className="absolute bottom-0 left-0 right-0 safe-area-hud compact-landscape-pad flex items-end justify-between gap-4">
        {/* BOTTOM LEFT: Virtual Touch Joystick + AR Tracking Status */}
        <div className="flex items-end gap-3 pointer-events-auto">
          <div
            ref={joystickBaseRef}
            data-testid="aim-joystick"
            aria-label="Aim Movement Joystick"
            onPointerDown={(e) => {
              e.stopPropagation();
              activePointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateJoystickFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerId.current !== e.pointerId) return;
              updateJoystickFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (activePointerId.current === e.pointerId) resetJoystick();
            }}
            onPointerCancel={resetJoystick}
            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#080A0F]/72 border border-[#00D9FF]/35 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-slate-700/80 pointer-events-none" />
            <div
              className="absolute w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#00D9FF]/30 border-2 border-[#00D9FF] pointer-events-none"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>

          <div className="bg-[#080A0F]/78 border border-slate-700/80 rounded-xl px-3 py-2 flex items-center gap-2.5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9AA3B2]">
                AR Tracking
              </div>
              <div className="font-mono-tabular text-xs font-semibold text-[#00D9FF] whitespace-nowrap">
                {trackingLabel}
              </div>
            </div>
            {hud.trackingMode === 'desktop_3d' && (
              <button
                type="button"
                aria-label="Use Live Camera"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRequestLiveCamera();
                }}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-[#00D9FF] transition-colors cursor-pointer"
                title="Activate Live Camera"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* BOTTOM RIGHT: Ammo Counter + Reload + Large Thumb Fire Button */}
        <div className="flex items-end gap-2.5 sm:gap-3 pointer-events-auto">
          <div className="flex flex-col items-end gap-2">
            <div className="bg-[#080A0F]/82 border border-slate-700/80 rounded-xl px-3.5 py-2 flex items-center gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#9AA3B2]">
                  Ammo
                </div>
                <div
                  data-testid="hud-ammo"
                  className={`font-mono-tabular text-lg sm:text-xl font-bold leading-tight ${
                    !hud.unlimitedAmmo && hud.ammo <= 3 ? 'text-[#FF3B5C]' : 'text-white'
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
                  className="px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${hud.isReloading ? 'animate-spin' : ''}`} />
                  <span>Reload</span>
                </button>
              )}
            </div>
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
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#FF3B5C] hover:bg-[#ff5270] active:bg-[#e02d4c] border-2 border-white/30 text-white font-display font-bold tracking-wider uppercase text-xs sm:text-sm flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <Crosshair className="w-6 h-6" />
            <span>Fire</span>
          </button>
        </div>
      </div>
    </div>
  );
};
