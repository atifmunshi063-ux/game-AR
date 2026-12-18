import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Play,
  Plus,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GameMode,
  generateRoomCode,
  isValidRoomCode,
  MODE_CONFIGS,
  normalizeRoomCode,
} from '../game/rules';

export type MultiplayerView = 'home' | 'create' | 'join' | 'lobby';

export interface LobbyPlayer {
  id: string;
  username: string;
  level: number;
  avatarUrl: string;
  isHost: boolean;
  isReady: boolean;
  isLocal?: boolean;
}

export interface RoomListing {
  code: string;
  name: string;
  mode: GameMode;
  players: number;
  maxPlayers: number;
  hostName: string;
}

const AVATAR_URL = '/src/assets/images/operator_avatar_1797581227108.jpg';

const SAMPLE_ROOMS: RoomListing[] = [
  {
    code: 'RS7492',
    name: 'Apex Vanguard Alpha',
    mode: 'survival',
    players: 3,
    maxPlayers: 4,
    hostName: 'Kestrel_99',
  },
  {
    code: 'NX2048',
    name: 'Blitz Calibration',
    mode: 'time_attack',
    players: 2,
    maxPlayers: 4,
    hostName: 'NovaStrike',
  },
  {
    code: 'VR9183',
    name: 'Drone Range Squad',
    mode: 'training',
    players: 1,
    maxPlayers: 4,
    hostName: 'Spectre_X',
  },
];

interface MultiplayerScreensProps {
  view: MultiplayerView;
  username: string;
  playerLevel: number;
  onChangeView: (view: MultiplayerView) => void;
  onBackToMenu: () => void;
  onStartSquadMatch: (mode: GameMode, teammates: LobbyPlayer[]) => void;
}

