import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Keyboard,
  Maximize2,
  Minimize2,
  RefreshCw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BotDifficulty, GoalCelebrationType, KitColors, PitchThemeId, PlayerProfile, UserSettings } from '../shared/types';
import { getTeamById } from '../shared/teamsData';
import { FIXED_DT, kitsConflict, PITCH_THEMES } from '../shared/pitchPhysics';
import { ControlBindings, formatKeyCode } from '../game/controls';
import { sound } from '../game/sound';
import {
  CELEBRATION_EMOJIS,
  drawCelebrationOverFX,
  drawCelebrationUnderFX,
  getCelebrationPose,
  pickCelebrationQuote,
} from '../game/celebrationFx';
import { TeamCrest } from './TeamCrest';

export interface PenaltyShootoutConfig {
  homeTeamId: string;
  awayTeamId: string;
  label: string;
  themeId?: PitchThemeId;
  mode: 'vs_cpu' | 'local_2p';
  userSide?: 'home' | 'away';
  difficulty: BotDifficulty;
  controls: ControlBindings;
  controlsModalOpen?: boolean;
  onOpenControls: () => void;
  baseScore?: { home: number; away: number };
  onComplete?: (winner: 'home' | 'away', homePenScore: number, awayPenScore: number) => void;
  onExit: () => void;
  userSettings?: UserSettings;
}

type KickOutcome = 'goal' | 'saved' | 'post' | 'wide';
type ShootStage = 'live' | 'result' | 'finished';

interface ShootoutKickRecord {
  side: 'home' | 'away';
  round: number;
  outcome: KickOutcome;
  takerName: string;
  takerNum: number;
}

interface Spectator {
  x: number;
  y: number;
  color: string;
  side: 'home' | 'away';
  phase: number;
  size: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

// Logical pitch arena coordinates (horizontal layout attacking RIGHT)
const WORLD_W = 900;
const WORLD_H = 562;
const PITCH_LEFT = -400;
const GOAL_LINE_X = 300;
const PITCH_TOP = -205;
const PITCH_BOTTOM = 205;
const GOAL_HALF_H = 132;
const GOAL_DEPTH = 52;
const POST_RADIUS = 9;
const SPOT_X = -15;
const SPOT_Y = 0;

// Physics constants tuned for crisp 2D disc football feel
const BALL_R = 11;
const KICKER_R = 19;
const KEEPER_R = 20;
const BALL_MASS = 1.0;
const PLAYER_MASS = 2.0;
const BALL_DAMPING = 0.99;
const PLAYER_DAMPING = 0.956;
const PLAYER_ACCEL = 0.135;
const KICK_ACCEL = 0.095;
const KICK_REACH = KICKER_R + BALL_R + 7.5;
const KICK_STRENGTH = 9.4;
const DIVE_IMPULSE = 4.5;
const DIVE_DURATION = 0.28;
const DIVE_COOLDOWN = 0.58;
const TURN_SHOT_CLOCK = 10.0;

function getOrderedTakers(squad: PlayerProfile[]): PlayerProfile[] {
  const outfield = squad.filter((p) => p.position !== 'GK');
  const sorted = [...outfield].sort((a, b) => b.shooting + b.rating - (a.shooting + a.rating));
  return sorted.length > 0 ? sorted : squad;
}

function getKeeper(squad: PlayerProfile[]): PlayerProfile {
  return squad.find((p) => p.position === 'GK') ?? squad[0];
}

function buildCrowd(homeKit: KitColors, awayKit: KitColors): Spectator[] {
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pickColor = (side: 'home' | 'away') => {
    const kit = side === 'home' ? homeKit : awayKit;
    const r = rand();
    if (r < 0.5) return kit.primary;
    if (r < 0.72) return kit.secondary;
    const neutrals = ['#CBD5E1', '#94A3B8', '#334155', '#E2E8F0', '#475569'];
    return neutrals[Math.floor(rand() * neutrals.length)];
  };

  const list: Spectator[] = [];
  const rows = 2;
  const rowStep = 10;
  const colStep = 15;
  const apronY = 48;
  const apronX = 40;

  // Top & bottom slim sideline stands framing wide open turf apron
  for (const vert of [-1, 1]) {
    for (let r = 0; r < rows; r++) {
      const y = vert * (PITCH_BOTTOM + apronY + 8 + r * rowStep);
      for (let x = PITCH_LEFT - 14; x <= GOAL_LINE_X + GOAL_DEPTH + 14; x += colStep) {
        if (rand() < 0.08) continue;
        const side: 'home' | 'away' = x < 40 ? 'home' : 'away';
        list.push({
          x: x + (rand() - 0.5) * 3.5,
          y: y + (rand() - 0.5) * 1.6,
          color: pickColor(side),
          side,
          phase: rand() * Math.PI * 2,
          size: 3.9 + rand() * 0.8,
        });
      }
    }
  }

  // Slim end-stand behind the goal
  for (let r = 0; r < 2; r++) {
    const x = GOAL_LINE_X + GOAL_DEPTH + apronX + 8 + r * 10;
    for (let y = PITCH_TOP + 8; y <= PITCH_BOTTOM - 8; y += 15) {
      if (rand() < 0.08) continue;
      const side: 'home' | 'away' = y < 0 ? 'away' : 'home';
      list.push({
        x: x + (rand() - 0.5) * 1.6,
        y: y + (rand() - 0.5) * 3,
        color: pickColor(side),
        side,
        phase: rand() * Math.PI * 2,
        size: 3.9 + rand() * 0.8,
      });
    }
  }

  // Slim left end stand behind run-up
  for (let r = 0; r < 2; r++) {
    const x = PITCH_LEFT - apronX - 8 - r * 10;
    for (let y = PITCH_TOP + 10; y <= PITCH_BOTTOM - 10; y += 16) {
      if (rand() < 0.1) continue;
      list.push({
        x: x + (rand() - 0.5) * 1.6,
        y: y + (rand() - 0.5) * 3,
        color: pickColor('home'),
        side: 'home',
        phase: rand() * Math.PI * 2,
        size: 3.9 + rand() * 0.8,
      });
    }
  }

  return list;
}

function computeShootoutWinner(kicks: ShootoutKickRecord[]): 'home' | 'away' | null {
  const homeKicks = kicks.filter((k) => k.side === 'home');
  const awayKicks = kicks.filter((k) => k.side === 'away');
  const homeGoals = homeKicks.filter((k) => k.outcome === 'goal').length;
  const awayGoals = awayKicks.filter((k) => k.outcome === 'goal').length;

  if (homeKicks.length <= 5 && awayKicks.length <= 5) {
    const homeRem = 5 - homeKicks.length;
    const awayRem = 5 - awayKicks.length;
    if (homeGoals > awayGoals + awayRem) return 'home';
    if (awayGoals > homeGoals + homeRem) return 'away';
    if (homeKicks.length === 5 && awayKicks.length === 5 && homeGoals !== awayGoals) {
      return homeGoals > awayGoals ? 'home' : 'away';
    }
    return null;
  }

  if (homeKicks.length === awayKicks.length && homeGoals !== awayGoals) {
    return homeGoals > awayGoals ? 'home' : 'away';
  }
  return null;
}

function drawKitDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  kit: KitColors,
  number: number,
  opts?: { ringColor?: string; kickFlash?: number; diveActive?: boolean; diveVx?: number; diveVy?: number; emoji?: string }
) {
  ctx.save();

  // Dive motion trail & outstretched gloved hand
  if (opts?.diveActive) {
    const dvx = opts.diveVx ?? 0;
    const dvy = opts.diveVy ?? 0;
    const dlen = Math.hypot(dvx, dvy) || 1;
    const ux = dvx / dlen;
    const uy = dvy / dlen;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(x - ux * i * 9, y - uy * i * 9, radius * (0.94 - i * 0.08), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.26 - i * 0.08})`;
      ctx.fill();
    }
    const handX = x + ux * (radius * 0.72);
    const handY = y + uy * (radius * 0.72);
    ctx.beginPath();
    ctx.arc(handX + 1.5, handY + 2, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(handX, handY, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#0B0F14';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(handX, handY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047';
    ctx.fill();
  }

  // Ground shadow
  ctx.beginPath();
  ctx.arc(x + 2, y + 3, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();

  // Outer human-controlled ring
  if (opts?.ringColor) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = opts.ringColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Clipped kit pattern
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = kit.primary;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  ctx.fillStyle = kit.secondary;
  if (kit.pattern === 'stripes') {
    const sw = (radius * 2) / 5;
    for (let i = 1; i < 5; i += 2) {
      ctx.fillRect(x - radius + i * sw, y - radius, sw, radius * 2);
    }
  } else if (kit.pattern === 'hoops') {
    const sh = (radius * 2) / 5;
    for (let i = 1; i < 5; i += 2) {
      ctx.fillRect(x - radius, y - radius + i * sh, radius * 2, sh);
    }
  } else if (kit.pattern === 'halves') {
    ctx.fillRect(x, y - radius, radius, radius * 2);
  } else if (kit.pattern === 'sash') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 4);
    ctx.fillRect(-radius * 1.4, -4.5, radius * 2.8, 9);
    ctx.restore();
  } else if (kit.pattern === 'cross') {
    ctx.fillRect(x - 3.5, y - radius, 7, radius * 2);
    ctx.fillRect(x - radius, y - 3.5, radius * 2, 7);
  }
  ctx.restore();

  // Crisp outer rim (flashes bright white on kick, gold while diving!)
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  if ((opts?.kickFlash ?? 0) > 0.05) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.6;
  } else if (opts?.diveActive) {
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.2;
  } else {
    ctx.strokeStyle = kit.border || '#0B0F14';
    ctx.lineWidth = 2.3;
  }
  ctx.stroke();

  // Shirt number (or celebratory emoji!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (opts?.emoji) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(radius * 0.98)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    const metrics = ctx.measureText(opts.emoji);
    const vOffset =
      metrics.actualBoundingBoxAscent !== undefined && metrics.actualBoundingBoxDescent !== undefined
        ? (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
        : 1;
    ctx.fillText(opts.emoji, x, y + vOffset);
    ctx.restore();
  } else {
    ctx.font = `700 ${Math.round(radius * 0.8)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = kit.text;
    ctx.fillText(String(number), x, y + 1);
  }
  ctx.restore();
}

