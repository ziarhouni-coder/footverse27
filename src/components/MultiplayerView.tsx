import React, { useEffect, useRef, useState } from 'react';
import { Play, Plus, RefreshCw, Send, Users, LogOut, Copy, Check, Keyboard, Zap, MicOff, UserX } from 'lucide-react';
import {
  BotDifficulty,
  ChatMessage,
  CompactSimSnapshot,
  MatchResult,
  PlayerInput,
  PublicUserTags,
  RoomSnapshot,
  RoomSummary,
  StadiumId,
  TeamSide,
} from '../shared/types';
import { getTeamById } from '../shared/teamsData';
import { ControlBindings, formatKeyCode } from '../game/controls';
import { getPublicTagsForUid } from '../lib/firebase';
import { TeamCrest } from './TeamCrest';
import { TeamPickerModal } from './TeamPicker';
import { ActiveMatchConfig, PitchView } from './PitchView';
import { PlayerTagBadges } from './PlayerTagBadges';

interface MultiplayerViewProps {
  controls: ControlBindings;
  controlsModalOpen?: boolean;
  onOpenControls: () => void;
  defaultDisplayName?: string;
  currentUid?: string;
  currentUserTags?: PublicUserTags | null;
}

export const MultiplayerView: React.FC<MultiplayerViewProps> = ({
  controls,
  controlsModalOpen,
  onOpenControls,
  defaultDisplayName,
  currentUid,
  currentUserTags,
}) => {
  const wsRef = useRef<WebSocket | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [connected, setConnected] = useState(false);
  const [clientId, setClientId] = useState<string>('');
  const [playerName, setPlayerName] = useState(() =>
    defaultDisplayName && defaultDisplayName !== 'Player'
      ? defaultDisplayName
      : `Player ${Math.floor(100 + Math.random() * 900)}`
  );
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [newRoomName, setNewRoomName] = useState('FootVerse 2v2 Lobby');
  const [errorMsg, setErrorMsg] = useState('');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [chatText, setChatText] = useState('');
  const [onlineSim, setOnlineSim] = useState<CompactSimSnapshot | null>(null);
  const [inOnlineMatch, setInOnlineMatch] = useState(false);
  const [lastResult, setLastResult] = useState<MatchResult | null>(null);
  const [teamPickerTarget, setTeamPickerTarget] = useState<'home' | 'away' | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [tagsByUid, setTagsByUid] = useState<Record<string, PublicUserTags | null>>({});
  const fetchedUidsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let socket: WebSocket | null = null;
    let alive = true;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (!alive) return;
      socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (!alive) return;
        setConnected(true);
        setErrorMsg('');
      };

      socket.onmessage = (ev) => {
        if (!alive) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        const type = String(msg.type ?? '');
        if (type === 'welcome') {
          setClientId(String(msg.clientId ?? ''));
          setRooms((msg.rooms as RoomSummary[]) ?? []);
        } else if (type === 'rooms:list') {
          setRooms((msg.rooms as RoomSummary[]) ?? []);
        } else if (type === 'room:joined') {
          setClientId(String(msg.clientId ?? clientId));
          const joinedRoom = msg.room as RoomSnapshot;
          setRoom(joinedRoom);
          setErrorMsg('');
          if (msg.sim) {
            setOnlineSim(msg.sim as CompactSimSnapshot);
            setInOnlineMatch(true);
          }
        } else if (type === 'room:left') {
          setRoom(null);
          setOnlineSim(null);
          setInOnlineMatch(false);
          setRooms((msg.rooms as RoomSummary[]) ?? []);
        } else if (type === 'room:state') {
          const updated = msg.room as RoomSnapshot;
          setRoom(updated);
          if (updated.status === 'lobby') {
            setInOnlineMatch(false);
          }
        } else if (type === 'chat:message') {
          const cm = msg.message as ChatMessage;
          setRoom((prev) => {
            if (!prev) return prev;
            if (prev.chat.some((m) => m.id === cm.id)) return prev;
            return { ...prev, chat: [...prev.chat, cm].slice(-50) };
          });
        } else if (type === 'match:started') {
          setRoom(msg.room as RoomSnapshot);
          setOnlineSim(msg.sim as CompactSimSnapshot);
          setLastResult(null);
          setInOnlineMatch(true);
        } else if (type === 'sim:tick') {
          setOnlineSim(msg.sim as CompactSimSnapshot);
        } else if (type === 'match:ended') {
          setRoom(msg.room as RoomSnapshot);
          setLastResult(msg.result as MatchResult);
          setInOnlineMatch(false);
          setOnlineSim(null);
        } else if (type === 'error') {
          setErrorMsg(String(msg.message ?? 'Connection error'));
        }
      };

      socket.onclose = () => {
        if (!alive) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    };

    connect();

    return () => {
      alive = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.chat.length]);

  useEffect(() => {
    if (!room) return;
    const missingUids = room.members
      .map((m) => m.uid)
      .filter((uid): uid is string => Boolean(uid && uid !== currentUid && !fetchedUidsRef.current.has(uid)));
    if (missingUids.length === 0) return;

    missingUids.forEach((uid) => fetchedUidsRef.current.add(uid));
    void Promise.all(
      missingUids.map(async (uid) => {
        try {
          const tags = await getPublicTagsForUid(uid);
          return [uid, tags] as const;
        } catch {
          return [uid, null] as const;
        }
      })
    ).then((entries) => {
      setTagsByUid((prev) => {
        const next = { ...prev };
        for (const [uid, tags] of entries) next[uid] = tags;
        return next;
      });
    });
  }, [room, currentUid]);

  const resolveMemberTags = (uid?: string): PublicUserTags | null => {
    if (!uid) return null;
    if (currentUid && uid === currentUid && currentUserTags) return currentUserTags;
    return tagsByUid[uid] ?? null;
  };

  const send = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const handleCreateRoom = () => {
    setErrorMsg('');
    send({
      type: 'room:create',
      name: newRoomName,
      playerName,
      uid: currentUid,
      settings: {
        stadiumId: 'classic',
        themeId: 'night_stadium',
        teamSize: 2,
        timeLimitSeconds: 180,
        scoreLimit: 5,
        homeTeamId: 'real_madrid',
        awayTeamId: 'barcelona',
        fillBots: true,
        botDifficulty: 'pro',
      },
    });
  };

  const handleJoinRoom = (code?: string) => {
    const clean = (code ?? joinCode).trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Enter a 4-letter room code.');
      return;
    }
    setErrorMsg('');
    send({ type: 'room:join', code: clean, playerName, uid: currentUid });
  };

  const handleQuickMatch = () => {
    setErrorMsg('');
    send({ type: 'room:quickMatch', playerName, uid: currentUid });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    send({ type: 'chat:send', text: chatText });
    setChatText('');
  };

  const copyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => undefined);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  // Fullscreen live server-authoritative online match!
  if (inOnlineMatch && room && onlineSim) {
    const me = room.members.find((m) => m.id === clientId);
    const matchCfg: ActiveMatchConfig = {
      mode: 'online',
      label: `Online Room ${room.code} · ${room.name}`,
      homeTeamId: room.settings.homeTeamId,
      awayTeamId: room.settings.awayTeamId,
      settings: {
        stadiumId: room.settings.stadiumId,
        themeId: room.settings.themeId,
        teamSize: room.settings.teamSize,
        timeLimitSeconds: room.settings.timeLimitSeconds,
        scoreLimit: room.settings.scoreLimit,
        difficulty: room.settings.botDifficulty,
        extraTimeGoldenGoal: true,
      },
      onlineClientId: clientId,
      onlineSnapshot: onlineSim,
      isOnlineHost: Boolean(me?.isHost),
      onSendOnlineInput: (input: PlayerInput) => send({ type: 'input:update', input }),
      onHostStopOnline: () => send({ type: 'room:stopMatch' }),
      controls,
      controlsModalOpen,
      onOpenControls,
      onExit: () => {
        send({ type: 'room:leave' });
        setInOnlineMatch(false);
        setRoom(null);
      },
    };
    return <PitchView config={matchCfg} />;
  }

  /* ==================== ACTIVE ROOM LOBBY ==================== */
  if (room) {
    const me = room.members.find((m) => m.id === clientId);
    const isHost = Boolean(me?.isHost);
    const homeTeam = getTeamById(room.settings.homeTeamId);
    const awayTeam = getTeamById(room.settings.awayTeamId);
    const homeMembers = room.members.filter((m) => m.side === 'home');
    const awayMembers = room.members.filter((m) => m.side === 'away');
    const specMembers = room.members.filter((m) => m.side === 'spectator');

    return (
      <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>Online Lobby</span>
              <span aria-hidden="true">·</span>
              <button
                onClick={copyCode}
                className="inline-flex items-center gap-1 font-mono font-bold text-[#1DB954] hover:underline cursor-pointer"
              >
                Code: {room.code}
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <h1 className="font-display text-4xl font-bold text-white mt-1">{room.name}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            {isHost ? (
              <button
                onClick={() => send({ type: 'room:startMatch' })}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-xl rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Match
              </button>
            ) : (
              <button
                onClick={() => send({ type: 'room:toggleReady' })}
                className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  me?.ready
                    ? 'bg-[#1DB954] text-[#052E16]'
                    : 'bg-white/10 hover:bg-white/15 text-white'
                }`}
              >
                {me?.ready ? 'Ready' : 'Mark Ready'}
              </button>
            )}
            <button
              onClick={() => send({ type: 'room:leave' })}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Leave
            </button>
          </div>
        </div>

        {lastResult && (
          <div className="mt-5 px-5 py-3 bg-[#141B23] border border-[#1DB954]/40 rounded-lg text-sm text-white flex items-center justify-between">
            <span>
              Last Match: <strong>{getTeamById(lastResult.homeTeamId).shortName}</strong>{' '}
              <span className="font-mono tabular-nums font-bold text-[#1DB954]">
                {lastResult.homeScore} – {lastResult.awayScore}
              </span>{' '}
              <strong>{getTeamById(lastResult.awayTeamId).shortName}</strong>
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 px-4 py-2.5 bg-red-500/15 border border-red-500/35 rounded-lg text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {/* 3-Column Team Lobby */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Home Side */}
          <SideColumn
            label="Home"
            team={homeTeam}
            members={homeMembers}
            maxSlots={room.settings.teamSize}
            isMySide={me?.side === 'home'}
            canEditTeam={isHost}
            canModerate={isHost || me?.role === 'owner' || me?.role === 'admin'}
            myId={clientId}
            resolveMemberTags={resolveMemberTags}
            onMute={(targetId) => send({ type: 'mod:mute', targetId })}
            onKick={(targetId) => send({ type: 'mod:kick', targetId })}
            onJoinSide={() => send({ type: 'room:switchSide', side: 'home' as TeamSide })}
            onChangeTeam={() => setTeamPickerTarget('home')}
          />

          {/* Spectators + Host Settings */}
          <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-bold text-white">Spectators</h3>
                <button
                  onClick={() => send({ type: 'room:switchSide', side: 'spectator' as TeamSide })}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Move Here
                </button>
              </div>
              <div className="space-y-1.5 min-h-[48px]">
                {specMembers.length === 0 ? (
                  <p className="text-xs text-slate-500">No spectators</p>
                ) : (
                  specMembers.map((m) => (
                    <div key={m.id} className="flex items-center gap-1.5 flex-wrap text-xs text-slate-300 py-1 px-2 rounded bg-white/[0.03]">
                      <span>
                        {m.name} {m.isHost ? '· Host' : ''}
                      </span>
                      <PlayerTagBadges tags={resolveMemberTags(m.uid)} />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Stadium</span>
                {isHost ? (
                  <select
                    value={room.settings.stadiumId}
                    onChange={(e) =>
                      send({ type: 'room:updateSettings', settings: { stadiumId: e.target.value as StadiumId } })
                    }
                    className="bg-[#0E141B] border border-white/10 rounded px-2 py-1 text-white outline-none"
                  >
                    <option value="classic">Classic</option>
                    <option value="big">Big Stadium (4v4)</option>
                    <option value="world_cup">World Cup Arena (4v4)</option>
                    <option value="grand">Grand Arena (5v5)</option>
                    <option value="rounded">Rounded</option>
                    <option value="futsal">Futsal</option>
                  </select>
                ) : (
                  <span className="text-white font-medium capitalize">{room.settings.stadiumId.replace('_', ' ')}</span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Team Size</span>
                {isHost ? (
                  <select
                    value={room.settings.teamSize}
                    onChange={(e) => {
                      const nextSize = Number(e.target.value);
                      let nextStadium = room.settings.stadiumId;
                      if (nextSize === 5 && nextStadium !== 'grand') nextStadium = 'grand';
                      else if (nextSize === 4 && nextStadium !== 'big' && nextStadium !== 'world_cup' && nextStadium !== 'grand') nextStadium = 'big';
                      send({ type: 'room:updateSettings', settings: { teamSize: nextSize, stadiumId: nextStadium } });
                    }}
                    className="bg-[#0E141B] border border-white/10 rounded px-2 py-1 text-white outline-none"
                  >
                    <option value={1}>1v1</option>
                    <option value={2}>2v2</option>
                    <option value={3}>3v3</option>
                    <option value={4}>4v4</option>
                    <option value={5}>5v5</option>
                  </select>
                ) : (
                  <span className="text-white font-medium tabular-nums">
                    {room.settings.teamSize}v{room.settings.teamSize}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Score Limit</span>
                {isHost ? (
                  <select
                    value={room.settings.scoreLimit}
                    onChange={(e) =>
                      send({ type: 'room:updateSettings', settings: { scoreLimit: Number(e.target.value) } })
                    }
                    className="bg-[#0E141B] border border-white/10 rounded px-2 py-1 text-white outline-none"
                  >
                    <option value={3}>3 Goals</option>
                    <option value={5}>5 Goals</option>
                    <option value={7}>7 Goals</option>
                    <option value={0}>Unlimited</option>
                  </select>
                ) : (
                  <span className="text-white font-medium tabular-nums">
                    {room.settings.scoreLimit === 0 ? 'Off' : `${room.settings.scoreLimit} goals`}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Bot Level</span>
                {isHost ? (
                  <select
                    value={room.settings.botDifficulty}
                    onChange={(e) =>
                      send({
                        type: 'room:updateSettings',
                        settings: { botDifficulty: e.target.value as BotDifficulty },
                      })
                    }
                    className="bg-[#0E141B] border border-white/10 rounded px-2 py-1 text-white outline-none"
                  >
                    <option value="amateur">Amateur</option>
                    <option value="pro">Pro</option>
                    <option value="world_class">World Class</option>
                    <option value="legendary">Legendary</option>
                  </select>
                ) : (
                  <span className="text-white font-medium capitalize">
                    {room.settings.botDifficulty.replace('_', ' ')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 pt-1">Empty team slots are filled with AI bots automatically.</p>
            </div>
          </div>

          {/* Away Side */}
          <SideColumn
            label="Away"
            team={awayTeam}
            members={awayMembers}
            maxSlots={room.settings.teamSize}
            isMySide={me?.side === 'away'}
            canEditTeam={isHost}
            canModerate={isHost || me?.role === 'owner' || me?.role === 'admin'}
            myId={clientId}
            resolveMemberTags={resolveMemberTags}
            onMute={(targetId) => send({ type: 'mod:mute', targetId })}
            onKick={(targetId) => send({ type: 'mod:kick', targetId })}
            onJoinSide={() => send({ type: 'room:switchSide', side: 'away' as TeamSide })}
            onChangeTeam={() => setTeamPickerTarget('away')}
          />
        </div>

        {/* Live Room Chat */}
        <div className="mt-6 bg-[#141B23] border border-white/10 rounded-xl p-5">
          <h3 className="font-display text-lg font-bold text-white mb-3">Room Chat</h3>
          <div className="h-36 overflow-y-auto space-y-1.5 pr-2 text-xs mb-3">
            {room.chat.map((m) => (
              <div key={m.id} className="leading-relaxed">
                {m.side === 'system' ? (
                  <span className="text-slate-500 italic">{m.text}</span>
                ) : (
                  <>
                    <span className="font-semibold text-[#1DB954] mr-1.5">{m.senderName}:</span>
                    <span className="text-slate-200">{m.text}</span>
                  </>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              maxLength={140}
              placeholder="Say something to the lobby..."
              className="flex-1 px-3.5 py-2 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-xs text-white outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>

        {teamPickerTarget && (
          <TeamPickerModal
            title={teamPickerTarget === 'home' ? 'Choose Home Team' : 'Choose Away Team'}
            selectedId={teamPickerTarget === 'home' ? room.settings.homeTeamId : room.settings.awayTeamId}
            onSelect={(id) => {
              send({
                type: 'room:updateSettings',
                settings: teamPickerTarget === 'home' ? { homeTeamId: id } : { awayTeamId: id },
              });
            }}
            onClose={() => setTeamPickerTarget(null)}
          />
        )}
      </div>
    );
  }

  /* ==================== MULTIPLAYER HUB ==================== */
  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-8 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-slate-400">Online Rooms & Live Matches</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1">
            Multiplayer
          </h1>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
          {/* Create / Join Controls */}
          <div className="space-y-5">
            <div className="bg-[#141B23] border border-white/10 rounded-xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Display Name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={18}
                  className="w-full px-3.5 py-2 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-sm text-white outline-none"
                />
              </div>

              <div className="pt-3 border-t border-white/10">
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Create a Room</label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  maxLength={30}
                  className="w-full px-3.5 py-2 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-sm text-white outline-none mb-3"
                />
                <button
                  onClick={handleCreateRoom}
                  disabled={!connected}
                  className="w-full py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] disabled:bg-white/10 disabled:text-slate-500 text-[#052E16] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Online Room
                </button>
                <button
                  onClick={handleQuickMatch}
                  disabled={!connected}
                  className="w-full mt-2 py-2.5 px-4 bg-white/10 hover:bg-white/15 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  Quick Matchmaking
                </button>
              </div>

              <div className="pt-3 border-t border-white/10">
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Join by Room Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={4}
                    placeholder="ABCD"
                    className="flex-1 px-3.5 py-2 bg-[#0E141B] border border-white/10 focus:border-[#1DB954] rounded-lg text-sm font-mono uppercase text-white outline-none"
                  />
                  <button
                    onClick={() => handleJoinRoom()}
                    disabled={!connected}
                    className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              </div>

              {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}
              {!connected && <p className="text-xs text-amber-300">Connecting to multiplayer server…</p>}
            </div>
          </div>

          {/* Open Rooms Directory */}
          <div className="bg-[#141B23] border border-white/10 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold text-white">Active Rooms</h2>
              <button
                onClick={() => send({ type: 'rooms:list' })}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {rooms.length === 0 ? (
              <div className="py-16 text-center">
                <Users className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm text-slate-400 mt-3">No active online rooms right now.</p>
                <p className="text-xs text-slate-500 mt-1">Create a room and share the 4-letter code to play live.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {rooms.map((r) => (
                  <div key={r.code} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-sm text-white truncate">{r.name}</span>
                        <span className="font-mono text-xs text-[#1DB954]">{r.code}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        {getTeamById(r.homeTeamId).shortName} vs {getTeamById(r.awayTeamId).shortName} ·{' '}
                        {r.playerCount}/{r.maxPlayers} players · {r.status === 'playing' ? `Live ${r.score}` : 'In Lobby'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleJoinRoom(r.code)}
                      className="px-4 py-2 bg-white/10 hover:bg-[#1DB954] hover:text-[#052E16] text-white text-xs font-semibold rounded-md transition-colors shrink-0 cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
      </div>
    </div>
  );
};

const SideColumn: React.FC<{
  label: string;
  team: ReturnType<typeof getTeamById>;
  members: RoomSnapshot['members'];
  maxSlots: number;
  isMySide: boolean;
  canEditTeam: boolean;
  canModerate?: boolean;
  myId?: string;
  resolveMemberTags?: (uid?: string) => PublicUserTags | null;
  onMute?: (targetId: string) => void;
  onKick?: (targetId: string) => void;
  onJoinSide: () => void;
  onChangeTeam: () => void;
}> = ({
  label,
  team,
  members,
  maxSlots,
  isMySide,
  canEditTeam,
  canModerate,
  myId,
  resolveMemberTags,
  onMute,
  onKick,
  onJoinSide,
  onChangeTeam,
}) => (
  <div className={`bg-[#141B23] border rounded-xl p-5 flex flex-col justify-between ${isMySide ? 'border-[#1DB954]' : 'border-white/10'}`}>
    <div>
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-medium text-slate-400">{label} Side</span>
        <span className="text-xs text-slate-500 tabular-nums">
          {members.length}/{maxSlots}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <TeamCrest team={team} size={42} />
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold text-white truncate">{team.shortName}</div>
            <div className="text-xs text-slate-400 tabular-nums">{team.rating} OVR</div>
          </div>
        </div>
        {canEditTeam && (
          <button
            onClick={onChangeTeam}
            className="text-xs text-[#1DB954] font-semibold hover:underline cursor-pointer shrink-0"
          >
            Change
          </button>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0E141B] text-sm">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="text-white font-medium truncate">
                {m.name} {m.isHost ? '· Host' : ''}
              </span>
              <PlayerTagBadges tags={resolveMemberTags?.(m.uid)} />
              {m.role && m.role !== 'player' && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold uppercase shrink-0">
                  {m.role}
                </span>
              )}
              {m.muted && <MicOff className="w-3 h-3 text-rose-400 shrink-0" />}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {canModerate && m.id !== myId && (
                <>
                  <button
                    onClick={() => onMute?.(m.id)}
                    title={m.muted ? 'Unmute' : 'Mute'}
                    className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-amber-300 cursor-pointer"
                  >
                    <MicOff className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => onKick?.(m.id)}
                    title="Kick"
                    className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <UserX className="w-3 h-3" />
                  </button>
                </>
              )}
              <span className={`text-xs font-medium ${m.ready ? 'text-[#1DB954]' : 'text-slate-500'}`}>
                {m.ready ? 'Ready' : 'Waiting'}
              </span>
            </div>
          </div>
        ))}
        {Array.from({ length: Math.max(0, maxSlots - members.length) }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-3 py-2 rounded-md bg-white/[0.02] border border-dashed border-white/10 text-xs text-slate-500">
            <span>Open Slot</span>
            <span>AI Bot</span>
          </div>
        ))}
      </div>
    </div>

    <button
      onClick={onJoinSide}
      disabled={isMySide}
      className={`mt-5 w-full py-2 rounded-lg text-xs font-semibold transition-colors ${
        isMySide
          ? 'bg-[#1DB954]/15 text-[#1DB954] cursor-default'
          : 'bg-white/10 hover:bg-white/15 text-white cursor-pointer'
      }`}
    >
      {isMySide ? `Joined ${label}` : `Join ${label}`}
    </button>
  </div>
);