export const MultiplayerScreens: React.FC<MultiplayerScreensProps> = ({
  view,
  username,
  playerLevel,
  onChangeView,
  onBackToMenu,
  onStartSquadMatch,
}) => {
  // Create Room state
  const [roomName, setRoomName] = useState(`${username}'s Strike Squad`);
  const [roomMode, setRoomMode] = useState<GameMode>('survival');
  const [privacy, setPrivacy] = useState<'public' | 'friends'>('public');

  // Join Room state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Active Lobby state
  const [activeRoomCode, setActiveRoomCode] = useState('RS7492');
  const [activeRoomName, setActiveRoomName] = useState('Vanguard Strike Room');
  const [activeRoomMode, setActiveRoomMode] = useState<GameMode>('survival');
  const [copiedCode, setCopiedCode] = useState(false);
  const [invitedNotice, setInvitedNotice] = useState(false);
  const [players, setPlayers] = useState<LobbyPlayer[]>([
    {
      id: 'local',
      username,
      level: playerLevel,
      avatarUrl: AVATAR_URL,
      isHost: true,
      isReady: true,
      isLocal: true,
    },
    {
      id: 'ally-1',
      username: 'Kestrel_99',
      level: 19,
      avatarUrl: AVATAR_URL,
      isHost: false,
      isReady: true,
    },
    {
      id: 'ally-2',
      username: 'NovaStrike',
      level: 11,
      avatarUrl: AVATAR_URL,
      isHost: false,
      isReady: true,
    },
    {
      id: 'ally-3',
      username: 'Spectre_X',
      level: 16,
      avatarUrl: AVATAR_URL,
      isHost: false,
      isReady: false,
    },
  ]);

  const enterCreatedLobby = (e: React.FormEvent) => {
    e.preventDefault();
    const newCode = generateRoomCode(Date.now() % 10000);
    setActiveRoomCode(newCode);
    setActiveRoomName(roomName.trim() || `${username}'s Squad`);
    setActiveRoomMode(roomMode);
    setPlayers((prev) =>
      prev.map((p, idx) => ({
        ...p,
        isHost: idx === 0,
        isReady: idx === 0 ? true : p.isReady,
      }))
    );
    onChangeView('lobby');
  };

  const enterJoinedLobby = (room: RoomListing) => {
    setActiveRoomCode(room.code);
    setActiveRoomName(room.name);
    setActiveRoomMode(room.mode);
    setPlayers([
      {
        id: 'host',
        username: room.hostName,
        level: 21,
        avatarUrl: AVATAR_URL,
        isHost: true,
        isReady: true,
      },
      {
        id: 'local',
        username,
        level: playerLevel,
        avatarUrl: AVATAR_URL,
        isHost: false,
        isReady: true,
        isLocal: true,
      },
      {
        id: 'ally-2',
        username: 'NovaStrike',
        level: 11,
        avatarUrl: AVATAR_URL,
        isHost: false,
        isReady: true,
      },
      {
        id: 'ally-3',
        username: 'Cipher_04',
        level: 9,
        avatarUrl: AVATAR_URL,
        isHost: false,
        isReady: false,
      },
    ]);
    onChangeView('lobby');
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeRoomCode(joinCodeInput);
    if (!isValidRoomCode(cleaned)) {
      setJoinError('Enter a valid 6-character room code (e.g. RS7492).');
      return;
    }
    setJoinError(null);
    const match = SAMPLE_ROOMS.find((r) => r.code === cleaned);
    enterJoinedLobby(
      match ?? {
        code: cleaned,
        name: `Squad Room ${cleaned}`,
        mode: 'survival',
        players: 2,
        maxPlayers: 4,
        hostName: 'SquadLead',
      }
    );
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeRoomCode);
    } catch {
      // Clipboard blocked in headless
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const handleInviteFriend = () => {
    setInvitedNotice(true);
    setTimeout(() => setInvitedNotice(false), 2000);
  };

  const toggleLocalReady = () => {
    setPlayers((prev) =>
      prev.map((p) => (p.isLocal ? { ...p, isReady: !p.isReady } : p))
    );
  };

  const readyCount = players.filter((p) => p.isReady).length;

  return (
    <div
      data-testid={`multiplayer-${view}`}
      className="fixed inset-0 z-20 flex flex-col justify-between bg-[#080A0F]/92 safe-area-hud px-5 sm:px-10 py-4 sm:py-5"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              view === 'home' ? onBackToMenu() : onChangeView('home')
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#101624] hover:bg-[#182236] border border-slate-700 text-xs sm:text-sm text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D9FF]" />
            <span>{view === 'home' ? 'Main Menu' : 'Multiplayer'}</span>
          </button>
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#00D9FF]">
              Squad Operations · Local Preview
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              {view === 'home'
                ? 'MULTIPLAYER COMMAND'
                : view === 'create'
                ? 'CREATE SQUAD ROOM'
                : view === 'join'
                ? 'JOIN SQUAD ROOM'
                : 'SQUAD LOBBY'}
            </h1>
          </div>
        </div>

        <div className="text-xs font-mono-tabular text-[#9AA3B2] hidden sm:block">
          4-Player Co-op AR Preview
        </div>
      </header>

      {/* BODY BY SUB-VIEW */}
      {view === 'home' && (
        <div className="grid grid-cols-3 gap-4 sm:gap-6 my-auto max-w-6xl w-full mx-auto">
          <div className="bg-[#0d121d] border border-slate-800 rounded-xl p-4 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono-tabular text-[#00D9FF] uppercase tracking-wider mb-1">
                Operator Status
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white">
                {username}
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-2 leading-relaxed">
                Form a 4-operator AR strike team to clear drone waves together in synchronized spatial sessions.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800 text-xs text-[#9AA3B2] font-mono-tabular">
              Level {playerLevel} · Squad Ready
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChangeView('create')}
            className="text-left bg-[#101829] hover:bg-[#152038] border border-[#00D9FF]/45 rounded-xl p-4 sm:p-6 flex flex-col justify-between transition-colors cursor-pointer min-h-[180px] sm:min-h-[220px]"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#00D9FF]/15 border border-[#00D9FF]/40 flex items-center justify-center mb-3">
                <Plus className="w-5 h-5 text-[#00D9FF]" />
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white">
                Create Room
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
                Configure operation mode, generate a 6-character invite code, and host your squad lobby.
              </p>
            </div>
            <span className="text-xs font-display font-bold uppercase tracking-wider text-[#00D9FF]">
              Host Squad →
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('join')}
            className="text-left bg-[#101829] hover:bg-[#152038] border border-[#FF3B5C]/45 rounded-xl p-4 sm:p-6 flex flex-col justify-between transition-colors cursor-pointer min-h-[180px] sm:min-h-[220px]"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#FF3B5C]/15 border border-[#FF3B5C]/40 flex items-center justify-center mb-3">
                <Search className="w-5 h-5 text-[#FF3B5C]" />
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white">
                Join Room
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
                Enter an operator room code or browse open squad lobbies ready for deployment.
              </p>
            </div>
            <span className="text-xs font-display font-bold uppercase tracking-wider text-[#FF3B5C]">
              Browse &amp; Enter →
            </span>
          </button>
        </div>
      )}

      {view === 'create' && (
        <form
          onSubmit={enterCreatedLobby}
          className="grid grid-cols-12 gap-4 sm:gap-6 my-auto max-w-5xl w-full mx-auto bg-[#0d121d] border border-slate-800 rounded-xl p-4 sm:p-6"
        >
          <div className="col-span-7 space-y-4">
            <div>
              <label
                htmlFor="room-name-input"
                className="block text-xs font-medium text-[#9AA3B2] mb-1.5"
              >
                Room Name
              </label>
              <input
                id="room-name-input"
                type="text"
                maxLength={32}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080A0F] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#9AA3B2] mb-1.5">
                Operation Mode
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['survival', 'time_attack', 'training'] as GameMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRoomMode(m)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      roomMode === m
                        ? 'bg-[#132036] border-[#00D9FF] text-white'
                        : 'bg-[#080A0F] border-slate-800 text-[#9AA3B2] hover:text-white'
                    }`}
                  >
                    {MODE_CONFIGS[m].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-[#9AA3B2]">Privacy:</span>
              {(['public', 'friends'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrivacy(p)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                    privacy === p
                      ? 'bg-[#132036] border-[#00D9FF] text-white'
                      : 'bg-[#080A0F] border-slate-800 text-[#9AA3B2]'
                  }`}
                >
                  {p === 'public' ? 'Open Squad' : 'Invite Only'}
                </button>
              ))}
            </div>
          </div>

          <div className="col-span-5 flex flex-col justify-between bg-[#080A0F] border border-slate-800 rounded-xl p-4">
            <div>
              <div className="text-xs font-mono-tabular text-[#00D9FF] uppercase">
                Lobby Summary
              </div>
              <div className="font-display text-lg font-bold text-white mt-1">
                {MODE_CONFIGS[roomMode].name}
              </div>
              <p className="text-xs text-[#9AA3B2] mt-1.5 leading-relaxed">
                {MODE_CONFIGS[roomMode].summary}
              </p>
              <div className="mt-3 text-xs font-mono-tabular text-slate-300">
                Squad Cap: 4 Operators · Landscape AR
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#FF3B5C] hover:bg-[#ff5270] text-white font-display font-bold uppercase tracking-wider text-sm transition-colors cursor-pointer"
            >
              Create Lobby
            </button>
          </div>
        </form>
      )}

      {view === 'join' && (
        <div className="grid grid-cols-12 gap-4 sm:gap-6 my-auto max-w-6xl w-full mx-auto">
          {/* Left: Room Code Entry */}
          <form
            onSubmit={handleJoinByCode}
            className="col-span-5 bg-[#0d121d] border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Join by Room Code
              </h2>
              <p className="text-xs text-[#9AA3B2] mt-1 mb-3">
                Enter the 6-character code shared by your squad host.
              </p>
              <label htmlFor="room-code-input" className="sr-only">
                Room Code
              </label>
              <input
                id="room-code-input"
                type="text"
                placeholder="RS7492"
                value={joinCodeInput}
                onChange={(e) => {
                  setJoinError(null);
                  setJoinCodeInput(normalizeRoomCode(e.target.value));
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080A0F] border border-slate-700 font-mono-tabular text-base tracking-[0.25em] text-white uppercase focus:outline-none focus:border-[#00D9FF]"
              />
              {joinError && (
                <p className="text-xs text-[#FF3B5C] mt-2">{joinError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full mt-4 py-2.5 rounded-lg bg-[#00D9FF] hover:bg-[#33e1ff] text-[#080A0F] font-display font-bold uppercase tracking-wider text-sm transition-colors cursor-pointer"
            >
              Join Squad
            </button>
          </form>

          {/* Right: Active Rooms List */}
          <div className="col-span-7 bg-[#0d121d] border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-white">
                Active Squad Rooms
              </h2>
              <span className="text-xs font-mono-tabular text-[#9AA3B2]">
                {SAMPLE_ROOMS.length} Open
              </span>
            </div>

            <div className="space-y-2">
              {SAMPLE_ROOMS.map((room) => (
                <div
                  key={room.code}
                  className="bg-[#080A0F] border border-slate-800 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white truncate">
                        {room.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#00D9FF]">
                        {room.code}
                      </span>
                    </div>
                    <div className="text-xs text-[#9AA3B2]">
                      {MODE_CONFIGS[room.mode].name} · Host {room.hostName}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-tabular text-xs text-slate-300">
                      {room.players}/{room.maxPlayers}
                    </span>
                    <button
                      type="button"
                      onClick={() => enterJoinedLobby(room)}
                      className="px-3.5 py-1.5 rounded-md bg-[#16233a] hover:bg-[#1e304f] border border-[#00D9FF]/40 text-xs font-semibold text-white cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {view === 'lobby' && (
        <div className="grid grid-cols-12 gap-3 sm:gap-5 my-auto max-w-6xl w-full mx-auto items-stretch">
          {/* LEFT SECTION: Room Info, Code, Copy, Mode */}
          <section className="col-span-3 bg-[#0d121d] border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#00D9FF]">
                Room Info
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white mt-0.5 truncate">
                {activeRoomName}
              </h2>

              <div className="mt-3 bg-[#080A0F] border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase text-[#9AA3B2]">Room Code</div>
                  <div className="font-mono-tabular text-base sm:text-lg font-bold tracking-widest text-[#00D9FF]">
                    {activeRoomCode}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Copy Room Code"
                  onClick={handleCopyCode}
                  className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-4 h-4 text-[#00D9FF]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-800">
              <div className="text-[10px] uppercase text-[#9AA3B2]">Game Mode</div>
              <div className="font-display text-sm font-semibold text-white mt-0.5">
                {MODE_CONFIGS[activeRoomMode].name}
              </div>
            </div>
          </section>

          {/* CENTER SECTION: Four Player Cards Side-by-Side */}
          <section
            aria-label="Squad Roster"
            className="col-span-6 grid grid-cols-4 gap-2 sm:gap-3"
          >
            {players.map((player) => (
              <div
                key={player.id}
                className={`rounded-xl border p-2.5 sm:p-3 flex flex-col justify-between bg-[#0d121d] ${
                  player.isReady ? 'border-[#00D9FF]/55' : 'border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="font-mono-tabular text-[10px] text-[#9AA3B2] whitespace-nowrap">
                      LVL {player.level}
                    </span>
                    {player.isHost && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold text-amber-300 whitespace-nowrap">
                        <Crown className="w-3 h-3" />
                        <span>HOST</span>
                      </span>
                    )}
                  </div>

                  <div className="aspect-square w-full rounded-lg overflow-hidden bg-[#080A0F] border border-slate-800 mb-2">
                    <img
                      src={player.avatarUrl}
                      alt={player.username}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
                    {player.username}
                  </div>
                </div>

                <div
                  className={`mt-2 pt-1.5 border-t border-slate-800 text-[10px] font-mono-tabular font-bold uppercase tracking-wider ${
                    player.isReady ? 'text-[#00D9FF]' : 'text-amber-400'
                  }`}
                >
                  {player.isReady ? 'READY' : 'PREPARING'}
                </div>
              </div>
            ))}
          </section>

          {/* RIGHT SECTION: Invite Friends, Player Count, Start Match */}
          <section className="col-span-3 bg-[#0d121d] border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#9AA3B2]">Squad Readiness</span>
                <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-bold text-white">
                  <Users className="w-3.5 h-3.5 text-[#00D9FF]" />
                  <span>{readyCount}/4 Ready</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleInviteFriend}
                className="w-full py-2.5 px-3 rounded-lg bg-[#131d30] hover:bg-[#192740] border border-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#00D9FF]" />
                <span>{invitedNotice ? 'Invite Link Copied' : 'Invite Friends'}</span>
              </button>

              <button
                type="button"
                onClick={toggleLocalReady}
                className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Toggle My Ready
              </button>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => onStartSquadMatch(activeRoomMode, players)}
              className="w-full py-3 rounded-lg bg-[#FF3B5C] hover:bg-[#ff5270] text-white font-display font-bold uppercase tracking-wider text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Match</span>
            </button>
          </section>
        </div>
      )}

      <footer className="flex items-center justify-between text-[11px] text-[#9AA3B2] shrink-0">
        <span>Squad lobby UI preview · Local client state</span>
        <span>Landscape orientation active</span>
      </footer>
    </div>
  );
};
