import React, { useState } from 'react';
import { Check, Copy, X, ShieldCheck, AlertTriangle } from 'lucide-react';
import { DeviceCompatibilityReport } from '../ar/arCapabilities';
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
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}> = ({ onResume, onRestart, onQuitToTitle }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/82 p-4">
    <div className="w-full max-w-sm bg-[#0c1424] border border-slate-700 rounded-xl p-6 text-center">
      <h2 className="font-display text-2xl font-bold text-white tracking-wide">
        MISSION PAUSED
      </h2>
      <p className="text-sm text-slate-400 mt-1 mb-6">
        Simulation suspended. Ready to re-engage targets.
      </p>
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-display font-semibold tracking-wider uppercase text-sm transition-colors cursor-pointer"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
        >
          Restart Mission
        </button>
        <button
          type="button"
          onClick={onQuitToTitle}
          className="w-full py-3 rounded-lg bg-transparent hover:bg-slate-800/70 border border-slate-700 text-slate-300 font-medium text-sm transition-colors cursor-pointer"
        >
          Main Menu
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/85 p-4">
      <div className="w-full max-w-md bg-[#0c1424] border border-slate-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-cyan-400">
              {modeName}
            </div>
            <h2 className="font-display text-3xl font-bold text-white mt-0.5">
              {hud.victory ? 'OPERATION COMPLETE' : 'SHIELDS DEPLETED'}
            </h2>
          </div>
          <div className="w-14 h-14 rounded-lg bg-[#132038] border border-cyan-500/40 flex flex-col items-center justify-center">
            <span className="text-[10px] text-slate-400 uppercase">Rank</span>
            <span className="font-display text-2xl font-bold text-cyan-300">{rank}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-[#080f1c] border border-slate-800 rounded-lg p-3">
            <div className="text-xs text-slate-400">Final Score</div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#080f1c] border border-slate-800 rounded-lg p-3">
            <div className="text-xs text-slate-400">Best Score</div>
            <div className="font-mono-tabular text-xl font-bold text-cyan-300 mt-0.5">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#080f1c] border border-slate-800 rounded-lg p-3">
            <div className="text-xs text-slate-400">Accuracy</div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
              {hud.accuracy}%
            </div>
          </div>
          <div className="bg-[#080f1c] border border-slate-800 rounded-lg p-3">
            <div className="text-xs text-slate-400">
              {hud.mode === 'survival' ? 'Wave Reached' : 'Direct Hits'}
            </div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
              {hud.mode === 'survival' ? `Wave ${hud.wave}` : hud.shotsHit}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 py-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-display font-bold tracking-wider uppercase text-sm transition-colors cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-colors cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
  onClose: () => void;
}> = ({ settings, onChange, onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/82 p-4">
    <div className="w-full max-w-md bg-[#0c1424] border border-slate-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-display text-xl font-bold text-white">Tactical Settings</h2>
        <button
          type="button"
          aria-label="Close Settings"
          onClick={onClose}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-5">
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="volume-slider" className="text-slate-200 font-medium">
              Audio Volume
            </label>
            <span className="font-mono-tabular text-cyan-300">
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
            onChange={(e) => onChange({ ...settings, volume: parseFloat(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="sens-slider" className="text-slate-200 font-medium">
              Aim Sensitivity
            </label>
            <span className="font-mono-tabular text-cyan-300">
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
            className="w-full accent-cyan-400"
          />
        </div>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-slate-200">
              Auto-Enable WebXR / Live Camera
            </div>
            <div className="text-xs text-slate-400">
              Activates real ARCore / rear camera passthrough on supported mobile devices
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.preferRealAr}
            onChange={(e) => onChange({ ...settings, preferRealAr: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </label>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-slate-200">Haptic Feedback</div>
            <div className="text-xs text-slate-400">
              Vibrate mobile device on blaster shots and drone impacts
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.hapticsEnabled}
            onChange={(e) => onChange({ ...settings, hapticsEnabled: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full mt-6 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm transition-colors cursor-pointer"
      >
        Save & Close
      </button>
    </div>
  </div>
);

export const CompatibilityModal: React.FC<{
  report: DeviceCompatibilityReport | null;
  loading: boolean;
  onClose: () => void;
}> = ({ report, loading, onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/82 p-4">
    <div className="w-full max-w-lg bg-[#0c1424] border border-slate-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-xl font-bold text-white">
          Device AR Compatibility
        </h2>
        <button
          type="button"
          aria-label="Close Compatibility"
          onClick={onClose}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {loading || !report ? (
        <div className="py-10 text-center text-sm text-slate-400">
          Probing hardware sensors, WebXR, and camera capabilities...
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { label: 'WebXR (ARCore 6DoF)', ok: report.webXrSupported },
              { label: 'Rear Camera API', ok: report.cameraApiAvailable },
              { label: 'Gyroscope / Motion', ok: report.motionSensorsAvailable },
              { label: 'WebGL2 3D Renderer', ok: report.webgl2Supported },
              { label: 'Vibration Haptics', ok: report.hapticsSupported },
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
                className="bg-[#080f1c] border border-slate-800 rounded-lg px-3.5 py-2.5 flex items-center justify-between"
              >
                <span className="text-xs text-slate-300">{item.label}</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold ${
                    item.ok ? 'text-cyan-300' : 'text-amber-400'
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

          <div className="bg-[#080f1c] border border-slate-800 rounded-lg p-3.5 text-xs text-slate-300 space-y-1.5">
            <div className="text-slate-400 font-medium">
              GPU: <span className="text-slate-200 font-mono-tabular">{report.gpuRenderer}</span>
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
        className="w-full mt-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors cursor-pointer"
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/85 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0c1424] border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Unity 6 + ARCore C# Project Architecture
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Native Android AR Foundation scripts also saved in /unity/Assets/Scripts/
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Unity Source"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          <div className="md:w-64 border-b md:border-b-0 md:border-r border-slate-800 p-3 space-y-1 overflow-y-auto shrink-0">
            {UNITY_PROJECT_SCRIPTS.map((file, idx) => (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                  idx === selectedIdx
                    ? 'bg-[#15243c] text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <div className="font-mono-tabular font-semibold truncate">
                  {file.path.split('/').pop()}
                </div>
                <div className="text-[11px] text-slate-400">{file.folder}</div>
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-0 flex flex-col bg-[#070c16]">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono-tabular text-xs text-cyan-300 truncate">
                  {activeFile.path}
                </div>
                <div className="text-xs text-slate-400 truncate">{activeFile.summary}</div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-cyan-400" /> : <Copy className="w-3.5 h-3.5" />}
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
