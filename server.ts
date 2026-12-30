import http from 'http';
import path from 'path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  ChatMessage,
  CompactSimSnapshot,
  MatchResult,
  PlayerInput,
  RoomMember,
  RoomSettings,
  RoomSnapshot,
  RoomSummary,
  SimulationState,
  StadiumId,
  PitchThemeId,
  BotDifficulty,
  TeamSide,
  UserRole,
} from './src/shared/types.ts';
import { computeBotInput, createSimulation, FIXED_DT, PITCH_THEMES, STADIUMS, stepSimulation } from './src/shared/pitchPhysics.ts';
import { getTeamById, TEAMS } from './src/shared/teamsData.ts';

const VALID_STADIUM_IDS = new Set<string>(Object.keys(STADIUMS));
const VALID_THEME_IDS = new Set<string>(Object.keys(PITCH_THEMES));
const VALID_DIFFICULTIES = new Set<string>(['amateur', 'pro', 'world_class', 'legendary']);
const VALID_TEAM_IDS = new Set<string>(TEAMS.map((t) => t.id));
const MAX_ROOMS = 50;
const ROOM_CODE_RE = /^[A-Z0-9]{4,6}$/;

function pickStadium(v: unknown, fallback: StadiumId = 'classic'): StadiumId {
  return typeof v === 'string' && VALID_STADIUM_IDS.has(v) ? (v as StadiumId) : fallback;
}
function pickTheme(v: unknown, fallback: PitchThemeId = 'night_stadium'): PitchThemeId {
  return typeof v === 'string' && VALID_THEME_IDS.has(v) ? (v as PitchThemeId) : fallback;
}
function pickDifficulty(v: unknown, fallback: BotDifficulty = 'pro'): BotDifficulty {
  return typeof v === 'string' && VALID_DIFFICULTIES.has(v) ? (v as BotDifficulty) : fallback;
}
function pickTeamId(v: unknown, fallback: string): string {
  return typeof v === 'string' && VALID_TEAM_IDS.has(v) ? v : fallback;
}

function resolveRoleFromKey(key: unknown): UserRole | null {
  if (typeof key !== 'string' || !key.trim()) return null;
  const trimmed = key.trim();
  if (process.env.FOOTVERSE_OWNER_KEY && trimmed === process.env.FOOTVERSE_OWNER_KEY) return 'owner';
  if (process.env.FOOTVERSE_ADMIN_KEY && trimmed === process.env.FOOTVERSE_ADMIN_KEY) return 'admin';
  if (process.env.FOOTVERSE_VIP_KEY && trimmed === process.env.FOOTVERSE_VIP_KEY) return 'vip';
  if (process.env.FOOTVERSE_BETA_KEY && trimmed === process.env.FOOTVERSE_BETA_KEY) return 'beta';
  return null;
}

const VALID_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
function sanitizeUid(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return VALID_UID_RE.test(trimmed) ? trimmed : undefined;
}

interface ConnectedClient {
  id: string;
  name: string;
  uid?: string;
  ws: WebSocket;
  roomCode: string | null;
  role: UserRole;
  chatTimestamps: number[];
}

interface GameRoom {
  code: string;
  name: string;
  status: 'lobby' | 'playing';
  settings: RoomSettings;
  members: Map<string, RoomMember>;
  chat: ChatMessage[];
  sim: SimulationState | null;
  inputsByClientId: Map<string, PlayerInput>;
  pendingKickByClientId: Set<string>;
  lastResult?: MatchResult;
  tickCounter: number;
  createdAt: number;
}

const rooms = new Map<string, GameRoom>();
const clients = new Map<string, ConnectedClient>();

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `R${Date.now().toString().slice(-3)}`;
}

