import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Maximize2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DeviceCompatibilityReport } from '../ar/arCapabilities';
import { tryEnterFullscreenAndLockLandscape } from '../ar/cameraController';
import { UNITY_PROJECT_SCRIPTS } from '../data/unityProjectData';
import { getPerformanceRank, MODE_CONFIGS } from '../game/rules';
import { HudSnapshot } from '../three/RealityStrikeEngine';

export interface UserSettings {
  volume: number;
  hapticsEnabled: boolean;
  preferRealAr: boolean;
  aimSensitivity: number;
}

export const PauseModal: React.FC<{
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}> = ({ hud, onResume, onRestart, onOpenSettings, onQuitToTitle }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080A0F]/86 p-3 sm:p-4 safe-area-hud">
    <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0d121d] border border-slate-700 rounded-xl p-4 lg:p-6 grid grid-cols-12 gap-4 lg:gap-5 items-center">
      <div className="col-span-5 space-y-3 border-r border-slate-800 pr-4">
        <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#00D9FF]">
          {MODE_CONFIGS[hud.mode].name}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wide">
          MISSION PAUSED
        </h2>
        <p className="text-xs text-[#9AA3B2] leading-relaxed">
          AR session suspended. Resume engagement or adjust tactical optics.
        </p>
        <div className="pt-2 grid grid-cols-2 gap-2 text-xs">
          <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-2.5">
            <div className="text-[#9AA3B2] text-[10px]">Score</div>
            <div className="font-mono-tabular font-bold text-white">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-2.5">
            <div className="text-[#9AA3B2] text-[10px]">Accuracy</div>
            <div className="font-mono-tabular font-bold text-[#00D9FF]">
              {hud.accuracy}%
            </div>
          </div>
        </div>
      </div>

      <div className="col-span-7 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="col-span-2 py-3 rounded-lg bg-[#00D9FF] hover:bg-[#33e1ff] text-[#080A0F] font-display font-bold tracking-wider uppercase text-sm transition-colors cursor-pointer"
        >
          Resume Combat
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors cursor-pointer"
        >
          Restart
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors cursor-pointer"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={onQuitToTitle}
          className="col-span-2 py-2.5 rounded-lg bg-transparent hover:bg-slate-800/70 border border-slate-700 text-[#9AA3B2] hover:text-white font-medium text-sm transition-colors cursor-pointer"
        >
          Exit to Main Menu
        </button>
      </div>
    </div>
  </div>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onQuitToTitle: () => void;
}> = ({ hud, onPlayAgain, onQuitToTitle }) => {
  const rank = getPerformanceRank(hud.score, hud.accuracy);
  const modeName = MODE_CONFIGS[hud.mode].name;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080A0F]/88 p-3 sm:p-4 safe-area-hud">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#0d121d] border border-slate-700 rounded-xl p-4 lg:p-6 grid grid-cols-12 gap-4 lg:gap-5 items-center">
        {/* Left Outcome & Rank */}
        <div className="col-span-5 flex flex-col justify-between h-full border-r border-slate-800 pr-5">
          <div>
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#00D9FF]">
              {modeName} · Match Results
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 leading-tight">
              {hud.victory ? 'OPERATION COMPLETE' : 'SHIELDS DEPLETED'}
            </h2>
          </div>

          <div className="my-4 bg-[#080A0F] border border-[#00D9FF]/40 rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#9AA3B2]">Performance Rank</div>
              <div className="text-xs font-mono-tabular text-[#00D9FF] mt-0.5">
                {hud.shotsHit} Direct Hits
              </div>
            </div>
            <div className="font-display text-4xl font-bold text-white">{rank}</div>
          </div>
        </div>

        {/* Right Stats & Actions */}
        <div className="col-span-7 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-3">
              <div className="text-xs text-[#9AA3B2]">Final Score</div>
              <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-3">
              <div className="text-xs text-[#9AA3B2]">Best Score</div>
              <div className="font-mono-tabular text-xl font-bold text-[#00D9FF] mt-0.5">
                {hud.bestScore.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-3">
              <div className="text-xs text-[#9AA3B2]">Accuracy</div>
              <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
                {hud.accuracy}%
              </div>
            </div>
            <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-3">
              <div className="text-xs text-[#9AA3B2]">
                {hud.mode === 'survival' ? 'Wave Reached' : 'Shots Fired'}
              </div>
              <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
                {hud.mode === 'survival' ? `Wave ${hud.wave}` : hud.shotsFired}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 py-3 rounded-lg bg-[#FF3B5C] hover:bg-[#ff5270] text-white font-display font-bold tracking-wider uppercase text-sm transition-colors cursor-pointer"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
  onClose: () => void;
}> = ({ settings, onChange, onClose }) => {
  const [lockMsg, setLockMsg] = useState<string | null>(null);

  const handleFullscreenLock = async () => {
    const res = await tryEnterFullscreenAndLockLandscape();
    setLockMsg(res.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0F]/86 p-3 sm:p-4 safe-area-hud">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0d121d] border border-slate-700 rounded-xl p-4 lg:p-6">
        <div className="flex items-center justify-between mb-3 lg:mb-4">
          <h2 className="font-display text-xl font-bold text-white">Tactical Settings</h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="p-2 rounded-lg text-[#9AA3B2] hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs sm:text-sm mb-1.5">
                <label htmlFor="volume-slider" className="text-slate-200 font-medium">
                  Audio Volume
                </label>
                <span className="font-mono-tabular text-[#00D9FF]">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                id="volume-slider"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.volume}
                onChange={(e) =>
                  onChange({ ...settings, volume: parseFloat(e.target.value) })
                }
                className="w-full accent-[#00D9FF]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs sm:text-sm mb-1.5">
                <label htmlFor="sens-slider" className="text-slate-200 font-medium">
                  Aim Sensitivity
                </label>
                <span className="font-mono-tabular text-[#00D9FF]">
                  {settings.aimSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                id="sens-slider"
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.aimSensitivity}
                onChange={(e) =>
                  onChange({ ...settings, aimSensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-[#00D9FF]"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <div>
                <div className="text-xs sm:text-sm font-medium text-slate-200">
                  Auto WebXR / Live Camera
                </div>
                <div className="text-[11px] text-[#9AA3B2]">
                  Enable real ARCore / rear camera on mobile
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.preferRealAr}
                onChange={(e) =>
                  onChange({ ...settings, preferRealAr: e.target.checked })
                }
                className="w-4 h-4 accent-[#00D9FF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <div>
                <div className="text-xs sm:text-sm font-medium text-slate-200">
                  Haptic Feedback
                </div>
                <div className="text-[11px] text-[#9AA3B2]">
                  Vibrate device on blaster shots and hits
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.hapticsEnabled}
                onChange={(e) =>
                  onChange({ ...settings, hapticsEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#00D9FF]"
              />
            </label>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleFullscreenLock}
                className="w-full py-2 px-3 rounded-lg bg-[#080A0F] hover:bg-[#131b2b] border border-slate-700 text-xs text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#00D9FF]" />
                <span>Fullscreen &amp; Lock Landscape</span>
              </button>
              {lockMsg && (
                <p className="mt-1.5 text-[11px] text-[#9AA3B2]">{lockMsg}</p>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-5 py-2.5 rounded-lg bg-[#00D9FF] hover:bg-[#33e1ff] text-[#080A0F] font-display font-bold uppercase tracking-wider text-sm transition-colors cursor-pointer"
        >
          Save &amp; Close
        </button>
      </div>
    </div>
  );
};

export const CompatibilityModal: React.FC<{
  report: DeviceCompatibilityReport | null;
  loading: boolean;
  onClose: () => void;
}> = ({ report, loading, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0F]/86 p-3 sm:p-4 safe-area-hud">
    <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0d121d] border border-slate-700 rounded-xl p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3 lg:mb-4">
        <h2 className="font-display text-xl font-bold text-white">
          Device AR Compatibility
        </h2>
        <button
          type="button"
          aria-label="Close Compatibility"
          onClick={onClose}
          className="p-2 rounded-lg text-[#9AA3B2] hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {loading || !report ? (
        <div className="py-8 text-center text-sm text-[#9AA3B2]">
          Probing hardware sensors, WebXR, and camera capabilities...
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'WebXR (ARCore)', ok: report.webXrSupported },
              { label: 'Rear Camera API', ok: report.cameraApiAvailable },
              { label: 'Gyroscope', ok: report.motionSensorsAvailable },
              { label: 'WebGL2 3D', ok: report.webgl2Supported },
              { label: 'Haptics', ok: report.hapticsSupported },
              {
                label: 'Active Profile',
                ok: true,
                value:
                  report.recommendedMode === 'webxr'
                    ? 'WebXR ARCore'
                    : report.recommendedMode === 'camera_gyro'
                    ? 'Camera + Gyro'
                    : '3D Desktop Range',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-[#080A0F] border border-slate-800 rounded-lg px-3 py-2 flex flex-col justify-between gap-1"
              >
                <span className="text-[11px] text-[#9AA3B2]">{item.label}</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold ${
                    item.ok ? 'text-[#00D9FF]' : 'text-amber-400'
                  }`}
                >
                  {item.ok ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>{item.value ?? (item.ok ? 'Supported' : 'Unavailable')}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="bg-[#080A0F] border border-slate-800 rounded-lg p-3 text-xs text-slate-300 space-y-1">
            <div className="text-[#9AA3B2]">
              GPU:{' '}
              <span className="text-slate-200 font-mono-tabular">{report.gpuRenderer}</span>
            </div>
            {report.notes.map((n, i) => (
              <p key={i} className="leading-relaxed text-slate-300">
                {n}
              </p>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full mt-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors cursor-pointer"
      >
        Close
      </button>
    </div>
  </div>
);

export const UnitySourceModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const activeFile = UNITY_PROJECT_SCRIPTS[selectedIdx];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0F]/88 p-4 safe-area-hud">
      <div className="w-full max-w-4xl h-[86vh] flex flex-col bg-[#0d121d] border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Unity 6 + ARCore C# Project Architecture
            </h2>
            <p className="text-xs text-[#9AA3B2]">
              Native Android AR Foundation scripts saved in /unity/Assets/Scripts/
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Unity Source"
            onClick={onClose}
            className="p-2 rounded-lg text-[#9AA3B2] hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-row">
          <div className="w-56 border-r border-slate-800 p-2.5 space-y-1 overflow-y-auto shrink-0">
            {UNITY_PROJECT_SCRIPTS.map((file, idx) => (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                  idx === selectedIdx
                    ? 'bg-[#15243c] text-[#00D9FF] border border-[#00D9FF]/40'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <div className="font-mono-tabular font-semibold truncate">
                  {file.path.split('/').pop()}
                </div>
                <div className="text-[11px] text-[#9AA3B2]">{file.folder}</div>
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-0 flex flex-col bg-[#080A0F]">
            <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono-tabular text-xs text-[#00D9FF] truncate">
                  {activeFile.path}
                </div>
                <div className="text-[11px] text-[#9AA3B2] truncate">{activeFile.summary}</div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 shrink-0 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#00D9FF]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copied' : 'Copy C#'}</span>
              </button>
            </div>
            <pre className="flex-1 p-4 overflow-auto text-xs font-mono-tabular text-slate-200 leading-relaxed">
              <code>{activeFile.code}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
