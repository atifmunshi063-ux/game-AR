import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceCompatibilityReport, probeDeviceCompatibility } from './ar/arCapabilities';
import { soundEngine } from './audio/soundEngine';
import { GameHUD } from './components/GameHUD';
import {
  CompatibilityModal,
  GameOverModal,
  PauseModal,
  SettingsModal,
  UnitySourceModal,
  UserSettings,
} from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { GameMode } from './game/rules';
import {
  FloatingDamageEvent,
  HudSnapshot,
  RealityStrikeEngine,
} from './three/RealityStrikeEngine';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'survival',
  trackingMode: 'desktop_3d',
  trackingStatus: 'tracking',
  score: 0,
  bestScore: 0,
  combo: 0,
  multiplier: 1,
  health: 100,
  maxHealth: 100,
  ammo: 12,
  maxAmmo: 12,
  unlimitedAmmo: false,
  isReloading: false,
  reloadProgress: 1,
  wave: 1,
  waveKills: 0,
  waveTargetKills: 5,
  timeRemainingSec: null,
  targetsRemaining: 0,
  shotsFired: 0,
  shotsHit: 0,
  accuracy: 0,
  victory: false,
  crosshairLocked: false,
};

function readBestScores(): Record<GameMode, number> {
  try {
    const raw = localStorage.getItem('reality_strike_best_scores_v1');
    if (!raw) return { training: 0, survival: 0, time_attack: 0 };
    const parsed = JSON.parse(raw) as Partial<Record<GameMode, number>>;
    return {
      training: Number(parsed.training) || 0,
      survival: Number(parsed.survival) || 0,
      time_attack: Number(parsed.time_attack) || 0,
    };
  } catch {
    return { training: 0, survival: 0, time_attack: 0 };
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<RealityStrikeEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedMode, setSelectedMode] = useState<GameMode>('survival');
  const [bestScores, setBestScores] = useState<Record<GameMode, number>>(readBestScores);

  const [damagePopups, setDamagePopups] = useState<FloatingDamageEvent[]>([]);
  const [hitMarkerState, setHitMarkerState] = useState({ active: false, isKill: false, key: 0 });
  const [warningBanner, setWarningBanner] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({
    volume: 0.7,
    hapticsEnabled: true,
    preferRealAr: true,
    aimSensitivity: 1.0,
  });

  const [activeModal, setActiveModal] = useState<
    'none' | 'settings' | 'compatibility' | 'unity'
  >('none');
  const [compatReport, setCompatReport] = useState<DeviceCompatibilityReport | null>(null);
  const [compatLoading, setCompatLoading] = useState(false);

  const handleDamagePopup = useCallback((popup: FloatingDamageEvent) => {
    setDamagePopups((prev) => [...prev.slice(-7), popup]);
    window.setTimeout(() => {
      setDamagePopups((prev) => prev.filter((item) => item.id !== popup.id));
    }, 750);
  }, []);

  const handleHitMarker = useCallback((isKill: boolean) => {
    setHitMarkerState((prev) => ({ active: true, isKill, key: prev.key + 1 }));
    window.setTimeout(() => {
      setHitMarkerState((prev) => ({ ...prev, active: false }));
    }, 180);
  }, []);

  // Initialize Three.js WebGL / AR Engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    const videoEl = videoRef.current;
    if (!mountEl || !videoEl) return;

    document.body.dataset.state = 'title';
    const engine = new RealityStrikeEngine(mountEl, videoEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        if (snapshot.phase === 'gameover' || snapshot.phase === 'title') {
          setBestScores(readBestScores());
        }
      },
      onDamagePopup: handleDamagePopup,
      onHitMarker: handleHitMarker,
      onWarningBanner: setWarningBanner,
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requested = params.get('mode') as GameMode | null;
      const modeToRun: GameMode =
        requested && ['training', 'survival', 'time_attack'].includes(requested)
          ? requested
          : 'survival';
      setSelectedMode(modeToRun);
      engine.startGame(modeToRun);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleDamagePopup, handleHitMarker]);

  // Sync settings to engine and audio synthesizer
  useEffect(() => {
    soundEngine.setMuted(muted);
    soundEngine.setVolume(settings.volume);
    engineRef.current?.setSettings({
      preferRealAr: settings.preferRealAr,
      hapticsEnabled: settings.hapticsEnabled,
      aimSensitivity: settings.aimSensitivity,
    });
  }, [muted, settings]);

  const handleStart = useCallback(
    (mode: GameMode) => {
      soundEngine.unlock();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setActiveModal('none');
      setSelectedMode(mode);
      engineRef.current?.startGame(mode);
    },
    []
  );

  // Title Enter/Space shortcut + M mute shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.phase === 'title' && activeModal === 'none') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStart(selectedMode);
        }
      } else if (hud.phase === 'playing' && e.code === 'KeyM') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, activeModal, selectedMode, handleStart]);

  const handleOpenCompatibility = async () => {
    setActiveModal('compatibility');
    setCompatLoading(true);
    const report = await probeDeviceCompatibility();
    setCompatReport(report);
    setCompatLoading(false);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060b14]">
      {/* Live Rear Camera Passthrough Feed (visible beneath transparent WebGL canvas when active) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`fixed inset-0 w-full h-full object-cover z-0 pointer-events-none ${
          hud.trackingMode === 'camera_gyro' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Isolated Three.js WebGL Viewport Mount */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full z-10"
      />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen
          selectedMode={selectedMode}
          bestScores={bestScores}
          onSelectMode={setSelectedMode}
          onStart={handleStart}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenCompatibility={handleOpenCompatibility}
          onOpenUnitySource={() => setActiveModal('unity')}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.phase === 'playing' && (
        <GameHUD
          hud={hud}
          muted={muted}
          damagePopups={damagePopups}
          hitMarkerState={hitMarkerState}
          warningBanner={warningBanner}
          onFire={() => engineRef.current?.fireAtCenter()}
          onReload={() => engineRef.current?.triggerReload()}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleMute={() => setMuted((m) => !m)}
          onRequestLiveCamera={() => {
            engineRef.current?.enableLiveCameraManually();
          }}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <PauseModal
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => handleStart(hud.mode)}
          onQuitToTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Victory / Game Over Modal */}
      {hud.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          onPlayAgain={() => handleStart(hud.mode)}
          onQuitToTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Settings / Compatibility / Unity Source Modals */}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'compatibility' && (
        <CompatibilityModal
          report={compatReport}
          loading={compatLoading}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'unity' && (
        <UnitySourceModal onClose={() => setActiveModal('none')} />
      )}
    </div>
  );
}
