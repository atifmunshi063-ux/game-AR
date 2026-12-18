import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceCompatibilityReport, probeDeviceCompatibility } from './ar/arCapabilities';
import { tryEnterFullscreenAndLockLandscape } from './ar/cameraController';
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
import { LoadingTransition } from './components/LoadingTransition';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import {
  LobbyPlayer,
  MultiplayerScreens,
  MultiplayerView,
} from './components/MultiplayerScreens';
import { RotateDeviceOverlay } from './components/RotateDeviceOverlay';
import { TitleScreen } from './components/TitleScreen';
import { GameMode, isLandscapeViewport } from './game/rules';
import {
  FloatingDamageEvent,
  HudSnapshot,
  RealityStrikeEngine,
} from './three/RealityStrikeEngine';

type MenuRoute =
  | 'main'
  | 'mode_select'
  | 'mp_home'
  | 'mp_create'
  | 'mp_join'
  | 'mp_lobby';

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
  targetDistanceMeters: null,
  elapsedSec: 0,
};

const PROFILE_STORAGE_KEY = 'reality_strike_profile_v1';

interface OperatorProfile {
  username: string;
  totalXp: number;
  currency: number;
}

function readProfile(): OperatorProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { username: 'Vanguard_01', totalXp: 13450, currency: 2450 };
    const parsed = JSON.parse(raw) as Partial<OperatorProfile>;
    return {
      username: parsed.username || 'Vanguard_01',
      totalXp: Number(parsed.totalXp) || 13450,
      currency: Number(parsed.currency) || 2450,
    };
  } catch {
    return { username: 'Vanguard_01', totalXp: 13450, currency: 2450 };
  }
}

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
  const lastPhaseRef = useRef<HudSnapshot['phase']>('title');

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedMode, setSelectedMode] = useState<GameMode>('survival');
  const [menuRoute, setMenuRoute] = useState<MenuRoute>('main');
  const [squadPlayers, setSquadPlayers] = useState<LobbyPlayer[]>([]);
  const [bestScores, setBestScores] = useState<Record<GameMode, number>>(readBestScores);
  const [profile, setProfile] = useState<OperatorProfile>(readProfile);

  const [isLoadingMatch, setIsLoadingMatch] = useState(false);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !isLandscapeViewport(window.innerWidth, window.innerHeight)
      : false
  );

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

  // Global portrait detection & automatic restoration on landscape return
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(!isLandscapeViewport(window.innerWidth, window.innerHeight));
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    window.screen?.orientation?.addEventListener('change', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      window.screen?.orientation?.removeEventListener('change', checkOrientation);
    };
  }, []);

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
        if (snapshot.phase === 'gameover' && lastPhaseRef.current !== 'gameover') {
          setBestScores(readBestScores());
          if (snapshot.score > 0) {
            setProfile((prev) => {
              const gainedXp = Math.max(50, Math.round(snapshot.score * 0.2));
              const gainedCredits = Math.max(25, Math.round(snapshot.score * 0.08));
              const next: OperatorProfile = {
                ...prev,
                totalXp: prev.totalXp + gainedXp,
                currency: prev.currency + gainedCredits,
              };
              try {
                localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
              } catch {
                // Ignore storage failures
              }
              return next;
            });
          }
        } else if (snapshot.phase === 'title') {
          setBestScores(readBestScores());
        }
        lastPhaseRef.current = snapshot.phase;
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

  useEffect(() => {
    soundEngine.setMuted(muted);
    soundEngine.setVolume(settings.volume);
    engineRef.current?.setSettings({
      preferRealAr: settings.preferRealAr,
      hapticsEnabled: settings.hapticsEnabled,
      aimSensitivity: settings.aimSensitivity,
    });
  }, [muted, settings]);

  const launchMatch = useCallback(
    (mode: GameMode, teammates: LobbyPlayer[] = []) => {
      soundEngine.unlock();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setActiveModal('none');
      setSelectedMode(mode);
      setSquadPlayers(teammates);
      setIsLoadingMatch(true);

      // Opportunistically request landscape lock on mobile browsers that support it
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        tryEnterFullscreenAndLockLandscape().catch(() => {});
      }

      window.setTimeout(() => {
        setIsLoadingMatch(false);
        engineRef.current?.startGame(mode);
      }, 420);
    },
    []
  );

  // Keyboard shortcuts across title/mode-select/playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.phase === 'title' && activeModal === 'none' && !isLoadingMatch) {
        if (e.code === 'Enter' || e.code === 'Space') {
          if (menuRoute === 'main') {
            e.preventDefault();
            setMenuRoute('mode_select');
          } else if (menuRoute === 'mode_select') {
            e.preventDefault();
            launchMatch(selectedMode);
          }
        }
      } else if (hud.phase === 'playing' && e.code === 'KeyM') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, activeModal, isLoadingMatch, menuRoute, selectedMode, launchMatch]);

  const handleOpenCompatibility = async () => {
    setActiveModal('compatibility');
    setCompatLoading(true);
    const report = await probeDeviceCompatibility();
    setCompatReport(report);
    setCompatLoading(false);
  };

  const mpViewMap: Record<string, MultiplayerView> = {
    mp_home: 'home',
    mp_create: 'create',
    mp_join: 'join',
    mp_lobby: 'lobby',
  };

  const playerLevel = Math.floor(profile.totalXp / 1000) + 1;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#080A0F]">
      {/* Live Rear Camera Passthrough Feed */}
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

      {/* Landscape Title / Mode Selection / Multiplayer Screens */}
      {hud.phase === 'title' && !isLoadingMatch && (
        <>
          {menuRoute === 'main' && (
            <TitleScreen
              username={profile.username}
              totalXp={profile.totalXp}
              currency={profile.currency}
              onPlayClick={() => setMenuRoute('mode_select')}
              onMultiplayerClick={() => setMenuRoute('mp_home')}
              onTrainingClick={() => launchMatch('training')}
              onSettingsClick={() => setActiveModal('settings')}
              onCompatibilityClick={handleOpenCompatibility}
              onUnitySourceClick={() => setActiveModal('unity')}
            />
          )}

          {menuRoute === 'mode_select' && (
            <ModeSelectScreen
              selectedMode={selectedMode}
              bestScores={bestScores}
              onSelectMode={setSelectedMode}
              onLaunch={(m) => launchMatch(m)}
              onBack={() => setMenuRoute('main')}
            />
          )}

          {menuRoute in mpViewMap && (
            <MultiplayerScreens
              view={mpViewMap[menuRoute]}
              username={profile.username}
              playerLevel={playerLevel}
              onChangeView={(nextView) => {
                const routeMap: Record<MultiplayerView, MenuRoute> = {
                  home: 'mp_home',
                  create: 'mp_create',
                  join: 'mp_join',
                  lobby: 'mp_lobby',
                };
                setMenuRoute(routeMap[nextView]);
              }}
              onBackToMenu={() => setMenuRoute('main')}
              onStartSquadMatch={(mode, teammates) => launchMatch(mode, teammates)}
            />
          )}
        </>
      )}

      {/* Loading / Calibration Transition Screen */}
      {isLoadingMatch && (
        <LoadingTransition
          mode={selectedMode}
          isSquadMatch={squadPlayers.length > 0}
        />
      )}

      {/* Active Landscape AR Gameplay HUD */}
      {hud.phase === 'playing' && !isLoadingMatch && (
        <GameHUD
          hud={hud}
          muted={muted}
          squadPlayers={squadPlayers}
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
          onJoystickMove={(nx, ny) => {
            engineRef.current?.setJoystickInput(nx, ny);
          }}
        />
      )}

      {/* Pause Modal (Landscape) */}
      {hud.phase === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => launchMatch(hud.mode, squadPlayers)}
          onOpenSettings={() => setActiveModal('settings')}
          onQuitToTitle={() => {
            setSquadPlayers([]);
            setMenuRoute('main');
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Match Results Modal (Landscape) */}
      {hud.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          onPlayAgain={() => launchMatch(hud.mode, squadPlayers)}
          onQuitToTitle={() => {
            setSquadPlayers([]);
            setMenuRoute('main');
            engineRef.current?.returnToTitle();
          }}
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

      {/* Dedicated Portrait Guard Overlay (ROTATE YOUR DEVICE) */}
      {isPortrait && <RotateDeviceOverlay />}
    </div>
  );
}