export const PenaltyShootoutView: React.FC<{ config: PenaltyShootoutConfig }> = ({ config }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pendingKickP1Ref = useRef(false);
  const pendingKickP2Ref = useRef(false);
  const controlsRef = useRef(config.controls);
  const modalOpenRef = useRef(Boolean(config.controlsModalOpen));
  const touchRef = useRef({ up: false, down: false, left: false, right: false, kick: false });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const showTouchControls =
    config.userSettings?.showMobileControls === 'always'
      ? true
      : config.userSettings?.showMobileControls === 'off'
        ? false
        : isTouchDevice;

  useEffect(() => {
    controlsRef.current = config.controls;
  }, [config.controls]);
  useEffect(() => {
    modalOpenRef.current = Boolean(config.controlsModalOpen);
    if (config.controlsModalOpen) keysRef.current.clear();
  }, [config.controlsModalOpen]);

  const homeTeam = getTeamById(config.homeTeamId);
  const awayTeam = getTeamById(config.awayTeamId);
  const homeKit = homeTeam.homeKit;
  const awayKit = kitsConflict(homeTeam.homeKit, awayTeam.homeKit) ? awayTeam.awayKit : awayTeam.homeKit;
  const homeTakers = useRef(getOrderedTakers(homeTeam.squad));
  const awayTakers = useRef(getOrderedTakers(awayTeam.squad));
  const homeGK = useRef(getKeeper(homeTeam.squad));
  const awayGK = useRef(getKeeper(awayTeam.squad));
  const crowdRef = useRef<Spectator[]>(buildCrowd(homeKit, awayKit));
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const trailRef = useRef<Array<{ x: number; y: number; alpha: number }>>([]);

  const userSide: 'home' | 'away' = config.userSide ?? 'home';
  const [muted, setMuted] = useState(sound.muted);

  const [hud, setHud] = useState({
    kicks: [] as ShootoutKickRecord[],
    homeScore: 0,
    awayScore: 0,
    stage: 'live' as ShootStage,
    shooterSide: 'home' as 'home' | 'away',
    round: 1,
    takerName: homeTakers.current[0]?.shortName ?? 'Striker',
    takerNum: homeTakers.current[0]?.number ?? 9,
    keeperName: awayGK.current?.shortName ?? 'GK',
    keeperNum: awayGK.current?.number ?? 1,
    shotClock: TURN_SHOT_CLOCK,
    lastOutcome: null as KickOutcome | null,
    lastBanner: '',
    winner: null as 'home' | 'away' | null,
    isSuddenDeath: false,
    hasKicked: false,
    diveReady: true,
  });

  const simRef = useRef({
    stage: 'live' as ShootStage,
    shooterSide: 'home' as 'home' | 'away',
    kicks: [] as ShootoutKickRecord[],
    homeTakeIdx: 0,
    awayTakeIdx: 0,
    // Entities
    ball: { x: SPOT_X, y: SPOT_Y, vx: 0, vy: 0, spin: 0 },
    kicker: { x: SPOT_X - 115, y: 0, vx: 0, vy: 0, kickFlash: 0, kickCooldown: 0 },
    keeper: {
      x: GOAL_LINE_X - 20,
      y: 0,
      vx: 0,
      vy: 0,
      diveTimer: 0,
      diveCooldown: 0,
      diveVx: 0,
      diveVy: 0,
    },
    // Shot resolution state
    hasKicked: false,
    postHit: false,
    keeperTouched: false,
    postContactTimer: 0,
    turnClock: TURN_SHOT_CLOCK,
    resultTimer: 0,
    lastOutcome: null as KickOutcome | null,
    lastCheeringSide: null as 'home' | 'away' | null,
    winner: null as 'home' | 'away' | null,
    activeCelebration: 'knee_slide' as GoalCelebrationType,
    celebrationLine: 'Too easy!',
    celebrationElapsed: 0,
    celebrationTarget: { x: 180, y: -140 },
    // CPU brain state (100% real physics — smart positioning, feints, and keeper reading)
    cpuTargetY: 0,
    cpuDecoyY: 0,
    cpuRunOffsetY: 0,
    cpuDelay: 0.45,
    cpuRunStyle: 'feint_switch' as 'power_drive' | 'stutter_read' | 'feint_switch' | 'placed_side',
    cpuStutterDone: false,
    cpuStutterTimer: 0,
    cpuFeintDone: false,
    cpuSwitchChecked: false,
    cpuLastCornerSide: null as 'top' | 'bottom' | 'center' | null,
    cpuKeeperVelAvg: 0,
    cpuGkReactTimer: 0.2,
    cpuGkCommitted: false,
    cpuGkGuessY: 0,
    cpuDived: false,
    // FX state
    netRipple: 0,
    netRippleY: 0,
    shake: 0,
    time: 0,
  });

  const getActivePlayers = (shooterSide: 'home' | 'away', homeIdx: number, awayIdx: number) => {
    const taker =
      shooterSide === 'home'
        ? homeTakers.current[homeIdx % homeTakers.current.length]
        : awayTakers.current[awayIdx % awayTakers.current.length];
    const keeper = shooterSide === 'home' ? awayGK.current : homeGK.current;
    return { taker, keeper };
  };

  const syncHud = () => {
    const s = simRef.current;
    const homeScore = s.kicks.filter((k) => k.side === 'home' && k.outcome === 'goal').length;
    const awayScore = s.kicks.filter((k) => k.side === 'away' && k.outcome === 'goal').length;
    const homeCount = s.kicks.filter((k) => k.side === 'home').length;
    const awayCount = s.kicks.filter((k) => k.side === 'away').length;
    const round = Math.max(1, s.shooterSide === 'home' ? homeCount + 1 : awayCount + 1);
    const { taker, keeper } = getActivePlayers(s.shooterSide, s.homeTakeIdx, s.awayTakeIdx);
    const bannerMap: Record<KickOutcome, string> = {
      goal: 'Goal!',
      saved: 'Saved!',
      post: 'Off the Post!',
      wide: 'Missed Wide!',
    };
    setHud({
      kicks: [...s.kicks],
      homeScore,
      awayScore,
      stage: s.stage,
      shooterSide: s.shooterSide,
      round: s.stage === 'finished' ? Math.max(homeCount, awayCount) : round,
      takerName: taker?.shortName ?? 'Striker',
      takerNum: taker?.number ?? 9,
      keeperName: keeper?.shortName ?? 'GK',
      keeperNum: keeper?.number ?? 1,
      shotClock: s.turnClock,
      lastOutcome: s.lastOutcome,
      lastBanner: s.lastOutcome ? bannerMap[s.lastOutcome] : '',
      winner: s.winner,
      isSuddenDeath: round > 5,
      hasKicked: s.hasKicked,
      diveReady: s.keeper.diveCooldown <= 0.02,
    });
  };

  const spawnBurst = (cx: number, cy: number, colors: string[], count: number, power = 1) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 4.5) * power;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.9 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  };

  const spawnCrowdConfetti = (side: 'home' | 'away', colors: string[]) => {
    for (const sp of crowdRef.current) {
      if (sp.side !== side) continue;
      if (Math.random() > 0.14) continue;
      particlesRef.current.push({
        x: sp.x,
        y: sp.y,
        vx: (sp.x > GOAL_LINE_X ? -1 : sp.x < PITCH_LEFT ? 1 : (Math.random() - 0.5) * 2) * (0.8 + Math.random() * 2.0),
        vy: (sp.y < 0 ? 1 : -1) * (0.8 + Math.random() * 2.4),
        size: 3 + Math.random() * 3.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife: 1.0 + Math.random() * 0.7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  };

  const setupTurn = (shooterSide: 'home' | 'away') => {
    const s = simRef.current;
    s.stage = 'live';
    s.shooterSide = shooterSide;
    s.ball = { x: SPOT_X, y: SPOT_Y, vx: 0, vy: 0, spin: 0 };
    s.kicker = { x: SPOT_X - 115, y: 0, vx: 0, vy: 0, kickFlash: 0, kickCooldown: 0 };
    s.keeper = {
      x: GOAL_LINE_X - 20,
      y: 0,
      vx: 0,
      vy: 0,
      diveTimer: 0,
      diveCooldown: 0,
      diveVx: 0,
      diveVy: 0,
    };
    s.hasKicked = false;
    s.postHit = false;
    s.keeperTouched = false;
    s.postContactTimer = 0;
    s.turnClock = TURN_SHOT_CLOCK;
    s.resultTimer = 0;
    s.lastOutcome = null;
    s.lastCheeringSide = null;
    const diff = config.difficulty;
    const isHard = diff === 'legendary' || diff === 'world_class';
    const styleRoll = Math.random();
    if (diff === 'legendary') {
      s.cpuRunStyle =
        styleRoll < 0.34
          ? 'stutter_read'
          : styleRoll < 0.64
            ? 'feint_switch'
            : styleRoll < 0.84
              ? 'power_drive'
              : 'placed_side';
    } else if (diff === 'world_class') {
      s.cpuRunStyle =
        styleRoll < 0.28
          ? 'stutter_read'
          : styleRoll < 0.56
            ? 'feint_switch'
            : styleRoll < 0.8
              ? 'power_drive'
              : 'placed_side';
    } else if (diff === 'pro') {
      s.cpuRunStyle =
        styleRoll < 0.22
          ? 'stutter_read'
          : styleRoll < 0.48
            ? 'feint_switch'
            : styleRoll < 0.74
              ? 'placed_side'
              : 'power_drive';
    } else {
      s.cpuRunStyle =
        styleRoll < 0.14
          ? 'stutter_read'
          : styleRoll < 0.34
            ? 'feint_switch'
            : styleRoll < 0.7
              ? 'placed_side'
              : 'power_drive';
    }
    s.cpuDelay =
      s.cpuRunStyle === 'power_drive'
        ? 0.16 + Math.random() * 0.2
        : s.cpuRunStyle === 'stutter_read'
          ? 0.38 + Math.random() * 0.45
          : 0.32 + Math.random() * 0.58;
    s.cpuStutterDone = false;
    s.cpuStutterTimer = 0;
    s.cpuFeintDone = s.cpuRunStyle !== 'feint_switch';
    s.cpuSwitchChecked = false;
    s.cpuKeeperVelAvg = 0;
    s.cpuRunOffsetY = (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 38);
    s.cpuGkCommitted = false;
    s.cpuGkReactTimer = 0.2;
    s.cpuGkGuessY = 0;
    s.cpuDived = false;

    // Pick initial corner while avoiding predictable repeats (with occasional double-bluff on higher diff)
    const doubleBluffChance = diff === 'legendary' ? 0.38 : diff === 'world_class' ? 0.3 : 0.22;
    let side: 'top' | 'bottom' | 'center';
    const rSide = Math.random();
    if (s.cpuLastCornerSide === 'top' && rSide > doubleBluffChance) {
      side = rSide < 0.84 ? 'bottom' : 'center';
    } else if (s.cpuLastCornerSide === 'bottom' && rSide > doubleBluffChance) {
      side = rSide < 0.84 ? 'top' : 'center';
    } else {
      side = rSide < 0.43 ? 'top' : rSide < 0.86 ? 'bottom' : 'center';
    }
    const tightMin = isHard ? 0.68 : diff === 'pro' ? 0.6 : 0.5;
    const tightSpan = isHard ? 0.19 : diff === 'pro' ? 0.22 : 0.24;
    if (side === 'top') {
      s.cpuTargetY = -GOAL_HALF_H * (tightMin + Math.random() * tightSpan);
      s.cpuDecoyY = GOAL_HALF_H * (0.48 + Math.random() * 0.3);
    } else if (side === 'bottom') {
      s.cpuTargetY = GOAL_HALF_H * (tightMin + Math.random() * tightSpan);
      s.cpuDecoyY = -GOAL_HALF_H * (0.48 + Math.random() * 0.3);
    } else {
      s.cpuTargetY = (Math.random() - 0.5) * 26;
      s.cpuDecoyY = (Math.random() < 0.5 ? -1 : 1) * GOAL_HALF_H * (0.52 + Math.random() * 0.24);
    }
    s.cpuLastCornerSide = side;

    trailRef.current = [];
    syncHud();
  };

  const resetShootout = () => {
    const s = simRef.current;
    s.kicks = [];
    s.homeTakeIdx = 0;
    s.awayTakeIdx = 0;
    s.winner = null;
    s.netRipple = 0;
    s.shake = 0;
    particlesRef.current = [];
    shockwavesRef.current = [];
    trailRef.current = [];
    setupTurn('home');
    sound.playWhistle('start');
  };

  useEffect(() => {
    resetShootout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.homeTeamId, config.awayTeamId, config.mode]);

  // Keyboard bindings (reads user's customizable bindings!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current) return;
      const code = e.code;
      const c = controlsRef.current;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) ||
        Object.values(c.p1).includes(code) ||
        Object.values(c.p2).includes(code)
      ) {
        if (e.target === document.body || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }
      }
      sound.unlock();
      if (!keysRef.current.has(code)) {
        if (code === c.p1.kick || code === c.p1.altKick) pendingKickP1Ref.current = true;
        if (code === c.p2.kick || code === c.p2.altKick) pendingKickP2Ref.current = true;
      }
      keysRef.current.add(code);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main 60Hz physics simulation & Canvas render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTick = 0;

    const readP1 = () => {
      const k = keysRef.current;
      const c = controlsRef.current;
      const p1 = c.p1;
      const dualArrows = config.mode !== 'local_2p' && c.allowArrowsForP1;
      const kp = pendingKickP1Ref.current;
      pendingKickP1Ref.current = false;
      const ti = touchRef.current;
      return {
        up: k.has(p1.up) || (dualArrows && k.has('ArrowUp')) || ti.up,
        down: k.has(p1.down) || (dualArrows && k.has('ArrowDown')) || ti.down,
        left: k.has(p1.left) || (dualArrows && k.has('ArrowLeft')) || ti.left,
        right: k.has(p1.right) || (dualArrows && k.has('ArrowRight')) || ti.right,
        kick: k.has(p1.kick) || k.has(p1.altKick) || ti.kick,
        kickPressed: kp,
      };
    };

    const readP2 = () => {
      const k = keysRef.current;
      const p2 = controlsRef.current.p2;
      const kp = pendingKickP2Ref.current;
      pendingKickP2Ref.current = false;
      return {
        up: k.has(p2.up),
        down: k.has(p2.down),
        left: k.has(p2.left),
        right: k.has(p2.right),
        kick: k.has(p2.kick) || k.has(p2.altKick),
        kickPressed: kp,
      };
    };

    const resolveCirclePost = (body: { x: number; y: number; vx: number; vy: number }, r: number, px: number, py: number, pr: number, bounce: number) => {
      const dx = body.x - px;
      const dy = body.y - py;
      const dist = Math.hypot(dx, dy);
      const minD = r + pr;
      if (dist > 0.0001 && dist < minD) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minD - dist;
        body.x += nx * overlap;
        body.y += ny * overlap;
        const vn = body.vx * nx + body.vy * ny;
        if (vn < 0) {
          body.vx -= (1 + bounce) * vn * nx;
          body.vy -= (1 + bounce) * vn * ny;
          return Math.abs(vn);
        }
      }
      return 0;
    };

    const resolveCircleCircle = (
      a: { x: number; y: number; vx: number; vy: number },
      ar: number,
      am: number,
      b: { x: number; y: number; vx: number; vy: number },
      br: number,
      bm: number,
      bounce: number
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minD = ar + br;
      if (dist > 0.0001 && dist < minD) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minD - dist;
        const invA = 1 / am;
        const invB = 1 / bm;
        const invSum = invA + invB;
        a.x -= nx * overlap * (invA / invSum);
        a.y -= ny * overlap * (invA / invSum);
        b.x += nx * overlap * (invB / invSum);
        b.y += ny * overlap * (invB / invSum);

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal < 0) {
          const j = (-(1 + bounce) * velAlongNormal) / invSum;
          a.vx -= j * invA * nx;
          a.vy -= j * invA * ny;
          b.vx += j * invB * nx;
          b.vy += j * invB * ny;
          return Math.abs(velAlongNormal);
        }
      }
      return 0;
    };

    const finalizeTurn = (outcome: KickOutcome) => {
      const s = simRef.current;
      if (s.stage !== 'live') return;
      s.stage = 'result';
      s.lastOutcome = outcome;
      s.resultTimer = 1.9;
      const { taker } = getActivePlayers(s.shooterSide, s.homeTakeIdx, s.awayTakeIdx);
      s.kicks.push({
        side: s.shooterSide,
        round: s.kicks.filter((k) => k.side === s.shooterSide).length + 1,
        outcome,
        takerName: taker?.shortName ?? 'Striker',
        takerNum: taker?.number ?? 9,
      });
      if (s.shooterSide === 'home') s.homeTakeIdx++;
      else s.awayTakeIdx++;

      const shooterKit = s.shooterSide === 'home' ? homeKit : awayKit;
      const keeperSide: 'home' | 'away' = s.shooterSide === 'home' ? 'away' : 'home';
      const keeperKit = keeperSide === 'home' ? homeKit : awayKit;

      if (outcome === 'goal') {
        s.lastCheeringSide = s.shooterSide;
        s.resultTimer = 2.35;
        s.celebrationElapsed = 0;
        const allCelebs: GoalCelebrationType[] = ['knee_slide', 'siuuu', 'corner_flag', 'arms_wide', 'spin_dance', 'shush'];
        const pool = allCelebs.filter((c) => c !== s.activeCelebration);
        s.activeCelebration = pool[Math.floor(Math.random() * pool.length)];
        s.celebrationLine = pickCelebrationQuote(s.activeCelebration);
        const sideSign = s.kicker.y >= 0 ? 1 : -1;
        s.celebrationTarget =
          s.activeCelebration === 'corner_flag' || s.activeCelebration === 'knee_slide'
            ? { x: GOAL_LINE_X - 42, y: sideSign * (PITCH_BOTTOM - 32) }
            : { x: 120, y: sideSign * (PITCH_BOTTOM - 56) };
        s.netRipple = 1;
        s.netRippleY = s.ball.y;
        s.shake = 9;
        const colors = [shooterKit.primary, shooterKit.secondary, '#FFFFFF', '#FACC15', '#1DB954'];
        spawnBurst(s.ball.x, s.ball.y, colors, 42, 1.15);
        spawnCrowdConfetti(s.shooterSide, colors);
        shockwavesRef.current.push({ x: s.ball.x, y: s.ball.y, r: 10, maxR: 130, alpha: 0.9, color: '#FFFFFF' });
        sound.playGoal();
      } else if (outcome === 'saved') {
        s.lastCheeringSide = keeperSide;
        s.shake = 4.5;
        const colors = [keeperKit.primary, '#FFFFFF', '#1DB954'];
        spawnCrowdConfetti(keeperSide, colors);
        sound.playWall();
      } else if (outcome === 'post') {
        s.shake = 6;
        sound.playPost(0.85);
      } else {
        sound.playWall();
      }

      s.winner = computeShootoutWinner(s.kicks);
      syncHud();
    };

    const stepPhysics = (dt: number) => {
      const s = simRef.current;
      s.time += dt;

      // Update FX particles
      s.netRipple = Math.max(0, s.netRipple - dt * 1.4);
      s.shake = Math.max(0, s.shake - dt * 20);
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.95;
        pt.vy *= 0.95;
        pt.rot += pt.vrot * dt;
      }
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
        sw.alpha -= dt * 2.2;
        if (sw.alpha <= 0) shockwavesRef.current.splice(i, 1);
      }
      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].alpha -= dt * 2.6;
        if (trailRef.current[i].alpha <= 0) trailRef.current.splice(i, 1);
      }

      if (s.stage === 'result') {
        // Keep subtle ball/player glide during celebration!
        s.ball.x += s.ball.vx;
        s.ball.y += s.ball.vy;
        s.ball.vx *= 0.94;
        s.ball.vy *= 0.94;
        // Contain scored ball inside net & animate kicker goal celebration!
        if (s.lastOutcome === 'goal') {
          s.ball.x = Math.min(GOAL_LINE_X + GOAL_DEPTH - BALL_R, s.ball.x);
          s.ball.y = Math.max(-GOAL_HALF_H + BALL_R, Math.min(GOAL_HALF_H - BALL_R, s.ball.y));
          s.celebrationElapsed += dt;
          const ce = s.celebrationElapsed;
          const dx = s.celebrationTarget.x - s.kicker.x;
          const dy = s.celebrationTarget.y - s.kicker.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (s.activeCelebration === 'knee_slide') {
            if (ce < 0.65 && dist > 20) {
              s.kicker.vx += (dx / dist) * PLAYER_ACCEL * 1.15;
              s.kicker.vy += (dy / dist) * PLAYER_ACCEL * 1.15;
            }
            s.kicker.vx *= 0.97;
            s.kicker.vy *= 0.97;
          } else if (s.activeCelebration === 'spin_dance' || s.activeCelebration === 'corner_flag') {
            if (ce < 0.55 && dist > 26) {
              s.kicker.vx += (dx / dist) * PLAYER_ACCEL * 1.12;
              s.kicker.vy += (dy / dist) * PLAYER_ACCEL * 1.12;
            } else {
              const ang = ce * 8;
              s.kicker.vx += Math.cos(ang) * PLAYER_ACCEL * 0.65;
              s.kicker.vy += Math.sin(ang) * PLAYER_ACCEL * 0.65;
            }
            s.kicker.vx *= PLAYER_DAMPING;
            s.kicker.vy *= PLAYER_DAMPING;
          } else {
            if (ce < 0.85 && dist > 22) {
              s.kicker.vx += (dx / dist) * PLAYER_ACCEL * 0.95;
              s.kicker.vy += (dy / dist) * PLAYER_ACCEL * 0.95;
            }
            s.kicker.vx *= 0.92;
            s.kicker.vy *= 0.92;
          }
          s.kicker.x = Math.max(PITCH_LEFT + KICKER_R, Math.min(GOAL_LINE_X - KICKER_R - 8, s.kicker.x + s.kicker.vx));
          s.kicker.y = Math.max(PITCH_TOP + KICKER_R, Math.min(PITCH_BOTTOM - KICKER_R, s.kicker.y + s.kicker.vy));
        }
        s.resultTimer -= dt;
        if (s.resultTimer <= 0) {
          if (s.winner) {
            s.stage = 'finished';
            sound.playWhistle('end');
            const wKit = s.winner === 'home' ? homeKit : awayKit;
            spawnBurst(0, 0, [wKit.primary, wKit.secondary, '#1DB954', '#FACC15'], 64, 1.35);
            syncHud();
          } else {
            setupTurn(s.shooterSide === 'home' ? 'away' : 'home');
          }
        }
        return;
      }

      if (s.stage !== 'live') return;

      // Read controls for current roles
      const p1 = readP1();
      const p2 = config.mode === 'local_2p' ? readP2() : null;

      let shooterInp = { up: false, down: false, left: false, right: false, kick: false, kickPressed: false };
      let keeperInp = { up: false, down: false, left: false, right: false, kick: false, kickPressed: false };
      let shooterIsCpu = false;
      let keeperIsCpu = false;

      if (config.mode === 'local_2p' && p2) {
        if (s.shooterSide === 'home') {
          shooterInp = p1;
          keeperInp = p2;
        } else {
          shooterInp = p2;
          keeperInp = p1;
        }
      } else {
        if (s.shooterSide === userSide) {
          shooterInp = p1;
          keeperIsCpu = true;
        } else {
          keeperInp = p1;
          shooterIsCpu = true;
        }
      }

      // --- CPU SHOOTER (100% honest disc physics — real feints, stutters, keeper-reading & body angles!) ---
      if (shooterIsCpu && !s.hasKicked) {
        // Track smoothed keeper lateral velocity so the bot notices early leans & dives
        s.cpuKeeperVelAvg = s.cpuKeeperVelAvg * 0.86 + s.keeper.vy * 0.14;

        const diff = config.difficulty;
        const readProb =
          diff === 'legendary' ? 0.88 : diff === 'world_class' ? 0.72 : diff === 'pro' ? 0.5 : 0.28;
        const { taker } = getActivePlayers(s.shooterSide, s.homeTakeIdx, s.awayTakeIdx);
        const takerIqBoost = Math.max(0, ((taker?.shooting ?? 80) - 70) / 100) * 0.1;
        const alignReq =
          diff === 'legendary' ? 0.986 : diff === 'world_class' ? 0.976 : diff === 'pro' ? 0.962 : 0.942;

        const pickSmartCorner = () => {
          const gkY = s.keeper.y;
          const gkVel = s.cpuKeeperVelAvg;
          const gkDiving = s.keeper.diveTimer > 0.02;
          const gkCommitY = gkY + gkVel * (gkDiving ? 28 : 18);
          const cornerDepth =
            diff === 'legendary'
              ? 0.72 + Math.random() * 0.16
              : diff === 'world_class'
                ? 0.67 + Math.random() * 0.18
                : diff === 'pro'
                  ? 0.6 + Math.random() * 0.2
                  : 0.5 + Math.random() * 0.22;

          if (Math.abs(gkCommitY) > 40 || Math.abs(gkVel) > 1.8 || gkDiving) {
            // Keeper committed sideways — roll calmly down the middle sometimes, otherwise open corner
            if ((Math.abs(gkVel) > 1.9 || gkDiving) && Math.abs(gkY) > 22 && Math.random() < 0.18) {
              s.cpuTargetY = (Math.random() - 0.5) * 18;
              s.cpuLastCornerSide = 'center';
            } else {
              const openSign = gkCommitY >= 0 ? -1 : 1;
              s.cpuTargetY = openSign * GOAL_HALF_H * cornerDepth;
              s.cpuLastCornerSide = openSign < 0 ? 'top' : 'bottom';
            }
          } else if (Math.abs(gkY - s.cpuTargetY) < 58) {
            // Keeper is camping directly on the planned corner — physically step around to the open side
            const openSign = gkY >= 0 ? -1 : 1;
            s.cpuTargetY = openSign * GOAL_HALF_H * cornerDepth;
            s.cpuLastCornerSide = openSign < 0 ? 'top' : 'bottom';
          }
        };

        const dxGoalTrue = GOAL_LINE_X - s.ball.x;
        const dyGoalTrue = s.cpuTargetY - s.ball.y;
        const glTrue = Math.hypot(dxGoalTrue, dyGoalTrue) || 1;
        const tx = dxGoalTrue / glTrue;
        const ty = dyGoalTrue / glTrue;

        if (s.cpuDelay > 0) {
          s.cpuDelay -= dt;
          // Natural subtle pre-run positioning
          const waitShift = Math.sin(s.time * 2.5) * 8;
          shooterInp.up = s.kicker.y > waitShift + 8;
          shooterInp.down = s.kicker.y < waitShift - 8;
        } else {
          const distBall = Math.hypot(s.ball.x - s.kicker.x, s.ball.y - s.kicker.y);

          // Mid-run stutter step (like real hop-pause penalties) to bait an early dive
          if (s.cpuRunStyle === 'stutter_read' && !s.cpuStutterDone && distBall < 82 && distBall > 48) {
            s.cpuStutterDone = true;
            s.cpuStutterTimer = 0.28 + Math.random() * 0.22;
          }

          if (s.cpuStutterTimer > 0) {
            s.cpuStutterTimer -= dt;
            // Brake cleanly, watch the keeper, and commit to the open corner
            shooterInp.left = s.kicker.vx > 0.22;
            shooterInp.right = false;
            shooterInp.up = false;
            shooterInp.down = false;
            if (s.cpuStutterTimer <= 0 && Math.random() < Math.min(0.95, readProb + takerIqBoost)) {
              pickSmartCorner();
              s.cpuSwitchChecked = true;
            }
          } else {
            // Release feint when reaching the strike zone, then visibly arc around to the true line
            if (!s.cpuFeintDone && distBall < 66) {
              s.cpuFeintDone = true;
              if (Math.random() < Math.min(0.96, readProb + takerIqBoost)) {
                pickSmartCorner();
                s.cpuSwitchChecked = true;
              }
            } else if (!s.cpuSwitchChecked && distBall < 74) {
              s.cpuSwitchChecked = true;
              if (Math.random() < Math.min(0.96, readProb + takerIqBoost)) {
                pickSmartCorner();
              }
            }

            // Use decoy angle until feint releases, otherwise align strictly behind the true shot line
            const aimY = !s.cpuFeintDone ? s.cpuDecoyY : s.cpuTargetY;
            const dxGoal = GOAL_LINE_X - s.ball.x;
            const dyGoal = aimY - s.ball.y;
            const gl = Math.hypot(dxGoal, dyGoal) || 1;
            const ax = dxGoal / gl;
            const ay = dyGoal / gl;

            // Current angle alignment relative to ball
            const bxFromKicker = (s.ball.x - s.kicker.x) / (distBall || 1);
            const byFromKicker = (s.ball.y - s.kicker.y) / (distBall || 1);
            const curAlignDot = bxFromKicker * ax + byFromKicker * ay;

            // If we need to swing around to the opposite side (e.g. after keeper moved or feint),
            // orbit cleanly behind the penalty spot so we never bump the ball early!
            let targetX: number;
            let targetY: number;
            if (curAlignDot < 0.82 && distBall < 60) {
              targetX = s.ball.x - ax * 56;
              targetY = s.ball.y - ay * 56;
            } else if (s.cpuRunStyle === 'power_drive' && distBall > 62) {
              targetX = s.ball.x - ax * 48;
              targetY = s.ball.y - ay * 48;
            } else if (s.cpuRunStyle === 'placed_side' && distBall > 52) {
              targetX = s.ball.x - ax * 44;
              targetY = s.ball.y - ay * 44 + s.cpuRunOffsetY * 0.22;
            } else {
              const strikePad = KICKER_R + BALL_R + 2;
              targetX = s.ball.x - ax * strikePad;
              targetY = s.ball.y - ay * strikePad;
            }

            // Controlled deceleration on placed shots vs full charge on power drives
            const deadzone = s.cpuRunStyle === 'placed_side' && distBall < 48 ? 2.5 : 4;
            shooterInp.left = s.kicker.x > targetX + deadzone;
            shooterInp.right = s.kicker.x < targetX - deadzone;
            shooterInp.up = s.kicker.y > targetY + deadzone;
            shooterInp.down = s.kicker.y < targetY - deadzone;

            // Check actual physical normal + kicker momentum transfer to match normal physics 100%!
            const baseMag = KICK_STRENGTH * (0.92 + ((taker?.shooting ?? 82) / 100) * 0.18);
            const predVx = bxFromKicker * baseMag + s.kicker.vx * 0.2;
            const predVy = byFromKicker * baseMag + s.kicker.vy * 0.2;
            const predLen = Math.hypot(predVx, predVy) || 1;
            const predDot = (predVx / predLen) * tx + (predVy / predLen) * ty;

            const readyToStrike =
              s.cpuFeintDone &&
              distBall <= KICK_REACH - 1.0 &&
              s.kicker.x < s.ball.x - 5 &&
              predDot >= alignReq;
            const clockEmergency = s.turnClock < 2.2 && distBall <= KICK_REACH && s.kicker.x < s.ball.x - 2;

            if (readyToStrike || clockEmergency) {
              shooterInp.kickPressed = true;
              shooterInp.kick = true;
            }
          }
        }
      }

      // --- CPU GOALKEEPER (balanced speed, reaction delay, and guessing) ---
      if (keeperIsCpu) {
        const readChance =
          config.difficulty === 'legendary'
            ? 0.82
            : config.difficulty === 'world_class'
              ? 0.72
              : config.difficulty === 'pro'
                ? 0.6
                : 0.48;
        const reactDelay =
          config.difficulty === 'legendary'
            ? 0.06
            : config.difficulty === 'world_class'
              ? 0.09
              : config.difficulty === 'pro'
                ? 0.13
                : 0.18;

        let targetY = 0;
        if (!s.hasKicked) {
          // Stay calmly centered while taker lines up (no telepathic shadowing)
          targetY = Math.sin(s.time * 2.2) * 14;
        } else if (s.ball.vx > 1.2) {
          if (!s.cpuGkCommitted) {
            s.cpuGkCommitted = true;
            s.cpuGkReactTimer = reactDelay;
            const timeToGoal = (GOAL_LINE_X - s.ball.x) / Math.max(0.5, s.ball.vx);
            const predY = Math.max(-GOAL_HALF_H + 14, Math.min(GOAL_HALF_H - 14, s.ball.y + s.ball.vy * timeToGoal));
            if (Math.random() < readChance) {
              // Good read, with realistic margin so razor-sharp corners can still beat them
              s.cpuGkGuessY = predY + (Math.random() - 0.5) * 26;
            } else {
              // Wrong-way guess!
              const wrongDir = predY >= 0 ? -1 : 1;
              s.cpuGkGuessY = wrongDir * (GOAL_HALF_H * (0.38 + Math.random() * 0.3));
            }
          }
          if (s.cpuGkReactTimer > 0) {
            s.cpuGkReactTimer -= dt;
            targetY = s.keeper.y;
          } else {
            targetY = Math.max(-GOAL_HALF_H + 14, Math.min(GOAL_HALF_H - 14, s.cpuGkGuessY));
          }
        }
        keeperInp.up = s.keeper.y > targetY + 6;
        keeperInp.down = s.keeper.y < targetY - 6;
        keeperInp.right = s.keeper.x < GOAL_LINE_X - 24;
        keeperInp.left = s.keeper.x > GOAL_LINE_X - 16;
        if (
          s.hasKicked &&
          !s.cpuDived &&
          s.cpuGkReactTimer <= 0 &&
          s.ball.vx > 3.0 &&
          Math.abs(targetY - s.keeper.y) > 22 &&
          s.keeper.diveCooldown <= 0
        ) {
          keeperInp.kickPressed = true;
          s.cpuDived = true;
        }
      }

      // Apply kicker movement
      let kax = (shooterInp.right ? 1 : 0) - (shooterInp.left ? 1 : 0);
      let kay = (shooterInp.down ? 1 : 0) - (shooterInp.up ? 1 : 0);
      const kaLen = Math.hypot(kax, kay);
      if (kaLen > 0) {
        const accel = shooterInp.kick ? KICK_ACCEL : PLAYER_ACCEL;
        s.kicker.vx += (kax / kaLen) * accel;
        s.kicker.vy += (kay / kaLen) * accel;
      }
      s.kicker.vx *= PLAYER_DAMPING;
      s.kicker.vy *= PLAYER_DAMPING;
      s.kicker.x += s.kicker.vx;
      s.kicker.y += s.kicker.vy;
      // Keep kicker inside playable pitch and behind the penalty spot until kicked
      const maxKickerX = s.hasKicked ? GOAL_LINE_X - KICKER_R - 4 : SPOT_X + 4;
      s.kicker.x = Math.max(PITCH_LEFT + KICKER_R, Math.min(maxKickerX, s.kicker.x));
      s.kicker.y = Math.max(PITCH_TOP + KICKER_R, Math.min(PITCH_BOTTOM - KICKER_R, s.kicker.y));
      s.kicker.kickFlash = Math.max(0, s.kicker.kickFlash - dt * 5);
      s.kicker.kickCooldown = Math.max(0, s.kicker.kickCooldown - dt);

      // Apply balanced goalkeeper movement + dive burst
      s.keeper.diveTimer = Math.max(0, s.keeper.diveTimer - dt);
      s.keeper.diveCooldown = Math.max(0, s.keeper.diveCooldown - dt);

      let gax = (keeperInp.right ? 1 : 0) - (keeperInp.left ? 1 : 0);
      let gay = (keeperInp.down ? 1 : 0) - (keeperInp.up ? 1 : 0);
      const gaLen = Math.hypot(gax, gay);

      if (keeperInp.kickPressed && s.keeper.diveCooldown <= 0) {
        const dx = gaLen > 0 ? gax / gaLen : 0;
        const dy = gaLen > 0 ? gay / gaLen : s.ball.y >= s.keeper.y ? 1 : -1;
        s.keeper.diveVx = dx * DIVE_IMPULSE;
        s.keeper.diveVy = dy * DIVE_IMPULSE;
        s.keeper.vx = s.keeper.diveVx;
        s.keeper.vy = s.keeper.diveVy;
        s.keeper.diveTimer = DIVE_DURATION;
        s.keeper.diveCooldown = DIVE_COOLDOWN;
        shockwavesRef.current.push({
          x: s.keeper.x,
          y: s.keeper.y,
          r: 10,
          maxR: 38,
          alpha: 0.72,
          color: '#FDE047',
        });
        sound.playClick();
      }

      if (gaLen > 0 && s.keeper.diveTimer <= 0.1) {
        const cpuSpeedFactor = keeperIsCpu
          ? config.difficulty === 'legendary'
            ? 1.02
            : config.difficulty === 'world_class'
              ? 0.94
              : config.difficulty === 'pro'
                ? 0.86
                : 0.76
          : 0.96;
        const gkAccel = PLAYER_ACCEL * cpuSpeedFactor;
        s.keeper.vx += (gax / gaLen) * gkAccel;
        s.keeper.vy += (gay / gaLen) * gkAccel;
      }
      const gkDamping = s.keeper.diveTimer > 0 ? 0.955 : PLAYER_DAMPING;
      s.keeper.vx *= gkDamping;
      s.keeper.vy *= gkDamping;
      s.keeper.x += s.keeper.vx;
      s.keeper.y += s.keeper.vy;
      // Keep goalkeeper realistically along goal mouth / 6-yard area
      s.keeper.x = Math.max(GOAL_LINE_X - 82, Math.min(GOAL_LINE_X + 6, s.keeper.x));
      s.keeper.y = Math.max(-GOAL_HALF_H - 12, Math.min(GOAL_HALF_H + 12, s.keeper.y));

      // Kicker single-strike kick impulse (must press Kick; cannot push or dribble!)
      const dbx = s.ball.x - s.kicker.x;
      const dby = s.ball.y - s.kicker.y;
      const distBall = Math.hypot(dbx, dby);
      if (
        !s.hasKicked &&
        (shooterInp.kickPressed || shooterInp.kick) &&
        s.kicker.kickCooldown <= 0 &&
        distBall <= KICK_REACH &&
        distBall > 0.01
      ) {
        const nx = dbx / distBall;
        const ny = dby / distBall;
        const { taker } = getActivePlayers(s.shooterSide, s.homeTakeIdx, s.awayTakeIdx);
        const powerBoost = 0.92 + ((taker?.shooting ?? 82) / 100) * 0.18;
        const kickMag = KICK_STRENGTH * powerBoost;
        s.ball.vx = nx * kickMag + s.kicker.vx * 0.2;
        s.ball.vy = ny * kickMag + s.kicker.vy * 0.2;
        s.kicker.vx -= nx * 0.5;
        s.kicker.vy -= ny * 0.5;
        s.kicker.kickFlash = 1;
        s.kicker.kickCooldown = 0.4;
        s.hasKicked = true;
        s.shake = 2.6;
        shockwavesRef.current.push({
          x: s.ball.x,
          y: s.ball.y,
          r: 8,
          maxR: 40,
          alpha: 0.78,
          color: '#FFFFFF',
        });
        sound.playKick(0.85);
      }

      if (!s.hasKicked) {
        // Ball stays locked completely still on the penalty spot — kicker collides solidly without moving it!
        s.ball.x = SPOT_X;
        s.ball.y = SPOT_Y;
        s.ball.vx = 0;
        s.ball.vy = 0;
        resolveCirclePost(s.kicker, KICKER_R, SPOT_X, SPOT_Y, BALL_R, 0.15);
      } else {
        // Advance ball physics after the strike
        s.ball.x += s.ball.vx;
        s.ball.y += s.ball.vy;
        const ballSpd = Math.hypot(s.ball.vx, s.ball.vy);
        s.ball.spin += ballSpd * 0.08;
        s.ball.vx *= BALL_DAMPING;
        s.ball.vy *= BALL_DAMPING;

        if (ballSpd > 3.2) {
          trailRef.current.push({ x: s.ball.x, y: s.ball.y, alpha: Math.min(0.62, ballSpd / 11) });
          if (trailRef.current.length > 14) trailRef.current.shift();
        }
      }

      // Goalkeeper <-> Ball collisions (kicker cannot push/chase-dribble the ball!)
      const gkBounce = s.keeper.diveTimer > 0 ? 0.92 : 0.8;
      let keeperImpact = resolveCircleCircle(
        s.keeper,
        KEEPER_R,
        PLAYER_MASS * 1.4,
        s.ball,
        BALL_R,
        BALL_MASS,
        gkBounce
      );
      if (s.keeper.diveTimer > 0.04) {
        const dlen = Math.hypot(s.keeper.diveVx, s.keeper.diveVy) || 1;
        const hand = {
          x: s.keeper.x + (s.keeper.diveVx / dlen) * (KEEPER_R * 0.72),
          y: s.keeper.y + (s.keeper.diveVy / dlen) * (KEEPER_R * 0.72),
          vx: s.keeper.vx,
          vy: s.keeper.vy,
        };
        const handImpact = resolveCircleCircle(hand, 11.5, PLAYER_MASS * 1.1, s.ball, BALL_R, BALL_MASS, 0.92);
        if (handImpact > keeperImpact) keeperImpact = handImpact;
      }
      if (keeperImpact > 0.2) {
        s.keeperTouched = true;
        s.hasKicked = true;
        sound.playWall();
        shockwavesRef.current.push({ x: s.ball.x, y: s.ball.y, r: 6, maxR: 28, alpha: 0.65, color: '#38BDF8' });
      }

      // Player <-> Player separation
      resolveCircleCircle(s.kicker, KICKER_R, PLAYER_MASS, s.keeper, KEEPER_R, PLAYER_MASS * 1.2, 0.4);

      // Circular Goalpost collisions
      for (const py of [-GOAL_HALF_H, GOAL_HALF_H]) {
        const postImp = resolveCirclePost(s.ball, BALL_R, GOAL_LINE_X, py, POST_RADIUS, 0.78);
        if (postImp > 0.4) {
          s.postHit = true;
          s.shake = 5.5;
          shockwavesRef.current.push({ x: GOAL_LINE_X, y: py, r: 6, maxR: 34, alpha: 0.85, color: '#FDE047' });
          sound.playPost(Math.min(1, postImp / 5));
        }
        resolveCirclePost(s.keeper, KEEPER_R, GOAL_LINE_X, py, POST_RADIUS, 0.3);
        resolveCirclePost(s.kicker, KICKER_R, GOAL_LINE_X, py, POST_RADIUS, 0.3);
      }

      // Touchline wall bounces (top/bottom/left)
      if (s.ball.y < PITCH_TOP + BALL_R) {
        s.ball.y = PITCH_TOP + BALL_R;
        s.ball.vy = Math.abs(s.ball.vy) * 0.6;
        sound.playWall();
      } else if (s.ball.y > PITCH_BOTTOM - BALL_R) {
        s.ball.y = PITCH_BOTTOM - BALL_R;
        s.ball.vy = -Math.abs(s.ball.vy) * 0.6;
        sound.playWall();
      }
      if (s.ball.x < PITCH_LEFT + BALL_R) {
        s.ball.x = PITCH_LEFT + BALL_R;
        s.ball.vx = Math.abs(s.ball.vx) * 0.6;
        sound.playWall();
      }

      // --- Goal / Save / Post / Wide Outcome Resolution ---
      // 1. Goal: ball crosses goal line strictly between the posts
      if (s.ball.x > GOAL_LINE_X + BALL_R * 0.65 && Math.abs(s.ball.y) < GOAL_HALF_H - POST_RADIUS * 0.35) {
        finalizeTurn('goal');
        return;
      }

      // 2. Missed wide: ball crosses goal line outside the posts
      if (s.ball.x > GOAL_LINE_X + BALL_R * 0.5 && Math.abs(s.ball.y) >= GOAL_HALF_H) {
        finalizeTurn('wide');
        return;
      }

      // 3. Rebound / Saved / Slowed after shot or post/keeper contact
      if (s.hasKicked || s.keeperTouched || s.postHit) {
        if (s.keeperTouched || s.postHit) {
          s.postContactTimer += dt;
          if (s.postContactTimer > 0.72 || s.ball.vx < -0.5) {
            finalizeTurn(s.keeperTouched ? 'saved' : 'post');
            return;
          }
        } else if (Math.hypot(s.ball.vx, s.ball.vy) < 0.45 && s.ball.x > SPOT_X + 12) {
          finalizeTurn('wide');
          return;
        }
      }

      // 4. Turn shot clock timeout
      s.turnClock -= dt;
      if (s.turnClock <= 0) {
        finalizeTurn('wide');
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      accumulator += dt;
      while (accumulator >= FIXED_DT) {
        stepPhysics(FIXED_DT);
        accumulator -= FIXED_DT;
      }

      // Render penalty arena at full widescreen pitch scale
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(220, Math.floor(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const theme = PITCH_THEMES[config.themeId ?? 'night_stadium'] ?? PITCH_THEMES.night_stadium;
          const s = simRef.current;

          ctx.fillStyle = theme.outerBg;
          ctx.fillRect(0, 0, w, h);

          // Full-size pitch scale edge-to-edge matching normal gameplay!
          const scale = Math.min(w / WORLD_W, h / WORLD_H);
          const sx = (Math.random() - 0.5) * s.shake;
          const sy = (Math.random() - 0.5) * s.shake;

          ctx.save();
          ctx.translate(w / 2 + sx + 24 * scale, h / 2 + sy);
          ctx.scale(scale, scale);

          // 1. Slim tiered stands with wide open turf apron around the pitch (NO coaches!)
          const apronY = 48;
          const apronX = 40;
          const standDepth = 26;
          const standLeft = PITCH_LEFT - apronX - standDepth;
          const standRight = GOAL_LINE_X + GOAL_DEPTH + apronX + standDepth;
          const standTop = PITCH_TOP - apronY - standDepth;
          const standBottom = PITCH_BOTTOM + apronY + standDepth;

          ctx.fillStyle = '#18212C';
          ctx.fillRect(standLeft, standTop, standRight - standLeft, standBottom - standTop);
          ctx.fillStyle = theme.outerBg;
          ctx.fillRect(
            PITCH_LEFT - apronX,
            PITCH_TOP - apronY,
            GOAL_LINE_X + GOAL_DEPTH - PITCH_LEFT + apronX * 2,
            PITCH_BOTTOM - PITCH_TOP + apronY * 2
          );
          ctx.strokeStyle = 'rgba(255,255,255,0.24)';
          ctx.lineWidth = 2;
          ctx.strokeRect(
            PITCH_LEFT - apronX,
            PITCH_TOP - apronY,
            GOAL_LINE_X + GOAL_DEPTH - PITCH_LEFT + apronX * 2,
            PITCH_BOTTOM - PITCH_TOP + apronY * 2
          );

          // Step lines (2 slim rows)
          ctx.strokeStyle = 'rgba(255,255,255,0.05)';
          ctx.lineWidth = 1.4;
          for (let i = 1; i <= 2; i++) {
            const yt = PITCH_TOP - apronY - i * 10;
            const yb = PITCH_BOTTOM + apronY + i * 10;
            ctx.beginPath();
            ctx.moveTo(standLeft, yt);
            ctx.lineTo(standRight, yt);
            ctx.moveTo(standLeft, yb);
            ctx.lineTo(standRight, yb);
            ctx.stroke();
          }

          // Stand reaction flash on goal or save
          if (s.stage === 'result' && s.lastCheeringSide) {
            const pulse = 0.14 + Math.abs(Math.sin(s.time * 10)) * 0.2;
            ctx.fillStyle = `rgba(255,255,255,${pulse * 0.45})`;
            if (s.lastCheeringSide === 'home') {
              ctx.fillRect(standLeft, standTop, (standRight - standLeft) * 0.55, standDepth);
              ctx.fillRect(standLeft, PITCH_BOTTOM + apronY, (standRight - standLeft) * 0.55, standDepth);
            } else {
              ctx.fillRect(standLeft + (standRight - standLeft) * 0.45, standTop, (standRight - standLeft) * 0.55, standDepth);
              ctx.fillRect(GOAL_LINE_X + GOAL_DEPTH + apronX, standTop, standDepth, standBottom - standTop);
            }
          }

          // Draw animated spectators (jumping wildly + waving arms & scarves when their team scores/saves!)
          const celebrating = (s.stage === 'result' && s.lastCheeringSide !== null) || s.stage === 'finished';
          for (const sp of crowdRef.current) {
            const isCheering =
              (s.stage === 'finished' && (s.winner === null || sp.side === s.winner)) ||
              (s.stage === 'result' && s.lastCheeringSide !== null && sp.side === s.lastCheeringSide);
            const isDejected = celebrating && !isCheering;
            const bounce = isCheering
              ? -Math.abs(Math.sin(s.time * 13 + sp.phase)) * 6.5
              : isDejected
                ? 1.5
                : Math.sin(s.time * 1.9 + sp.phase) * 0.9;
            const cx = sp.x;
            const cy = sp.y + bounce;

            if (isCheering) {
              const wave = Math.sin(s.time * 16 + sp.phase * 1.7) * 3.5;
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(cx - sp.size * 0.85, cy - 1);
              ctx.lineTo(cx - sp.size * 1.45, cy - sp.size * 1.6 + wave * 0.4);
              ctx.moveTo(cx + sp.size * 0.85, cy - 1);
              ctx.lineTo(cx + sp.size * 1.45, cy - sp.size * 1.6 - wave * 0.4);
              ctx.stroke();

              if (Math.floor(sp.phase * 10) % 3 === 0) {
                ctx.strokeStyle = sp.color;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(cx - sp.size * 1.5, cy - sp.size * 1.75 + wave * 0.5);
                ctx.lineTo(cx + sp.size * 1.5, cy - sp.size * 1.75 - wave * 0.5);
                ctx.stroke();
              }
            }

            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(cx, cy, sp.size, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isCheering ? '#FEF08A' : isDejected ? 'rgba(148,163,184,0.5)' : 'rgba(241,215,190,0.72)';
            ctx.beginPath();
            ctx.arc(cx, cy - 0.5, sp.size * 0.44, 0, Math.PI * 2);
            ctx.fill();
          }

          // Pitch-side perimeter barrier rail
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 2;
          ctx.strokeRect(PITCH_LEFT - 8, PITCH_TOP - 8, GOAL_LINE_X + GOAL_DEPTH - PITCH_LEFT + 16, PITCH_BOTTOM - PITCH_TOP + 16);

          // 2. Mowed striped turf pitch
          const stripes = 10;
          const pW = GOAL_LINE_X - PITCH_LEFT;
          const sw = pW / stripes;
          for (let i = 0; i < stripes; i++) {
            ctx.fillStyle = i % 2 === 0 ? theme.stripeA : theme.stripeB;
            ctx.fillRect(PITCH_LEFT + i * sw, PITCH_TOP, sw + 1, PITCH_BOTTOM - PITCH_TOP);
          }

          // Floodlight glow
          const grad = ctx.createRadialGradient(80, 0, 20, 40, 0, 390);
          grad.addColorStop(0, 'rgba(255,255,255,0.08)');
          grad.addColorStop(1, 'rgba(0,0,0,0.12)');
          ctx.fillStyle = grad;
          ctx.fillRect(PITCH_LEFT, PITCH_TOP, pW, PITCH_BOTTOM - PITCH_TOP);

          // 3. Crisp white penalty box markings
          ctx.strokeStyle = theme.lineColor;
          ctx.lineWidth = 3;
          ctx.strokeRect(PITCH_LEFT, PITCH_TOP, pW, PITCH_BOTTOM - PITCH_TOP);

          // 18-yard penalty box
          ctx.strokeRect(GOAL_LINE_X - 385, -176, 385, 352);
          // 6-yard box
          ctx.strokeRect(GOAL_LINE_X - 104, -148, 104, 296);
          // Penalty arc ("D")
          ctx.beginPath();
          ctx.arc(SPOT_X, SPOT_Y, 96, Math.PI * 0.72, Math.PI * 1.28);
          ctx.stroke();
          // Penalty spot
          ctx.beginPath();
          ctx.arc(SPOT_X, SPOT_Y, 5, 0, Math.PI * 2);
          ctx.fillStyle = theme.lineColor;
          ctx.fill();

          // 4. Right Goal Net with ripple physics
          ctx.fillStyle = 'rgba(0,0,0,0.24)';
          ctx.fillRect(GOAL_LINE_X, -GOAL_HALF_H, GOAL_DEPTH, GOAL_HALF_H * 2);
          ctx.strokeStyle = theme.netColor;
          ctx.lineWidth = 1.2;
          for (let gx = GOAL_LINE_X + 10; gx <= GOAL_LINE_X + GOAL_DEPTH; gx += 10) {
            const rip = s.netRipple * 8 * Math.sin(s.time * 30 + gx * 0.2);
            ctx.beginPath();
            ctx.moveTo(gx + rip * 0.5, -GOAL_HALF_H);
            ctx.lineTo(gx + rip * 0.5, GOAL_HALF_H);
            ctx.stroke();
          }
          for (let gy = -GOAL_HALF_H; gy <= GOAL_HALF_H; gy += 12) {
            const d = Math.abs(gy - s.netRippleY);
            const rip = s.netRipple * Math.max(0, 1 - d / 80) * 12 * Math.sin(s.time * 30);
            ctx.beginPath();
            ctx.moveTo(GOAL_LINE_X, gy);
            ctx.quadraticCurveTo(GOAL_LINE_X + GOAL_DEPTH * 0.5, gy, GOAL_LINE_X + GOAL_DEPTH + rip, gy);
            ctx.stroke();
          }
          ctx.strokeStyle = theme.netFrame;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(GOAL_LINE_X, -GOAL_HALF_H);
          ctx.lineTo(GOAL_LINE_X + GOAL_DEPTH, -GOAL_HALF_H);
          ctx.lineTo(GOAL_LINE_X + GOAL_DEPTH, GOAL_HALF_H);
          ctx.lineTo(GOAL_LINE_X, GOAL_HALF_H);
          ctx.stroke();

          // 5. Ball speed trail & shockwaves
          for (const tr of trailRef.current) {
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, BALL_R * 0.78, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${tr.alpha * 0.4})`;
            ctx.fill();
          }
          for (const swObj of shockwavesRef.current) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, swObj.alpha);
            ctx.strokeStyle = swObj.color;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(swObj.x, swObj.y, swObj.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // 6. Kicker & Goalkeeper discs
          const { taker, keeper } = getActivePlayers(s.shooterSide, s.homeTakeIdx, s.awayTakeIdx);
          const shooterKit = s.shooterSide === 'home' ? homeKit : awayKit;
          const keeperKit: KitColors =
            s.shooterSide === 'home'
              ? { primary: '#F59E0B', secondary: '#B45309', text: '#0B0F14', border: '#0B0F14', pattern: 'solid' }
              : { primary: '#38BDF8', secondary: '#0284C7', text: '#0B0F14', border: '#0B0F14', pattern: 'solid' };

          const shooterRing =
            config.mode === 'local_2p'
              ? s.shooterSide === 'home'
                ? 'rgba(29,185,84,0.85)'
                : 'rgba(56,189,248,0.85)'
              : s.shooterSide === userSide
                ? 'rgba(255,255,255,0.62)'
                : undefined;
          const keeperRing =
            config.mode === 'local_2p'
              ? s.shooterSide === 'home'
                ? 'rgba(56,189,248,0.85)'
                : 'rgba(29,185,84,0.85)'
              : s.shooterSide !== userSide
                ? 'rgba(255,255,255,0.62)'
                : undefined;

          const celebratingGoal = s.stage === 'result' && s.lastOutcome === 'goal';
          const penPose = celebratingGoal
            ? getCelebrationPose(s.activeCelebration, s.celebrationElapsed, true)
            : { offsetY: 0, scale: 1, shadowScale: 1 };

          // Subtle player name labels
          drawKitDisc(ctx, s.keeper.x, s.keeper.y, KEEPER_R, keeperKit, keeper?.number ?? 1, {
            ringColor: keeperRing,
            diveActive: s.keeper.diveTimer > 0.04,
            diveVx: s.keeper.diveVx,
            diveVy: s.keeper.diveVy,
          });
          if (celebratingGoal) {
            drawCelebrationUnderFX(
              ctx,
              s.kicker.x,
              s.kicker.y,
              s.kicker.vx,
              s.kicker.vy,
              KICKER_R,
              shooterKit,
              s.activeCelebration,
              s.celebrationElapsed,
              true
            );
          }
          drawKitDisc(ctx, s.kicker.x, s.kicker.y + penPose.offsetY, KICKER_R * penPose.scale, shooterKit, taker?.number ?? 9, {
            ringColor: celebratingGoal ? '#FACC15' : shooterRing,
            kickFlash: s.kicker.kickFlash,
            emoji: celebratingGoal ? CELEBRATION_EMOJIS[s.activeCelebration] : undefined,
          });
          if (celebratingGoal) {
            drawCelebrationOverFX(
              ctx,
              s.kicker.x,
              s.kicker.y + penPose.offsetY,
              KICKER_R * penPose.scale,
              shooterKit,
              s.activeCelebration,
              s.celebrationElapsed,
              true,
              s.celebrationLine
            );
          }

          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = 'rgba(248,250,252,0.92)';
          ctx.fillText(taker?.shortName ?? '', s.kicker.x, s.kicker.y + KICKER_R + 7);
          ctx.fillText(keeper?.shortName ?? '', s.keeper.x, s.keeper.y + KEEPER_R + 7);

          // 7. Match Ball
          ctx.beginPath();
          ctx.arc(s.ball.x + 2, s.ball.y + 3, BALL_R, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0F172A';
          ctx.stroke();

          const seamX = s.ball.x + Math.cos(s.ball.spin) * 3.5;
          const seamY = s.ball.y + Math.sin(s.ball.spin) * 3.5;
          ctx.beginPath();
          ctx.arc(seamX, seamY, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = '#1E293B';
          ctx.fill();

          // 8. Circular Goalposts (on top for crisp physical look)
          for (const py of [-GOAL_HALF_H, GOAL_HALF_H]) {
            ctx.beginPath();
            ctx.arc(GOAL_LINE_X, py, POST_RADIUS, 0, Math.PI * 2);
            ctx.fillStyle = theme.postColor;
            ctx.fill();
            ctx.lineWidth = 2.4;
            ctx.strokeStyle = '#0B0F14';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(GOAL_LINE_X - 2.5, py - 2.5, 2.4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.fill();
          }

          // 9. Celebration confetti particles
          for (const pt of particlesRef.current) {
            const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            ctx.fillStyle = pt.color;
            ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.66);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      hudTick++;
      if (hudTick % 6 === 0 && simRef.current.stage === 'live') {
        syncHud();
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.themeId, config.homeTeamId, config.awayTeamId, config.mode, config.difficulty]);

  const homeKicks = hud.kicks.filter((k) => k.side === 'home');
  const awayKicks = hud.kicks.filter((k) => k.side === 'away');
  const displaySlots = Math.max(5, homeKicks.length, awayKicks.length);

  const renderDots = (list: ShootoutKickRecord[]) =>
    Array.from({ length: displaySlots }, (_, i) => {
      const k = list[i];
      if (!k) {
        return (
          <span
            key={i}
            className="w-5 h-5 rounded-full border border-white/25 flex items-center justify-center text-[10px] text-slate-600"
            aria-label="Pending"
          >
            ○
          </span>
        );
      }
      if (k.outcome === 'goal') {
        return (
          <span
            key={i}
            className="w-5 h-5 rounded-full bg-[#1DB954] text-[#052E16] font-bold flex items-center justify-center text-[11px]"
            aria-label="Scored"
          >
            ✓
          </span>
        );
      }
      return (
        <span
          key={i}
          className="w-5 h-5 rounded-full bg-rose-500/90 text-white font-bold flex items-center justify-center text-[11px]"
          aria-label="Missed"
        >
          ✗
        </span>
      );
    });

  const shooterTeam = hud.shooterSide === 'home' ? homeTeam : awayTeam;
  const keeperTeam = hud.shooterSide === 'home' ? awayTeam : homeTeam;
  const winningTeam = hud.winner === 'home' ? homeTeam : hud.winner === 'away' ? awayTeam : null;
  const userIsShooting = config.mode === 'vs_cpu' && hud.shooterSide === userSide;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0C1116] text-slate-100 select-none overflow-hidden">
      {/* Top Broadcast Shootout Bar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-[#0E141B]/95 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={config.onExit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit
          </button>
          <span className="hidden md:inline text-xs text-slate-400 truncate max-w-[240px]">
            {config.label}
          </span>
        </div>

        <div className="flex items-center bg-[#151D26] border border-white/10 rounded-md overflow-hidden shadow-lg shrink-0">
          <div className="flex items-center gap-2 pl-3 pr-2.5 py-1.5">
            <TeamCrest team={homeTeam} size={22} />
            <span className="font-display font-bold text-base tracking-wide text-white">{homeTeam.code}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-[#0C1116] font-mono tabular-nums font-bold text-lg text-white border-x border-white/10">
            <span>{hud.homeScore}</span>
            <span className="text-slate-500 text-sm">–</span>
            <span>{hud.awayScore}</span>
          </div>
          <div className="flex items-center gap-2 pl-2.5 pr-3 py-1.5">
            <span className="font-display font-bold text-base tracking-wide text-white">{awayTeam.code}</span>
            <TeamCrest team={awayTeam} size={22} />
          </div>
          <div className="px-3 py-1.5 bg-amber-500 text-slate-950 font-mono tabular-nums font-bold text-xs min-w-[66px] text-center">
            {hud.stage === 'live'
              ? `${Math.ceil(Math.max(0, hud.shotClock))}s`
              : hud.isSuddenDeath
                ? 'SD'
                : 'PENS'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen?.().catch(() => undefined);
              } else {
                document.documentElement.requestFullscreen?.().catch(() => undefined);
              }
            }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            title="Fullscreen"
            className="hidden sm:flex p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              const next = !muted;
              sound.setMuted(next);
              setMuted(next);
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Round Tracker Strip */}
      <div className="flex flex-wrap items-center justify-center gap-6 px-4 py-2 bg-[#111720] border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 w-10 text-right">{homeTeam.code}</span>
          <div className="flex items-center gap-1.5">{renderDots(homeKicks)}</div>
        </div>
        {config.baseScore && (
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            FT/ET {config.baseScore.home}–{config.baseScore.away}
          </span>
        )}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">{renderDots(awayKicks)}</div>
          <span className="text-xs font-semibold text-slate-300 w-10">{awayTeam.code}</span>
        </div>
      </div>

      {/* Main Manual Penalty Canvas */}
      <div className="relative flex-1 min-h-0 w-full bg-[#0C1116]">
        <canvas ref={canvasRef} className="block w-full h-full touch-none" />

        {/* Subtle Role Banner */}
        {hud.stage === 'live' && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#0C1116]/85 border border-white/15 rounded-md text-xs font-medium text-slate-100 whitespace-nowrap">
            {config.mode === 'local_2p' ? (
              <span>
                {hud.shooterSide === 'home' ? 'P1' : 'P2'} Shooting ({hud.takerName}) ·{' '}
                {hud.shooterSide === 'home' ? 'P2' : 'P1'} Keeper ({hud.keeperName})
              </span>
            ) : userIsShooting ? (
              <span>
                {shooterTeam.shortName} #{hud.takerNum} {hud.takerName} · Run up & press{' '}
                {formatKeyCode(config.controls.p1.kick)} to shoot
              </span>
            ) : (
              <span>
                {keeperTeam.shortName} GK ({hud.keeperName}) · Move & press {formatKeyCode(config.controls.p1.kick)} to
                dive{hud.diveReady ? '' : ' (cooldown)'}
              </span>
            )}
          </div>
        )}

        {/* Result Banner */}
        {hud.stage === 'result' && hud.lastOutcome && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 animate-goal-banner bg-[#0C1116]/92 border border-white/20 rounded-xl px-9 py-5 text-center shadow-2xl">
            <div
              className={`font-display text-5xl font-extrabold tracking-tight leading-none ${
                hud.lastOutcome === 'goal' ? 'text-[#1DB954]' : 'text-rose-400'
              }`}
            >
              {hud.lastBanner}
            </div>
            <div className="mt-1.5 text-sm text-slate-300">
              {shooterTeam.shortName} · {hud.takerName}
            </div>
          </div>
        )}

        {/* Winner Overlay */}
        {hud.stage === 'finished' && winningTeam && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#141B23] border border-white/10 rounded-xl p-7 text-center shadow-2xl">
              <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="mt-2 text-xs font-medium text-[#1DB954]">Penalty Shootout Winner</p>
              <h2 className="font-display text-4xl font-extrabold text-white mt-1">{winningTeam.name}</h2>

              <div className="mt-5 flex items-center justify-center gap-6">
                <div className="flex flex-col items-center gap-1.5">
                  <TeamCrest team={homeTeam} size={46} />
                  <span className="text-xs font-semibold text-slate-300">{homeTeam.code}</span>
                </div>
                <div className="font-display text-5xl font-extrabold tabular-nums text-white">
                  {hud.homeScore} – {hud.awayScore}
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <TeamCrest team={awayTeam} size={46} />
                  <span className="text-xs font-semibold text-slate-300">{awayTeam.code}</span>
                </div>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {config.onComplete ? (
                  <button
                    onClick={() => config.onComplete?.(hud.winner!, hud.homeScore, hud.awayScore)}
                    className="flex-1 py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Continue
                  </button>
                ) : (
                  <button
                    onClick={resetShootout}
                    className="flex-1 py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Shoot Again
                  </button>
                )}
                <button
                  onClick={config.onExit}
                  className="flex-1 py-2.5 px-4 bg-white/10 hover:bg-white/15 text-white font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  Back to Hub
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Mobile Touch Controls Overlay */}
        {showTouchControls && hud.stage === 'live' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-between px-4">
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 opacity-85">
              <div />
              <PenTouchBtn label="↑" onDown={() => (touchRef.current.up = true)} onUp={() => (touchRef.current.up = false)} />
              <div />
              <PenTouchBtn label="←" onDown={() => (touchRef.current.left = true)} onUp={() => (touchRef.current.left = false)} />
              <PenTouchBtn label="↓" onDown={() => (touchRef.current.down = true)} onUp={() => (touchRef.current.down = false)} />
              <PenTouchBtn label="→" onDown={() => (touchRef.current.right = true)} onUp={() => (touchRef.current.right = false)} />
            </div>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                touchRef.current.kick = true;
                pendingKickP1Ref.current = true;
              }}
              onTouchEnd={() => {
                touchRef.current.kick = false;
              }}
              onMouseDown={() => {
                touchRef.current.kick = true;
                pendingKickP1Ref.current = true;
              }}
              onMouseUp={() => {
                touchRef.current.kick = false;
              }}
              onMouseLeave={() => {
                touchRef.current.kick = false;
              }}
              className={`pointer-events-auto w-20 h-20 rounded-full border-2 border-white/60 font-display font-extrabold text-sm tracking-wide active:scale-95 ${
                userIsShooting || (config.mode === 'local_2p' && hud.shooterSide === 'home')
                  ? 'bg-[#1DB954]/90 text-[#052E16]'
                  : 'bg-amber-400/90 text-slate-950'
              }`}
            >
              {userIsShooting || (config.mode === 'local_2p' && hud.shooterSide === 'home') ? 'SHOOT' : 'DIVE'}
            </button>
          </div>
        )}
      </div>

      {/* Key Legend */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2 bg-[#0E141B] border-t border-white/10 text-xs text-slate-400 shrink-0">
        <span>
          {config.mode === 'local_2p'
            ? `P1: ${formatKeyCode(config.controls.p1.up)}${formatKeyCode(config.controls.p1.left)}${formatKeyCode(config.controls.p1.down)}${formatKeyCode(config.controls.p1.right)} + ${formatKeyCode(config.controls.p1.kick)} · P2: ${formatKeyCode(config.controls.p2.up)}${formatKeyCode(config.controls.p2.left)}${formatKeyCode(config.controls.p2.down)}${formatKeyCode(config.controls.p2.right)} + ${formatKeyCode(config.controls.p2.kick)}`
            : `Move: ${formatKeyCode(config.controls.p1.up)}${formatKeyCode(config.controls.p1.left)}${formatKeyCode(config.controls.p1.down)}${formatKeyCode(config.controls.p1.right)}${config.controls.allowArrowsForP1 ? ' / Arrows' : ''} · Shoot / Dive: ${formatKeyCode(config.controls.p1.kick)}${config.controls.p1.altKick ? ` / ${formatKeyCode(config.controls.p1.altKick)}` : ''}`}
        </span>
        <button
          onClick={config.onOpenControls}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5" />
          Controls
        </button>
      </div>
    </div>
  );
};

const PenTouchBtn: React.FC<{ label: string; onDown: () => void; onUp: () => void }> = ({ label, onDown, onUp }) => (
  <button
    onTouchStart={(e) => {
      e.preventDefault();
      onDown();
    }}
    onTouchEnd={(e) => {
      e.preventDefault();
      onUp();
    }}
    onMouseDown={onDown}
    onMouseUp={onUp}
    onMouseLeave={onUp}
    className="w-12 h-12 rounded-xl bg-white/15 active:bg-white/30 border border-white/25 text-white font-bold text-lg flex items-center justify-center"
  >
    {label}
  </button>
);