function sanitizeText(input: unknown, maxLen: number, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  return input.trim().replace(/\s+/g, ' ').slice(0, maxLen) || fallback;
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getRoomSnapshot(room: GameRoom): RoomSnapshot {
  return {
    code: room.code,
    name: room.name,
    status: room.status,
    settings: { ...room.settings },
    members: Array.from(room.members.values()),
    chat: room.chat.slice(-40),
    lastResult: room.lastResult,
  };
}

function getRoomSummaries(): RoomSummary[] {
  const list: RoomSummary[] = [];
  for (const room of rooms.values()) {
    const host = Array.from(room.members.values()).find((m) => m.isHost);
    list.push({
      code: room.code,
      name: room.name,
      hostName: host?.name ?? 'Host',
      playerCount: room.members.size,
      maxPlayers: room.settings.teamSize * 2 + 4,
      status: room.status,
      homeTeamId: room.settings.homeTeamId,
      awayTeamId: room.settings.awayTeamId,
      stadiumId: room.settings.stadiumId,
      score: room.sim ? `${room.sim.homeScore}–${room.sim.awayScore}` : 'Lobby',
    });
  }
  return list.sort((a, b) => b.playerCount - a.playerCount);
}

function broadcastToRoom(room: GameRoom, payload: unknown): void {
  const json = JSON.stringify(payload);
  for (const memberId of room.members.keys()) {
    const c = clients.get(memberId);
    if (c && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(json);
    }
  }
}

function broadcastRoomsList(): void {
  const summary = getRoomSummaries();
  const payload = JSON.stringify({ type: 'rooms:list', rooms: summary });
  for (const c of clients.values()) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function addSystemChat(room: GameRoom, text: string): void {
  const msg: ChatMessage = {
    id: generateId('msg'),
    senderName: 'Match',
    side: 'system',
    text,
    timestamp: Date.now(),
  };
  room.chat.push(msg);
  if (room.chat.length > 60) room.chat.shift();
  broadcastToRoom(room, { type: 'chat:message', message: msg });
}

function removeClientFromCurrentRoom(client: ConnectedClient): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  const member = room.members.get(client.id);
  room.members.delete(client.id);
  room.inputsByClientId.delete(client.id);
  room.pendingKickByClientId.delete(client.id);

  if (room.members.size === 0) {
    rooms.delete(room.code);
    broadcastRoomsList();
    return;
  }

  // Reassign host if needed
  if (member?.isHost) {
    const next = room.members.values().next().value;
    if (next) {
      next.isHost = true;
      addSystemChat(room, `${next.name} is now the host.`);
    }
  }

  // Convert departing player's disc to a bot so the match stays smooth
  if (room.sim) {
    for (const p of room.sim.players) {
      if (p.controllerId === client.id) {
        p.isBot = true;
        p.controllerId = 'bot';
        p.ownerName = p.shortName;
      }
    }
  }

  if (member) {
    addSystemChat(room, `${member.name} left the room.`);
  }
  broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
  broadcastRoomsList();
}

function startRoomMatch(room: GameRoom): void {
  const homeMembers = Array.from(room.members.values()).filter((m) => m.side === 'home');
  const awayMembers = Array.from(room.members.values()).filter((m) => m.side === 'away');
  const teamSize = Math.max(1, Math.min(5, room.settings.teamSize));

  const homeControllers = Array.from({ length: teamSize }, (_, i) => {
    const m = homeMembers[i];
    if (m) return { id: m.id, name: m.name, isBot: false };
    return { id: 'bot', name: '', isBot: true };
  });

  const awayControllers = Array.from({ length: teamSize }, (_, i) => {
    const m = awayMembers[i];
    if (m) return { id: m.id, name: m.name, isBot: false };
    return { id: 'bot', name: '', isBot: true };
  });

  room.sim = createSimulation({
    homeTeamId: room.settings.homeTeamId,
    awayTeamId: room.settings.awayTeamId,
    settings: {
      stadiumId: room.settings.stadiumId,
      themeId: room.settings.themeId,
      teamSize,
      timeLimitSeconds: room.settings.timeLimitSeconds,
      scoreLimit: room.settings.scoreLimit,
      difficulty: room.settings.botDifficulty,
      extraTimeGoldenGoal: true,
    },
    localMode: 'online',
    homeControllers,
    awayControllers,
  });

  // Update owner names nicely for bot discs
  for (const p of room.sim.players) {
    if (p.isBot) p.ownerName = p.shortName;
  }

  room.status = 'playing';
  room.lastResult = undefined;
  room.tickCounter = 0;

  const homeTeam = getTeamById(room.settings.homeTeamId);
  const awayTeam = getTeamById(room.settings.awayTeamId);
  addSystemChat(room, `Kick off! ${homeTeam.shortName} vs ${awayTeam.shortName}`);
  broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
  broadcastToRoom(room, { type: 'match:started', room: getRoomSnapshot(room), sim: toCompactSnapshot(room.sim) });
  broadcastRoomsList();
}

function toCompactSnapshot(sim: SimulationState): CompactSimSnapshot {
  return {
    stadiumId: sim.stadiumId,
    homeTeamId: sim.homeTeamId,
    awayTeamId: sim.awayTeamId,
    homeScore: sim.homeScore,
    awayScore: sim.awayScore,
    clockSeconds: sim.clockSeconds,
    timeLimitSeconds: sim.timeLimitSeconds,
    scoreLimit: sim.scoreLimit,
    isGoldenGoal: sim.isGoldenGoal,
    phase: sim.phase,
    kickOffTeam: sim.kickOffTeam,
    lastGoalSide: sim.lastGoalSide,
    lastGoalText: sim.lastGoalText,
    lastGoalSubtext: sim.lastGoalSubtext,
    lastScorerId: sim.lastScorerId,
    lastCelebration: sim.lastCelebration,
    lastCelebrationLine: sim.lastCelebrationLine,
    celebrationElapsed: sim.celebrationElapsed,
    ball: {
      x: Number(sim.ball.x.toFixed(2)),
      y: Number(sim.ball.y.toFixed(2)),
      vx: Number(sim.ball.vx.toFixed(2)),
      vy: Number(sim.ball.vy.toFixed(2)),
      spinAngle: Number(sim.ball.spinAngle.toFixed(3)),
      lastKickPower: Number(sim.ball.lastKickPower.toFixed(2)),
    },
    players: sim.players.map((p) => ({
      id: p.id,
      name: p.name,
      shortName: p.shortName,
      number: p.number,
      side: p.side,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      vx: Number(p.vx.toFixed(2)),
      vy: Number(p.vy.toFixed(2)),
      kicking: p.kicking,
      kickFlash: Number(p.kickFlash.toFixed(2)),
      chargeTime: Number(p.chargeTime.toFixed(2)),
      isBot: p.isBot,
      controllerId: p.controllerId,
      ownerName: p.ownerName,
    })),
    events: sim.events,
  };
}

// 60Hz authoritative room simulation loop (ticks only active matches)
const TICK_MS = 1000 / 60;
setInterval(() => {
  for (const room of rooms.values()) {
    if (room.status !== 'playing' || !room.sim) continue;
    const sim = room.sim;
    const inputs: Record<string, PlayerInput> = {};

    for (const p of sim.players) {
      if (p.isBot) {
        inputs[p.id] = computeBotInput(sim, p, room.settings.botDifficulty);
      } else {
        const raw = room.inputsByClientId.get(p.controllerId);
        const kickPressed = room.pendingKickByClientId.has(p.controllerId);
        if (kickPressed) {
          room.pendingKickByClientId.delete(p.controllerId);
        }
        inputs[p.id] = {
          up: Boolean(raw?.up),
          down: Boolean(raw?.down),
          left: Boolean(raw?.left),
          right: Boolean(raw?.right),
          kick: Boolean(raw?.kick),
          kickPressed,
        };
      }
    }

    stepSimulation(sim, inputs, FIXED_DT);
    room.tickCounter++;

    // Broadcast at 30Hz OR immediately when events (kick, goal, post) occur
    if (room.tickCounter % 2 === 0 || sim.events.length > 0) {
      broadcastToRoom(room, { type: 'sim:tick', sim: toCompactSnapshot(sim) });
    }

    if (sim.phase === 'fulltime') {
      const result: MatchResult = {
        homeTeamId: sim.homeTeamId,
        awayTeamId: sim.awayTeamId,
        homeScore: sim.homeScore,
        awayScore: sim.awayScore,
        stats: sim.stats,
        durationSeconds: Math.round(sim.clockSeconds),
        endedByGoldenGoal: sim.isGoldenGoal,
      };
      room.lastResult = result;
      room.status = 'lobby';
      room.sim = null;
      const homeTeam = getTeamById(result.homeTeamId);
      const awayTeam = getTeamById(result.awayTeamId);
      addSystemChat(room, `Full time! ${homeTeam.shortName} ${result.homeScore}–${result.awayScore} ${awayTeam.shortName}`);
      broadcastToRoom(room, { type: 'match:ended', result, room: getRoomSnapshot(room) });
      broadcastRoomsList();
    }
  }
}, TICK_MS);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, players: clients.size });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getRoomSummaries() });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = generateId('p');
    const client: ConnectedClient = {
      id: clientId,
      name: `Player ${Math.floor(100 + Math.random() * 900)}`,
      ws,
      roomCode: null,
      role: 'player',
      chatTimestamps: [],
    };
    clients.set(clientId, client);

    sendJson(ws, { type: 'welcome', clientId, role: client.role, rooms: getRoomSummaries() });

    ws.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }

      const type = String(msg.type ?? '');

      if (type === 'rooms:list') {
        sendJson(ws, { type: 'rooms:list', rooms: getRoomSummaries() });
        return;
      }

      if (type === 'profile:setName') {
        client.name = sanitizeText(msg.name, 18, client.name);
        if (client.roomCode) {
          const room = rooms.get(client.roomCode);
          const m = room?.members.get(client.id);
          if (room && m) {
            m.name = client.name;
            broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
          }
        }
        return;
      }

      if (type === 'role:verify') {
        const verified = resolveRoleFromKey(msg.key);
        if (!verified) {
          sendJson(ws, { type: 'error', message: 'Invalid verification code.' });
          return;
        }
        client.role = verified;
        if (client.roomCode) {
          const room = rooms.get(client.roomCode);
          const m = room?.members.get(client.id);
          if (room && m) {
            m.role = verified;
            broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
          }
        }
        sendJson(ws, { type: 'role:updated', role: verified });
        return;
      }

      if (type === 'room:quickMatch') {
        const openRoom = Array.from(rooms.values()).find((r) => {
          const maxMembers = r.settings.teamSize * 2 + 6;
          return r.members.size < maxMembers && r.status === 'lobby';
        });
        if (openRoom) {
          msg.code = openRoom.code;
          // fall through to room:join below
        } else if (rooms.size < MAX_ROOMS) {
          removeClientFromCurrentRoom(client);
          client.name = sanitizeText(msg.playerName, 18, client.name);
          client.uid = sanitizeUid(msg.uid);
          const code = generateRoomCode();
          const settings: RoomSettings = {
            stadiumId: 'classic',
            themeId: 'night_stadium',
            teamSize: 2,
            timeLimitSeconds: 180,
            scoreLimit: 5,
            homeTeamId: 'real_madrid',
            awayTeamId: 'barcelona',
            fillBots: true,
            botDifficulty: 'pro',
          };
          const room: GameRoom = {
            code,
            name: `${client.name}'s Quick Match`,
            status: 'lobby',
            settings,
            members: new Map(),
            chat: [],
            sim: null,
            inputsByClientId: new Map(),
            pendingKickByClientId: new Set(),
            tickCounter: 0,
            createdAt: Date.now(),
          };
          room.members.set(client.id, {
            id: client.id,
            name: client.name,
            uid: client.uid,
            side: 'home',
            ready: true,
            isHost: true,
            role: client.role,
          });
          rooms.set(code, room);
          client.roomCode = code;
          addSystemChat(room, `Quick Match room ${code} created by ${client.name}.`);
          sendJson(ws, { type: 'room:joined', room: getRoomSnapshot(room), clientId: client.id });
          broadcastRoomsList();
          return;
        } else {
          sendJson(ws, { type: 'error', message: 'Server is currently full. Please try again shortly.' });
          return;
        }
      }

      if (type === 'room:create') {
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'error', message: 'Maximum number of active rooms reached.' });
          return;
        }
        removeClientFromCurrentRoom(client);
        client.name = sanitizeText(msg.playerName, 18, client.name);
        client.uid = sanitizeUid(msg.uid);
        const code = generateRoomCode();
        const rawSettings = (msg.settings ?? {}) as Partial<RoomSettings>;
        const roomName = sanitizeText(msg.name, 30, `${client.name}'s Match`);
        const settings: RoomSettings = {
          stadiumId: pickStadium(rawSettings.stadiumId, 'classic'),
          themeId: pickTheme(rawSettings.themeId, 'night_stadium'),
          teamSize: Math.max(1, Math.min(5, Number(rawSettings.teamSize) || 2)),
          timeLimitSeconds: Math.max(0, Math.min(600, Number(rawSettings.timeLimitSeconds ?? 180) || 180)),
          scoreLimit: Math.max(0, Math.min(15, Number(rawSettings.scoreLimit ?? 3) || 0)),
          homeTeamId: pickTeamId(rawSettings.homeTeamId, 'real_madrid'),
          awayTeamId: pickTeamId(rawSettings.awayTeamId, 'barcelona'),
          fillBots: rawSettings.fillBots !== false,
          botDifficulty: pickDifficulty(rawSettings.botDifficulty, 'pro'),
        };

        const room: GameRoom = {
          code,
          name: roomName,
          status: 'lobby',
          settings,
          members: new Map(),
          chat: [],
          sim: null,
          inputsByClientId: new Map(),
          pendingKickByClientId: new Set(),
          tickCounter: 0,
          createdAt: Date.now(),
        };
        room.members.set(client.id, {
          id: client.id,
          name: client.name,
          uid: client.uid,
          side: 'home',
          ready: true,
          isHost: true,
          role: client.role,
        });
        rooms.set(code, room);
        client.roomCode = code;

        addSystemChat(room, `Room ${code} created by ${client.name}. Share the code to invite friends!`);
        sendJson(ws, { type: 'room:joined', room: getRoomSnapshot(room), clientId: client.id });
        broadcastRoomsList();
        return;
      }

      if (type === 'room:join' || type === 'room:quickMatch') {
        const code = String(msg.code ?? '').trim().toUpperCase();
        if (!ROOM_CODE_RE.test(code)) {
          sendJson(ws, { type: 'error', message: 'Invalid room code format.' });
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${code}" was not found.` });
          return;
        }
        const maxMembers = room.settings.teamSize * 2 + 6;
        if (room.members.size >= maxMembers && !room.members.has(client.id)) {
          sendJson(ws, { type: 'error', message: 'Room is full.' });
          return;
        }
        removeClientFromCurrentRoom(client);
        client.name = sanitizeText(msg.playerName, 18, client.name);
        client.uid = sanitizeUid(msg.uid);

        const homeCount = Array.from(room.members.values()).filter((m) => m.side === 'home').length;
        const awayCount = Array.from(room.members.values()).filter((m) => m.side === 'away').length;
        let side: TeamSide = 'spectator';
        if (homeCount <= awayCount && homeCount < room.settings.teamSize) side = 'home';
        else if (awayCount < room.settings.teamSize) side = 'away';

        room.members.set(client.id, {
          id: client.id,
          name: client.name,
          uid: client.uid,
          side,
          ready: false,
          isHost: false,
          role: client.role,
        });
        client.roomCode = code;

        addSystemChat(room, `${client.name} joined (${side === 'spectator' ? 'Spectator' : side === 'home' ? 'Home' : 'Away'}).`);
        sendJson(ws, {
          type: 'room:joined',
          room: getRoomSnapshot(room),
          clientId: client.id,
          sim: room.sim ? toCompactSnapshot(room.sim) : undefined,
        });
        broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        broadcastRoomsList();
        return;
      }

      if (type === 'room:leave') {
        removeClientFromCurrentRoom(client);
        sendJson(ws, { type: 'room:left', rooms: getRoomSummaries() });
        return;
      }

      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const member = room.members.get(client.id);
      if (!member) return;

      if (type === 'room:switchSide') {
        const requested = msg.side as TeamSide;
        if (!['home', 'away', 'spectator'].includes(requested)) return;
        if (requested !== 'spectator') {
          const count = Array.from(room.members.values()).filter((m) => m.side === requested && m.id !== client.id).length;
          if (count >= room.settings.teamSize) {
            sendJson(ws, { type: 'error', message: `That side is full (${room.settings.teamSize} max).` });
            return;
          }
        }
        member.side = requested;
        broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        return;
      }

      if (type === 'room:toggleReady') {
        member.ready = !member.ready;
        broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        return;
      }

      if (type === 'room:updateSettings' && member.isHost) {
        const raw = (msg.settings ?? {}) as Partial<RoomSettings>;
        room.settings = {
          ...room.settings,
          stadiumId: pickStadium(raw.stadiumId, room.settings.stadiumId),
          themeId: pickTheme(raw.themeId, room.settings.themeId),
          teamSize: raw.teamSize ? Math.max(1, Math.min(5, Number(raw.teamSize) || room.settings.teamSize)) : room.settings.teamSize,
          timeLimitSeconds:
            raw.timeLimitSeconds !== undefined
              ? Math.max(0, Math.min(600, Number(raw.timeLimitSeconds) || 0))
              : room.settings.timeLimitSeconds,
          scoreLimit:
            raw.scoreLimit !== undefined
              ? Math.max(0, Math.min(15, Number(raw.scoreLimit) || 0))
              : room.settings.scoreLimit,
          homeTeamId: pickTeamId(raw.homeTeamId, room.settings.homeTeamId),
          awayTeamId: pickTeamId(raw.awayTeamId, room.settings.awayTeamId),
          botDifficulty: pickDifficulty(raw.botDifficulty, room.settings.botDifficulty),
          fillBots: raw.fillBots !== undefined ? Boolean(raw.fillBots) : room.settings.fillBots,
        };
        broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        broadcastRoomsList();
        return;
      }

      const canModerate = member.isHost || client.role === 'admin' || client.role === 'owner';

      if (type === 'mod:mute' && canModerate) {
        const targetId = String(msg.targetId ?? '');
        const target = room.members.get(targetId);
        if (target && target.id !== client.id && target.role !== 'owner') {
          target.muted = !target.muted;
          addSystemChat(room, `${target.name} has been ${target.muted ? 'muted' : 'unmuted'}.`);
          broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        }
        return;
      }

      if (type === 'mod:kick' && canModerate) {
        const targetId = String(msg.targetId ?? '');
        const targetClient = clients.get(targetId);
        const targetMember = room.members.get(targetId);
        if (targetClient && targetMember && targetId !== client.id && targetMember.role !== 'owner') {
          removeClientFromCurrentRoom(targetClient);
          sendJson(targetClient.ws, { type: 'room:left', rooms: getRoomSummaries() });
          sendJson(targetClient.ws, { type: 'error', message: 'You were removed from the room.' });
        }
        return;
      }

      if (type === 'room:startMatch' && member.isHost && room.status === 'lobby') {
        startRoomMatch(room);
        return;
      }

      if (type === 'room:stopMatch' && member.isHost && room.status === 'playing') {
        room.status = 'lobby';
        room.sim = null;
        addSystemChat(room, 'Host ended the match.');
        broadcastToRoom(room, { type: 'room:state', room: getRoomSnapshot(room) });
        broadcastRoomsList();
        return;
      }

      if (type === 'input:update') {
        const inp = (msg.input ?? {}) as Partial<PlayerInput>;
        room.inputsByClientId.set(client.id, {
          up: Boolean(inp.up),
          down: Boolean(inp.down),
          left: Boolean(inp.left),
          right: Boolean(inp.right),
          kick: Boolean(inp.kick),
        });
        if (inp.kickPressed) {
          room.pendingKickByClientId.add(client.id);
        }
        return;
      }

      if (type === 'chat:send') {
        if (member.muted) {
          sendJson(ws, { type: 'error', message: 'You are muted in this room.' });
          return;
        }
        const now = Date.now();
        client.chatTimestamps = client.chatTimestamps.filter((t) => now - t < 4000);
        if (client.chatTimestamps.length >= 5) {
          sendJson(ws, { type: 'error', message: 'Slow down! You are sending messages too fast.' });
          return;
        }
        const text = sanitizeText(msg.text, 140);
        if (!text) return;
        client.chatTimestamps.push(now);
        const chatMsg: ChatMessage = {
          id: generateId('msg'),
          senderName: member.name,
          side: member.side,
          text,
          timestamp: now,
        };
        room.chat.push(chatMsg);
        if (room.chat.length > 60) room.chat.shift();
        broadcastToRoom(room, { type: 'chat:message', message: chatMsg });
        return;
      }
    });

    ws.on('close', () => {
      removeClientFromCurrentRoom(client);
      clients.delete(clientId);
    });
  });

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FootVerse 27 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
