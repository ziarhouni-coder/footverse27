import {
  BallState,
  BotDifficulty,
  DiscPlayer,
  GoalCelebrationType,
  KitColors,
  MatchSettings,
  PitchTheme,
  PitchThemeId,
  PlayerInput,
  PlayerProfile,
  SimEvent,
  SimulationState,
  StadiumId,
  StadiumSpec,
} from './types';
import { getTeamById } from './teamsData';

export const FIXED_DT = 1 / 60;
export const STADIUM_APRON_Y = 56;
export const STADIUM_APRON_END_PAD = 44;

export const STADIUMS: Record<StadiumId, StadiumSpec> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    subtitle: '1040×520 · Spacious classic arena with wide goals',
    width: 1180,
    height: 600,
    fieldWidth: 1040,
    fieldHeight: 520,
    goalHalfHeight: 104,
    goalDepth: 48,
    postRadius: 8.5,
    cornerRadius: 0,
    playerRadius: 19,
    ballRadius: 10.5,
    ballMass: 0.95,
    ballDamping: 0.991,
    playerMass: 2.0,
    playerDamping: 0.96,
    playerAccel: 0.112,
    kickAccel: 0.09,
    kickStrength: 5.9,
    powerKickStrength: 8.0,
    kickOffRadius: 88,
    recommendedSize: 2,
  },
  big: {
    id: 'big',
    name: 'Big Stadium',
    subtitle: '1460×760 · Spacious full-size pitch for 4v4',
    width: 1620,
    height: 840,
    fieldWidth: 1460,
    fieldHeight: 760,
    goalHalfHeight: 140,
    goalDepth: 60,
    postRadius: 9.5,
    cornerRadius: 0,
    playerRadius: 19.5,
    ballRadius: 9.8,
    ballMass: 0.8,
    ballDamping: 0.9922,
    playerMass: 2.0,
    playerDamping: 0.96,
    playerAccel: 0.121,
    kickAccel: 0.096,
    kickStrength: 6.1,
    powerKickStrength: 8.3,
    kickOffRadius: 114,
    recommendedSize: 4,
  },
  grand: {
    id: 'grand',
    name: 'Grand Arena',
    subtitle: '1680×880 · Extra-large stadium built for 5v5',
    width: 1860,
    height: 970,
    fieldWidth: 1680,
    fieldHeight: 880,
    goalHalfHeight: 156,
    goalDepth: 66,
    postRadius: 10,
    cornerRadius: 0,
    playerRadius: 20,
    ballRadius: 10.2,
    ballMass: 0.82,
    ballDamping: 0.9926,
    playerMass: 2.0,
    playerDamping: 0.96,
    playerAccel: 0.125,
    kickAccel: 0.099,
    kickStrength: 6.35,
    powerKickStrength: 8.6,
    kickOffRadius: 126,
    recommendedSize: 5,
  },
  rounded: {
    id: 'rounded',
    name: 'Rounded',
    subtitle: '1120×560 · Curved corners for fast nonstop play',
    width: 1260,
    height: 640,
    fieldWidth: 1120,
    fieldHeight: 560,
    goalHalfHeight: 112,
    goalDepth: 50,
    postRadius: 8.5,
    cornerRadius: 68,
    playerRadius: 19,
    ballRadius: 10.5,
    ballMass: 0.92,
    ballDamping: 0.991,
    playerMass: 2.0,
    playerDamping: 0.96,
    playerAccel: 0.114,
    kickAccel: 0.092,
    kickStrength: 5.95,
    powerKickStrength: 8.05,
    kickOffRadius: 94,
    recommendedSize: 2,
  },
  futsal: {
    id: 'futsal',
    name: 'Futsal Court',
    subtitle: '900×460 · Lively court with generous goals',
    width: 1030,
    height: 530,
    fieldWidth: 900,
    fieldHeight: 460,
    goalHalfHeight: 92,
    goalDepth: 42,
    postRadius: 8,
    cornerRadius: 28,
    playerRadius: 18,
    ballRadius: 10.0,
    ballMass: 0.9,
    ballDamping: 0.989,
    playerMass: 2.0,
    playerDamping: 0.955,
    playerAccel: 0.118,
    kickAccel: 0.094,
    kickStrength: 5.8,
    powerKickStrength: 7.75,
    kickOffRadius: 76,
    recommendedSize: 2,
  },
  world_cup: {
    id: 'world_cup',
    name: 'World Cup Arena',
    subtitle: '1540×800 · Championship pitch for 3v3 / 4v4',
    width: 1710,
    height: 890,
    fieldWidth: 1540,
    fieldHeight: 800,
    goalHalfHeight: 146,
    goalDepth: 62,
    postRadius: 9.5,
    cornerRadius: 0,
    playerRadius: 20,
    ballRadius: 10.2,
    ballMass: 0.84,
    ballDamping: 0.9924,
    playerMass: 2.0,
    playerDamping: 0.96,
    playerAccel: 0.122,
    kickAccel: 0.097,
    kickStrength: 6.2,
    powerKickStrength: 8.4,
    kickOffRadius: 120,
    recommendedSize: 4,
  },
};

export const PITCH_THEMES: Record<PitchThemeId, PitchTheme> = {
  classic_turf: {
    id: 'classic_turf',
    name: 'Classic Turf',
    outerBg: '#5C7B52',
    stripeA: '#718C5A',
    stripeB: '#668150',
    lineColor: 'rgba(255, 255, 255, 0.72)',
    netColor: 'rgba(255, 255, 255, 0.35)',
    netFrame: '#1E293B',
    postColor: '#F8FAFC',
    wallColor: 'rgba(0, 0, 0, 0.25)',
  },
  night_stadium: {
    id: 'night_stadium',
    name: 'Floodlight Night',
    outerBg: '#162820',
    stripeA: '#1F5C38',
    stripeB: '#1B5232',
    lineColor: 'rgba(241, 245, 249, 0.78)',
    netColor: 'rgba(226, 232, 240, 0.36)',
    netFrame: '#0F172A',
    postColor: '#FFFFFF',
    wallColor: 'rgba(15, 23, 42, 0.55)',
    ambientGlow: 'rgba(255, 255, 255, 0.08)',
  },
  world_cup_sun: {
    id: 'world_cup_sun',
    name: 'Champions Turf',
    outerBg: '#254C2E',
    stripeA: '#2D7A43',
    stripeB: '#266B3A',
    lineColor: 'rgba(255, 255, 255, 0.85)',
    netColor: 'rgba(255, 255, 255, 0.42)',
    netFrame: '#1E293B',
    postColor: '#FEFCE8',
    wallColor: 'rgba(0, 0, 0, 0.28)',
    ambientGlow: 'rgba(254, 240, 138, 0.06)',
  },
  futsal_wood: {
    id: 'futsal_wood',
    name: 'Indoor Futsal',
    outerBg: '#2B3544',
    stripeA: '#C79663',
    stripeB: '#BC8B58',
    lineColor: 'rgba(255, 255, 255, 0.88)',
    netColor: 'rgba(255, 255, 255, 0.42)',
    netFrame: '#0F172A',
    postColor: '#FFFFFF',
    wallColor: 'rgba(15, 23, 42, 0.65)',
  },
  winter_frost: {
    id: 'winter_frost',
    name: 'Winter Derby',
    outerBg: '#334654',
    stripeA: '#4E776E',
    stripeB: '#466D64',
    lineColor: 'rgba(255, 255, 255, 0.82)',
    netColor: 'rgba(226, 232, 240, 0.45)',
    netFrame: '#1E293B',
    postColor: '#F97316',
    wallColor: 'rgba(15, 23, 42, 0.45)',
  },
};

export const STADIUM_LIST: StadiumSpec[] = Object.values(STADIUMS);
export const THEME_LIST: PitchTheme[] = Object.values(PITCH_THEMES);

export function getTeamSizeForStadium(stadiumId: StadiumId): number {
  if (stadiumId === 'grand') return 5;
  if (stadiumId === 'big' || stadiumId === 'world_cup') return 4;
  return 2;
}

export function pickDefaultStarters(squad: PlayerProfile[], count: number): PlayerProfile[] {
  const sorted = [...squad].sort((a, b) => b.rating - a.rating);
  if (count === 1) {
    // Pick best outfield star
    const outfield = sorted.filter((p) => p.position !== 'GK');
    return [outfield[0] ?? sorted[0]];
  }
  const chosen: PlayerProfile[] = [];
  const used = new Set<string>();
  const addBest = (pos: 'GK' | 'DEF' | 'MID' | 'FWD') => {
    const match = sorted.find((p) => p.position === pos && !used.has(p.id));
    if (match) {
      chosen.push(match);
      used.add(match.id);
    }
  };
  if (count >= 2) {
    addBest('FWD');
    addBest('MID');
  }
  if (count >= 3) {
    addBest('DEF');
  }
  if (count >= 4) {
    addBest('GK');
  }
  for (const p of sorted) {
    if (chosen.length >= count) break;
    if (!used.has(p.id)) {
      chosen.push(p);
      used.add(p.id);
    }
  }
  return chosen.slice(0, count);
}

function getFormationCoords(side: 'home' | 'away', index: number, total: number, spec: StadiumSpec): { x: number; y: number } {
  const dir = side === 'home' ? -1 : 1;
  const fw = spec.fieldWidth / 2;
  const fh = spec.fieldHeight / 2;

  if (total === 1) {
    return { x: dir * fw * 0.42, y: 0 };
  }
  if (total === 2) {
    if (index === 0) return { x: dir * fw * 0.34, y: 0 };
    return { x: dir * fw * 0.68, y: 0 };
  }
  if (total === 3) {
    if (index === 0) return { x: dir * fw * 0.30, y: -fh * 0.25 };
    if (index === 1) return { x: dir * fw * 0.30, y: fh * 0.25 };
    return { x: dir * fw * 0.72, y: 0 };
  }
  // 4v4
  if (total === 4) {
    if (index === 0) return { x: dir * fw * 0.24, y: 0 };
    if (index === 1) return { x: dir * fw * 0.48, y: -fh * 0.44 };
    if (index === 2) return { x: dir * fw * 0.48, y: fh * 0.44 };
    return { x: dir * fw * 0.80, y: 0 };
  }
  // 5v5 (1-2-1-1)
  if (index === 0) return { x: dir * fw * 0.22, y: 0 };
  if (index === 1) return { x: dir * fw * 0.42, y: -fh * 0.48 };
  if (index === 2) return { x: dir * fw * 0.42, y: fh * 0.48 };
  if (index === 3) return { x: dir * fw * 0.62, y: 0 };
  return { x: dir * fw * 0.84, y: 0 };
}

export function kitsConflict(a: KitColors, b: KitColors): boolean {
  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return [128, 128, 128];
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  };
  const [r1, g1, b1] = hexToRgb(a.primary);
  const [r2, g2, b2] = hexToRgb(b.primary);
  const dist = Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
  return dist < 110;
}

export interface CreateSimOptions {
  homeTeamId: string;
  awayTeamId: string;
  settings: MatchSettings;
  homeLineup?: PlayerProfile[];
  awayLineup?: PlayerProfile[];
  forceAwayKit?: boolean;
  localMode?: 'vs_cpu' | 'local_2p' | 'online';
  homeControllers?: Array<{ id: string; name: string; isBot: boolean }>;
  awayControllers?: Array<{ id: string; name: string; isBot: boolean }>;
}

export function createSimulation(opts: CreateSimOptions): SimulationState {
  const spec = STADIUMS[opts.settings.stadiumId];
  const homeTeam = getTeamById(opts.homeTeamId);
  const awayTeam = getTeamById(opts.awayTeamId);
  const teamSize = Math.max(1, Math.min(5, opts.settings.teamSize));

  const homeKit = { ...homeTeam.homeKit };
  const useAway = opts.forceAwayKit || kitsConflict(homeTeam.homeKit, awayTeam.homeKit);
  const awayKit = useAway ? { ...awayTeam.awayKit } : { ...awayTeam.homeKit };

  const homeStarters =
    opts.homeLineup && opts.homeLineup.length >= teamSize
      ? opts.homeLineup.slice(0, teamSize)
      : pickDefaultStarters(homeTeam.squad, teamSize);

  const awayStarters =
    opts.awayLineup && opts.awayLineup.length >= teamSize
      ? opts.awayLineup.slice(0, teamSize)
      : pickDefaultStarters(awayTeam.squad, teamSize);

  const players: DiscPlayer[] = [];

  for (let i = 0; i < teamSize; i++) {
    const prof = homeStarters[i];
    const pos = getFormationCoords('home', i, teamSize, spec);
    const ctrl = opts.homeControllers?.[i] ?? {
      id: i === 0 ? 'local1' : 'bot',
      name: i === 0 ? 'P1' : prof.shortName,
      isBot: opts.localMode === 'online' ? true : i > 0,
    };
    players.push(buildDiscPlayer(`h_${i}`, prof, 'home', i, pos.x, pos.y, spec, ctrl.isBot, ctrl.id, ctrl.name));
  }

  for (let i = 0; i < teamSize; i++) {
    const prof = awayStarters[i];
    const pos = getFormationCoords('away', i, teamSize, spec);
    const defaultIsBot = opts.localMode === 'local_2p' ? i > 0 : true;
    const defaultCtrlId = opts.localMode === 'local_2p' && i === 0 ? 'local2' : 'bot';
    const ctrl = opts.awayControllers?.[i] ?? {
      id: defaultCtrlId,
      name: defaultCtrlId === 'local2' ? 'P2' : prof.shortName,
      isBot: defaultIsBot,
    };
    players.push(buildDiscPlayer(`a_${i}`, prof, 'away', i, pos.x, pos.y, spec, ctrl.isBot, ctrl.id, ctrl.name));
  }

  const ball: BallState = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: spec.ballRadius,
    mass: spec.ballMass,
    spinAngle: 0,
    lastTouchSide: null,
    lastTouchId: null,
    prevTouchId: null,
    lastKickPower: 0,
  };

  return {
    stadiumId: opts.settings.stadiumId,
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    homeKit,
    awayKit,
    homeScore: 0,
    awayScore: 0,
    clockSeconds: 0,
    timeLimitSeconds: opts.settings.timeLimitSeconds,
    scoreLimit: opts.settings.scoreLimit,
    extraTimeGoldenGoal: opts.settings.extraTimeGoldenGoal,
    isGoldenGoal: false,
    phase: 'kickoff',
    phaseTimer: 0,
    kickOffTeam: 'home',
    lastGoalSide: null,
    lastGoalText: '',
    lastGoalSubtext: '',
    lastScorerId: null,
    lastCelebration: null,
    lastCelebrationLine: null,
    lastCelebrationTarget: null,
    celebrationElapsed: 0,
    ball,
    players,
    stats: {
      homePossessionTicks: 0,
      awayPossessionTicks: 0,
      homeShots: 0,
      awayShots: 0,
      homePasses: 0,
      awayPasses: 0,
      goals: [],
    },
    tickCount: 0,
    events: [{ type: 'whistle_start' }],
  };
}

function buildDiscPlayer(
  id: string,
  prof: PlayerProfile,
  side: 'home' | 'away',
  slotIndex: number,
  x: number,
  y: number,
  spec: StadiumSpec,
  isBot: boolean,
  controllerId: string,
  ownerName?: string
): DiscPlayer {
  // Subtle authentic rating edge (keeps player skill first!)
  const paceNorm = (prof.pace - 75) / 25; // ~ -0.5 to +0.9
  const shotNorm = (prof.shooting - 75) / 25;
  const passNorm = (prof.passing - 75) / 25;

  return {
    id,
    playerId: prof.id,
    name: prof.name,
    shortName: prof.shortName,
    number: prof.number,
    position: prof.position,
    side,
    slotIndex,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: spec.playerRadius,
    mass: spec.playerMass,
    kicking: false,
    kickCooldown: 0,
    kickFlash: 0,
    chargeTime: 0,
    statSpeed: Math.max(0.95, Math.min(1.09, 1 + paceNorm * 0.06)),
    statPower: Math.max(0.95, Math.min(1.1, 1 + shotNorm * 0.07)),
    statControl: Math.max(0.95, Math.min(1.08, 1 + passNorm * 0.05)),
    isBot,
    controllerId,
    ownerName,
    touchCount: 0,
    goals: 0,
    assists: 0,
    shots: 0,
  };
}

export function resetPositionsForKickoff(sim: SimulationState, kickOffTeam: 'home' | 'away'): void {
  const spec = STADIUMS[sim.stadiumId];
  sim.ball.x = 0;
  sim.ball.y = 0;
  sim.ball.vx = 0;
  sim.ball.vy = 0;
  sim.ball.spinAngle = 0;
  sim.ball.lastTouchSide = null;
  sim.ball.lastTouchId = null;
  sim.ball.prevTouchId = null;
  sim.ball.lastKickPower = 0;

  const homePlayers = sim.players.filter((p) => p.side === 'home');
  const awayPlayers = sim.players.filter((p) => p.side === 'away');

  homePlayers.forEach((p, i) => {
    const pos = getFormationCoords('home', i, homePlayers.length, spec);
    p.x = pos.x;
    p.y = pos.y;
    p.vx = 0;
    p.vy = 0;
    p.kicking = false;
    p.kickCooldown = 0;
    p.kickFlash = 0;
    p.chargeTime = 0;
  });

  awayPlayers.forEach((p, i) => {
    const pos = getFormationCoords('away', i, awayPlayers.length, spec);
    p.x = pos.x;
    p.y = pos.y;
    p.vx = 0;
    p.vy = 0;
    p.kicking = false;
    p.kickCooldown = 0;
    p.kickFlash = 0;
    p.chargeTime = 0;
  });

  sim.kickOffTeam = kickOffTeam;
  sim.phase = 'kickoff';
  sim.phaseTimer = 0;
  sim.lastScorerId = null;
  sim.lastCelebration = null;
  sim.lastCelebrationLine = null;
  sim.lastCelebrationTarget = null;
  sim.celebrationElapsed = 0;
  sim.events.push({ type: 'kickoff', side: kickOffTeam });
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function resolveCircleCircle(
  ax: number,
  ay: number,
  avx: number,
  avy: number,
  ar: number,
  am: number,
  bx: number,
  by: number,
  bvx: number,
  bvy: number,
  br: number,
  bm: number,
  restitution: number
) {
  const dx = bx - ax;
  const dy = by - ay;
  const distSq = dx * dx + dy * dy;
  const minDist = ar + br;
  if (distSq >= minDist * minDist || distSq === 0) return null;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  const invMa = am === 0 ? 0 : 1 / am;
  const invMb = bm === 0 ? 0 : 1 / bm;
  const invSum = invMa + invMb;
  if (invSum === 0) return null;

  const pushA = (overlap * invMa) / invSum;
  const pushB = (overlap * invMb) / invSum;

  const nax = ax - nx * pushA;
  const nay = ay - ny * pushA;
  const nbx = bx + nx * pushB;
  const nby = by + ny * pushB;

  const rvx = bvx - avx;
  const rvy = bvy - avy;
  const velAlongNormal = rvx * nx + rvy * ny;

  let navx = avx;
  let navy = avy;
  let nbvx = bvx;
  let nbvy = bvy;

  let hitSpeed = 0;
  if (velAlongNormal < 0) {
    hitSpeed = -velAlongNormal;
    const j = (-(1 + restitution) * velAlongNormal) / invSum;
    const ix = j * nx;
    const iy = j * ny;
    navx -= ix * invMa;
    navy -= iy * invMa;
    nbvx += ix * invMb;
    nbvy += iy * invMb;
  }

  return { nax, nay, nbx, nby, navx, navy, nbvx, nbvy, hitSpeed, nx, ny };
}

function getGoalPosts(spec: StadiumSpec) {
  const fx = spec.fieldWidth / 2;
  const gy = spec.goalHalfHeight;
  return [
    { x: -fx, y: -gy },
    { x: -fx, y: gy },
    { x: fx, y: -gy },
    { x: fx, y: gy },
  ];
}

function collideWithRoundedCorners(
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius: number,
  halfW: number,
  halfH: number,
  cornerR: number,
  restitution: number
): { x: number; y: number; vx: number; vy: number; hit: boolean } {
  if (cornerR <= 0) return { x, y, vx, vy, hit: false };
  let nx = x;
  let ny = y;
  let nvx = vx;
  let nvy = vy;
  let hit = false;

  const innerX = halfW - cornerR;
  const innerY = halfH - cornerR;

  if (Math.abs(nx) > innerX && Math.abs(ny) > innerY) {
    const cx = Math.sign(nx) * innerX;
    const cy = Math.sign(ny) * innerY;
    const dx = nx - cx;
    const dy = ny - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = cornerR - radius;
    if (dist > maxDist && dist > 0) {
      const ux = dx / dist;
      const uy = dy / dist;
      nx = cx + ux * maxDist;
      ny = cy + uy * maxDist;
      const vn = nvx * ux + nvy * uy;
      if (vn > 0) {
        nvx -= (1 + restitution) * vn * ux;
        nvy -= (1 + restitution) * vn * uy;
        hit = true;
      }
    }
  }
  return { x: nx, y: ny, vx: nvx, vy: nvy, hit };
}

export function stepSimulation(sim: SimulationState, inputsByPlayerId: Record<string, PlayerInput>, dt = FIXED_DT): void {
  sim.events = [];
  if (sim.phase === 'paused' || sim.phase === 'fulltime') {
    return;
  }

  const spec = STADIUMS[sim.stadiumId];
  const fieldHalfW = spec.fieldWidth / 2;
  const fieldHalfH = spec.fieldHeight / 2;
  const goalHalfH = spec.goalHalfHeight;
  const goalDepth = spec.goalDepth;
  const barrierHalfW = fieldHalfW + goalDepth + STADIUM_APRON_END_PAD;
  const barrierHalfH = fieldHalfH + STADIUM_APRON_Y;
  const posts = getGoalPosts(spec);

  sim.tickCount++;

  // Handle goal celebration choreography & teammates rushing to celebrate!
  if (sim.phase === 'goal_celebration') {
    sim.phaseTimer -= dt;
    sim.celebrationElapsed = (sim.celebrationElapsed ?? 0) + dt;
    const elapsed = sim.celebrationElapsed;
    const scoringSide = sim.lastGoalSide;
    const scorer = sim.lastScorerId ? sim.players.find((p) => p.id === sim.lastScorerId) : undefined;
    const celeb = sim.lastCelebration ?? 'knee_slide';
    const target = sim.lastCelebrationTarget ?? {
      x: (scoringSide === 'home' ? 1 : -1) * (fieldHalfW - 44),
      y: -fieldHalfH + 34,
    };

    const scoringTeammates = scoringSide
      ? sim.players.filter((p) => p.side === scoringSide && p.id !== scorer?.id)
      : [];

    for (const p of sim.players) {
      p.kickFlash = Math.max(0, p.kickFlash - dt * 4);
      const inp = inputsByPlayerId[p.id];

      if (scorer && p.id === scorer.id) {
        // Scorer celebration! Human can steer manually if pressing keys; otherwise auto choreography runs (always auto for bots!)
        const userSteering =
          !p.isBot && inp && (inp.up || inp.down || inp.left || inp.right);

        if (userSteering && inp) {
          const sx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          const sy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
          const sl = Math.hypot(sx, sy) || 1;
          p.vx += (sx / sl) * spec.playerAccel * 1.1;
          p.vy += (sy / sl) * spec.playerAccel * 1.1;
          if (inp.kick) p.kickFlash = 0.85;
        } else {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;

          if (celeb === 'knee_slide') {
            // Burst forward fast, then glide cleanly on knees!
            if (elapsed < 0.72 && dist > 18) {
              p.vx += ux * spec.playerAccel * 1.25;
              p.vy += uy * spec.playerAccel * 1.25;
            } else {
              p.vx *= 0.978;
              p.vy *= 0.978;
            }
          } else if (celeb === 'siuuu') {
            // Sprint toward open grass/sideline, then plant sharply for the leap!
            if (elapsed < 0.78 && dist > 20) {
              p.vx += ux * spec.playerAccel * 1.18;
              p.vy += uy * spec.playerAccel * 1.18;
            } else {
              p.vx *= 0.86;
              p.vy *= 0.86;
            }
          } else if (celeb === 'corner_flag') {
            // Full sprint to corner flag, then circle excitedly around it
            if (dist > 34) {
              p.vx += ux * spec.playerAccel * 1.28;
              p.vy += uy * spec.playerAccel * 1.28;
            } else {
              const ang = elapsed * 6.5;
              p.vx += Math.cos(ang) * spec.playerAccel * 0.55;
              p.vy += Math.sin(ang) * spec.playerAccel * 0.55;
            }
          } else if (celeb === 'arms_wide') {
            // Jog to sideline stand and hold triumphant pose facing the crowd
            if (elapsed < 1.15 && dist > 22) {
              p.vx += ux * spec.playerAccel * 0.92;
              p.vy += uy * spec.playerAccel * 0.92;
            } else {
              p.vx *= 0.85;
              p.vy *= 0.85;
            }
          } else if (celeb === 'spin_dance') {
            if (elapsed < 0.55 && dist > 28) {
              p.vx += ux * spec.playerAccel * 1.1;
              p.vy += uy * spec.playerAccel * 1.1;
            } else {
              const ang = elapsed * 9.0;
              p.vx += Math.cos(ang) * spec.playerAccel * 0.75;
              p.vy += Math.sin(ang) * spec.playerAccel * 0.75;
            }
          } else {
            // 'shush': calm ice-cold confident stride toward crowd
            if (dist > 28) {
              p.vx += ux * spec.playerAccel * 0.68;
              p.vy += uy * spec.playerAccel * 0.68;
            }
          }
        }
      } else if (scoringSide && p.side === scoringSide && scorer) {
        // Teammates rush straight over to celebrate with the scorer!
        const mateIdx = Math.max(0, scoringTeammates.indexOf(p));
        const isGK = p.position === 'GK';
        if (isGK && scoringTeammates.length >= 2 && Math.hypot(scorer.x - p.x, scorer.y - p.y) > fieldHalfW * 0.95) {
          // Far-away GK jogs slightly forward pumping fists in joy
          const dirX = scoringSide === 'home' ? 1 : -1;
          if (Math.abs(p.x) > fieldHalfW - 140) {
            p.vx += dirX * spec.playerAccel * 0.35;
          }
        } else {
          // Spread teammates around the scorer in a lively celebrating huddle ring
          const ringAngle = (mateIdx / Math.max(1, scoringTeammates.length)) * Math.PI * 2 + elapsed * 0.6;
          const huddleR = p.radius * 2.55;
          const hx = scorer.x + Math.cos(ringAngle) * huddleR;
          const hy = scorer.y + Math.sin(ringAngle) * huddleR;
          const dx = hx - p.x;
          const dy = hy - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > 14) {
            const rushScale = dist > 90 ? 1.24 : 0.85;
            p.vx += (dx / dist) * spec.playerAccel * rushScale;
            p.vy += (dy / dist) * spec.playerAccel * rushScale;
          } else {
            p.vx *= 0.88;
            p.vy *= 0.88;
          }
        }
      } else {
        // Conceding team slows down dejectedly & drifts subtly back toward midfield
        p.vx *= 0.92;
        p.vy *= 0.92;
      }

      p.x += p.vx;
      p.y += p.vy;
      p.vx *= spec.playerDamping;
      p.vy *= spec.playerDamping;
      // Keep inside stadium barrier rail (never entering the stands)
      p.x = clamp(p.x, -barrierHalfW + p.radius, barrierHalfW - p.radius);
      p.y = clamp(p.y, -barrierHalfH + p.radius, barrierHalfH - p.radius);
    }

    // Soft separation between celebrating players so teammates cluster joyfully without overlapping into one blob
    for (let i = 0; i < sim.players.length; i++) {
      for (let j = i + 1; j < sim.players.length; j++) {
        const a = sim.players[i];
        const b = sim.players[j];
        const res = resolveCircleCircle(a.x, a.y, a.vx, a.vy, a.radius, a.mass, b.x, b.y, b.vx, b.vy, b.radius, b.mass, 0.35);
        if (res) {
          a.x = res.nax;
          a.y = res.nay;
          a.vx = res.navx;
          a.vy = res.navy;
          b.x = res.nbx;
          b.y = res.nby;
          b.vx = res.nbvx;
          b.vy = res.nbvy;
        }
      }
    }

    sim.ball.x += sim.ball.vx;
    sim.ball.y += sim.ball.vy;
    sim.ball.vx *= 0.95;
    sim.ball.vy *= 0.95;
    sim.ball.spinAngle += Math.hypot(sim.ball.vx, sim.ball.vy) * 0.04;
    // Keep ball inside goal net
    sim.ball.x = clamp(sim.ball.x, -fieldHalfW - goalDepth + sim.ball.radius, fieldHalfW + goalDepth - sim.ball.radius);
    if (Math.abs(sim.ball.x) > fieldHalfW) {
      sim.ball.y = clamp(sim.ball.y, -goalHalfH + sim.ball.radius, goalHalfH - sim.ball.radius);
    }

    if (sim.phaseTimer <= 0) {
      // Check score limit or golden goal winner
      if (sim.isGoldenGoal) {
        sim.phase = 'fulltime';
        sim.events.push({ type: 'whistle_end' });
        return;
      }
      if (sim.scoreLimit > 0 && (sim.homeScore >= sim.scoreLimit || sim.awayScore >= sim.scoreLimit)) {
        sim.phase = 'fulltime';
        sim.events.push({ type: 'whistle_end' });
        return;
      }
      const nextKickoff: 'home' | 'away' = sim.lastGoalSide === 'home' ? 'away' : 'home';
      resetPositionsForKickoff(sim, nextKickoff);
    }
    return;
  }

  // Advance clock during active play
  if (sim.phase === 'playing') {
    sim.clockSeconds += dt;
    if (sim.timeLimitSeconds > 0 && sim.clockSeconds >= sim.timeLimitSeconds && !sim.isGoldenGoal) {
      if (sim.homeScore === sim.awayScore && sim.extraTimeGoldenGoal) {
        sim.isGoldenGoal = true;
      } else {
        sim.phase = 'fulltime';
        sim.events.push({ type: 'whistle_end' });
        return;
      }
    }
  }

  // 1. Update player inputs, acceleration, charging, and kick trigger
  const kickingTeam = sim.kickOffTeam;
  for (const p of sim.players) {
    const inp = inputsByPlayerId[p.id] ?? { up: false, down: false, left: false, right: false, kick: false };
    let dx = 0;
    let dy = 0;
    if (inp.left) dx -= 1;
    if (inp.right) dx += 1;
    if (inp.up) dy -= 1;
    if (inp.down) dy += 1;
    const mag = Math.hypot(dx, dy);
    if (mag > 0) {
      dx /= mag;
      dy /= mag;
    }

    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.kickFlash = Math.max(0, p.kickFlash - dt * 5);

    // Holding kick key slows acceleration slightly & shows white ring
    const holdingKick = Boolean(inp.kick);
    const accel = (holdingKick ? spec.kickAccel : spec.playerAccel) * p.statSpeed;
    p.vx += dx * accel;
    p.vy += dy * accel;

    if (holdingKick) {
      p.chargeTime = Math.min(0.85, p.chargeTime + dt);
    }

    // Attempt kick either on press OR while holding when close to the ball
    const wantsKick = Boolean(inp.kickPressed) || (holdingKick && p.kickCooldown <= 0);
    p.kicking = holdingKick;

    if (wantsKick && p.kickCooldown <= 0) {
      const bdx = sim.ball.x - p.x;
      const bdy = sim.ball.y - p.y;
      const dist = Math.hypot(bdx, bdy);
      const kickReach = p.radius + sim.ball.radius + 5.5;
      if (dist <= kickReach && dist > 0.001) {
        const nx = bdx / dist;
        const ny = bdy / dist;
        // Blend crisp snap kick with subtle charge boost
        const chargeRatio = Math.min(1, p.chargeTime / 0.6);
        const rawStrength =
          spec.kickStrength + (spec.powerKickStrength - spec.kickStrength) * chargeRatio * 0.65;
        const strength = rawStrength * p.statPower;

        sim.ball.vx += (nx * strength) / Math.max(0.75, sim.ball.mass);
        sim.ball.vy += (ny * strength) / Math.max(0.75, sim.ball.mass);
        // Tiny player recoil for crisp physical punch
        p.vx -= nx * 0.35;
        p.vy -= ny * 0.35;

        p.kickCooldown = 0.14;
        p.kickFlash = 1.0;
        p.chargeTime = 0;
        p.touchCount++;
        sim.ball.lastKickPower = clamp((strength - 3.5) / 4.2, 0.25, 1);

        // Pass / shot tracking
        if (sim.ball.lastTouchSide === p.side && sim.ball.lastTouchId && sim.ball.lastTouchId !== p.id) {
          if (p.side === 'home') sim.stats.homePasses++;
          else sim.stats.awayPasses++;
        }
        const attackingRight = p.side === 'home';
        const shotTowardGoal = (attackingRight && nx > 0.55) || (!attackingRight && nx < -0.55);
        if (shotTowardGoal && Math.abs(p.x) > fieldHalfW * 0.08) {
          p.shots++;
          if (p.side === 'home') sim.stats.homeShots++;
          else sim.stats.awayShots++;
        }

        if (sim.ball.lastTouchId !== p.id) {
          sim.ball.prevTouchId = sim.ball.lastTouchId;
        }
        sim.ball.lastTouchId = p.id;
        sim.ball.lastTouchSide = p.side;

        // End kickoff lock on first kick
        if (sim.phase === 'kickoff') {
          sim.phase = 'playing';
        }

        sim.events.push({
          type: 'kick',
          side: p.side,
          power: sim.ball.lastKickPower,
          x: sim.ball.x,
          y: sim.ball.y,
        });
      }
    }

    if (!holdingKick) {
      p.chargeTime = 0;
    }

    // Integrate player position & damping
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= spec.playerDamping;
    p.vy *= spec.playerDamping;
  }

  // 2. Integrate ball
  sim.ball.x += sim.ball.vx;
  sim.ball.y += sim.ball.vy;
  sim.ball.vx *= spec.ballDamping;
  sim.ball.vy *= spec.ballDamping;
  sim.ball.lastKickPower = Math.max(0, sim.ball.lastKickPower - dt * 1.4);
  const ballSpeed = Math.hypot(sim.ball.vx, sim.ball.vy);
  sim.ball.spinAngle += ballSpeed * 0.045;

  // Possession ticks
  if (sim.phase === 'playing' && sim.ball.lastTouchSide) {
    if (sim.ball.lastTouchSide === 'home') sim.stats.homePossessionTicks++;
    else sim.stats.awayPossessionTicks++;
  }

  // 3. Kickoff center-circle barrier
  // Defending team stays in own half & outside center circle;
  // Kicking team stays in own half OUTSIDE the circle, but moves FREELY inside the center circle!
  if (sim.phase === 'kickoff') {
    for (const p of sim.players) {
      const distCenter = Math.hypot(p.x, p.y);
      const inOwnHalf = p.side === 'home' ? p.x <= -p.radius : p.x >= p.radius;

      if (p.side === kickingTeam) {
        // Kicking team can roam freely anywhere inside the center circle (even across the middle line!)
        const maxInsideR = Math.max(24, spec.kickOffRadius - p.radius);
        if (!inOwnHalf && distCenter > maxInsideR && distCenter > 0.001) {
          const ux = p.x / distCenter;
          const uy = p.y / distCenter;
          p.x = ux * maxInsideR;
          p.y = uy * maxInsideR;
          const vn = p.vx * ux + p.vy * uy;
          if (vn > 0) {
            p.vx -= vn * ux;
            p.vy -= vn * uy;
          }
        }
      } else {
        // Defending team stays strictly in own half
        if (p.side === 'home') {
          if (p.x > -p.radius) {
            p.x = -p.radius;
            if (p.vx > 0) p.vx = 0;
          }
        } else {
          if (p.x < p.radius) {
            p.x = p.radius;
            if (p.vx < 0) p.vx = 0;
          }
        }
        // Defending team cannot enter center circle until kickoff touch
        const minR = spec.kickOffRadius + p.radius;
        if (distCenter < minR && distCenter > 0.001) {
          const ux = p.x / distCenter;
          const uy = p.y / distCenter;
          p.x = ux * minR;
          p.y = uy * minR;
          const vn = p.vx * ux + p.vy * uy;
          if (vn < 0) {
            p.vx -= vn * ux;
            p.vy -= vn * uy;
          }
        }
      }
    }
  }

  // 4. Player vs Player collisions
  for (let i = 0; i < sim.players.length; i++) {
    for (let j = i + 1; j < sim.players.length; j++) {
      const a = sim.players[i];
      const b = sim.players[j];
      const res = resolveCircleCircle(
        a.x,
        a.y,
        a.vx,
        a.vy,
        a.radius,
        a.mass,
        b.x,
        b.y,
        b.vx,
        b.vy,
        b.radius,
        b.mass,
        0.55
      );
      if (res) {
        a.x = res.nax;
        a.y = res.nay;
        a.vx = res.navx;
        a.vy = res.navy;
        b.x = res.nbx;
        b.y = res.nby;
        b.vx = res.nbvx;
        b.vy = res.nbvy;
      }
    }
  }

  // 5. Player vs Ball collisions
  for (const p of sim.players) {
    const res = resolveCircleCircle(
      p.x,
      p.y,
      p.vx,
      p.vy,
      p.radius,
      p.mass,
      sim.ball.x,
      sim.ball.y,
      sim.ball.vx,
      sim.ball.vy,
      sim.ball.radius,
      sim.ball.mass,
      0.52
    );
    if (res) {
      p.x = res.nax;
      p.y = res.nay;
      p.vx = res.navx;
      p.vy = res.navy;
      sim.ball.x = res.nbx;
      sim.ball.y = res.nby;
      sim.ball.vx = res.nbvx;
      sim.ball.vy = res.nbvy;

      // Dribble control boost
      const touchFactor = 0.04 * p.statControl;
      sim.ball.vx += p.vx * touchFactor;
      sim.ball.vy += p.vy * touchFactor;

      if (sim.ball.lastTouchId !== p.id) {
        sim.ball.prevTouchId = sim.ball.lastTouchId;
      }
      sim.ball.lastTouchId = p.id;
      sim.ball.lastTouchSide = p.side;
      p.touchCount++;

      if (sim.phase === 'kickoff') {
        sim.phase = 'playing';
      }
    }
  }

  // 6. Player vs Stadium Barrier Rail & Goalposts (players can run behind goal line, never into the stands)
  for (const p of sim.players) {
    if (p.x < -barrierHalfW + p.radius) {
      p.x = -barrierHalfW + p.radius;
      if (p.vx < 0) p.vx *= -0.15;
    }
    if (p.x > barrierHalfW - p.radius) {
      p.x = barrierHalfW - p.radius;
      if (p.vx > 0) p.vx *= -0.15;
    }
    if (p.y < -barrierHalfH + p.radius) {
      p.y = -barrierHalfH + p.radius;
      if (p.vy < 0) p.vy *= -0.15;
    }
    if (p.y > barrierHalfH - p.radius) {
      p.y = barrierHalfH - p.radius;
      if (p.vy > 0) p.vy *= -0.15;
    }

    // Goalpost collision
    for (const post of posts) {
      const res = resolveCircleCircle(
        p.x,
        p.y,
        p.vx,
        p.vy,
        p.radius,
        p.mass,
        post.x,
        post.y,
        0,
        0,
        spec.postRadius,
        0, // infinite mass
        0.5
      );
      if (res) {
        p.x = res.nax;
        p.y = res.nay;
        p.vx = res.navx;
        p.vy = res.navy;
      }
    }
  }

  // 7. Ball vs Pitch boundaries, Rounded Corners, Goal Nets, & Goalposts
  const br = sim.ball.radius;
  const ballRest = 0.58;

  // Top & Bottom pitch walls
  if (sim.ball.y < -fieldHalfH + br) {
    sim.ball.y = -fieldHalfH + br;
    if (sim.ball.vy < 0) {
      if (Math.abs(sim.ball.vy) > 1.2) sim.events.push({ type: 'wall', x: sim.ball.x, y: sim.ball.y });
      sim.ball.vy *= -ballRest;
    }
  }
  if (sim.ball.y > fieldHalfH - br) {
    sim.ball.y = fieldHalfH - br;
    if (sim.ball.vy > 0) {
      if (Math.abs(sim.ball.vy) > 1.2) sim.events.push({ type: 'wall', x: sim.ball.x, y: sim.ball.y });
      sim.ball.vy *= -ballRest;
    }
  }

  // Rounded corners if enabled
  const rc = collideWithRoundedCorners(
    sim.ball.x,
    sim.ball.y,
    sim.ball.vx,
    sim.ball.vy,
    br,
    fieldHalfW,
    fieldHalfH,
    spec.cornerRadius,
    ballRest
  );
  if (rc.hit) {
    sim.ball.x = rc.x;
    sim.ball.y = rc.y;
    sim.ball.vx = rc.vx;
    sim.ball.vy = rc.vy;
    sim.events.push({ type: 'wall', x: sim.ball.x, y: sim.ball.y });
  }

  const inGoalMouthY = Math.abs(sim.ball.y) < goalHalfH - br * 0.15;

  // Left & Right pitch goal lines (bounce unless inside goal mouth)
  if (!inGoalMouthY) {
    if (sim.ball.x < -fieldHalfW + br && sim.ball.x > -fieldHalfW - goalDepth) {
      sim.ball.x = -fieldHalfW + br;
      if (sim.ball.vx < 0) {
        if (Math.abs(sim.ball.vx) > 1.2) sim.events.push({ type: 'wall', x: sim.ball.x, y: sim.ball.y });
        sim.ball.vx *= -ballRest;
      }
    }
    if (sim.ball.x > fieldHalfW - br && sim.ball.x < fieldHalfW + goalDepth) {
      sim.ball.x = fieldHalfW - br;
      if (sim.ball.vx > 0) {
        if (Math.abs(sim.ball.vx) > 1.2) sim.events.push({ type: 'wall', x: sim.ball.x, y: sim.ball.y });
        sim.ball.vx *= -ballRest;
      }
    }
  }

  // Back & Side Goal Net damping walls
  if (sim.ball.x < -fieldHalfW) {
    if (sim.ball.x < -fieldHalfW - goalDepth + br) {
      sim.ball.x = -fieldHalfW - goalDepth + br;
      sim.ball.vx *= -0.18;
    }
    if (sim.ball.y < -goalHalfH + br) {
      sim.ball.y = -goalHalfH + br;
      sim.ball.vy *= -0.25;
    }
    if (sim.ball.y > goalHalfH - br) {
      sim.ball.y = goalHalfH - br;
      sim.ball.vy *= -0.25;
    }
  }
  if (sim.ball.x > fieldHalfW) {
    if (sim.ball.x > fieldHalfW + goalDepth - br) {
      sim.ball.x = fieldHalfW + goalDepth - br;
      sim.ball.vx *= -0.18;
    }
    if (sim.ball.y < -goalHalfH + br) {
      sim.ball.y = -goalHalfH + br;
      sim.ball.vy *= -0.25;
    }
    if (sim.ball.y > goalHalfH - br) {
      sim.ball.y = goalHalfH - br;
      sim.ball.vy *= -0.25;
    }
  }

  // Goalpost metallic bounce
  for (const post of posts) {
    const res = resolveCircleCircle(
      sim.ball.x,
      sim.ball.y,
      sim.ball.vx,
      sim.ball.vy,
      br,
      sim.ball.mass,
      post.x,
      post.y,
      0,
      0,
      spec.postRadius,
      0,
      0.68
    );
    if (res) {
      sim.ball.x = res.nax;
      sim.ball.y = res.nay;
      sim.ball.vx = res.navx;
      sim.ball.vy = res.navy;
      if (res.hitSpeed > 0.6) {
        sim.events.push({ type: 'post', x: post.x, y: post.y, power: clamp(res.hitSpeed / 6, 0.3, 1) });
      }
    }
  }

  // 8. Check Goal Scored (ball completely crosses goal line inside goal mouth)
  if (sim.ball.x < -fieldHalfW - br * 0.65 && Math.abs(sim.ball.y) < goalHalfH) {
    registerGoal(sim, 'away');
  } else if (sim.ball.x > fieldHalfW + br * 0.65 && Math.abs(sim.ball.y) < goalHalfH) {
    registerGoal(sim, 'home');
  }
}

function registerGoal(sim: SimulationState, scoringSide: 'home' | 'away'): void {
  if (scoringSide === 'home') sim.homeScore++;
  else sim.awayScore++;

  const scorer = sim.players.find((p) => p.id === sim.ball.lastTouchId);
  const assister = sim.players.find((p) => p.id === sim.ball.prevTouchId && p.side === scoringSide && p.id !== scorer?.id);
  const ownGoal = scorer ? scorer.side !== scoringSide : false;

  if (scorer && !ownGoal) scorer.goals++;
  if (assister && !ownGoal) assister.assists++;

  const team = getTeamById(scoringSide === 'home' ? sim.homeTeamId : sim.awayTeamId);
  const scorerName = scorer ? scorer.name : team.shortName;
  const scorerShortName = scorer ? scorer.shortName : team.shortName;

  sim.stats.goals.push({
    minute: Math.floor(sim.clockSeconds / 60),
    seconds: Math.floor(sim.clockSeconds % 60),
    side: scoringSide,
    scorerName,
    scorerShortName,
    assistName: !ownGoal && assister ? assister.shortName : undefined,
    ownGoal,
  });

  const spec = STADIUMS[sim.stadiumId];
  const celebratingScorer =
    scorer && !ownGoal
      ? scorer
      : sim.players
          .filter((p) => p.side === scoringSide)
          .sort(
            (a, b) =>
              Math.hypot(a.x - sim.ball.x, a.y - sim.ball.y) -
              Math.hypot(b.x - sim.ball.x, b.y - sim.ball.y)
          )[0];

  const allCelebrations: GoalCelebrationType[] = [
    'knee_slide',
    'siuuu',
    'corner_flag',
    'arms_wide',
    'spin_dance',
    'shush',
  ];
  const pool = allCelebrations.filter((c) => c !== sim.lastCelebration);
  const pickedCelebration = pool[Math.floor(Math.random() * pool.length)];

  const attackSign = scoringSide === 'home' ? 1 : -1;
  const sideSign = (celebratingScorer?.y ?? sim.ball.y) >= 0 ? 1 : -1;
  const fieldHalfW = spec.fieldWidth / 2;
  const fieldHalfH = spec.fieldHeight / 2;
  let celebTarget: { x: number; y: number };
  if (pickedCelebration === 'corner_flag' || pickedCelebration === 'knee_slide') {
    celebTarget = {
      x: attackSign * (fieldHalfW - 30),
      y: sideSign * (fieldHalfH - 28),
    };
  } else if (pickedCelebration === 'arms_wide' || pickedCelebration === 'shush') {
    celebTarget = {
      x: attackSign * (fieldHalfW * 0.56),
      y: sideSign * (fieldHalfH - 22),
    };
  } else {
    celebTarget = {
      x: attackSign * (fieldHalfW * 0.52),
      y: sideSign * (fieldHalfH * 0.42),
    };
  }

  sim.lastGoalSide = scoringSide;
  sim.lastGoalText = `${team.shortName} scores!`;
  sim.lastGoalSubtext = ownGoal
    ? `Own Goal (${scorerShortName})`
    : assister
      ? `${scorerShortName} · Assist: ${assister.shortName}`
      : scorerShortName;
  const celebrationLines: Record<GoalCelebrationType, string[]> = {
    knee_slide: ['Too easy!', 'What a finish!', 'Pure class!', 'Smooth!'],
    siuuu: ['SIUUU!', 'BOOM!', 'Unstoppable!', 'What a goal!'],
    corner_flag: ['YESSS!', "Let's go!", 'Get in!', 'Come on!'],
    arms_wide: ['Who else?!', "I'm here!", 'What a moment!', 'Enjoy that!'],
    spin_dance: ['Dance time!', 'Too slick!', "Let's party!", 'Vibes!'],
    shush: ['Ice cold.', 'Stay calm.', 'Shhh...', 'Too quiet.'],
  };
  const lines = celebrationLines[pickedCelebration];
  const pickedLine = lines[Math.floor(Math.random() * lines.length)];

  sim.lastScorerId = celebratingScorer?.id ?? null;
  sim.lastCelebration = pickedCelebration;
  sim.lastCelebrationLine = pickedLine;
  sim.lastCelebrationTarget = celebTarget;
  sim.celebrationElapsed = 0;

  sim.phase = 'goal_celebration';
  sim.phaseTimer = 3.2;

  sim.events.push({
    type: 'goal',
    side: scoringSide,
    x: sim.ball.x,
    y: sim.ball.y,
    scorerId: scorer?.playerId,
    scorerName,
    scorerShortName,
    assistName: assister?.shortName,
    ownGoal,
  });
}

/* ======================== HIGH FOOTBALL-IQ AI ======================== */

interface DifficultyProfile {
  reaction: number;
  accuracy: number;
  kickThreshold: number;
  predictTicks: number;
  passIQ: number;
  wobble: number;
  aggression: number;
}

const DIFFICULTY_PARAMS: Record<BotDifficulty, DifficultyProfile> = {
  amateur: { reaction: 0.62, accuracy: 0.56, kickThreshold: 0.64, predictTicks: 4, passIQ: 0.3, wobble: 18, aggression: 0.65 },
  pro: { reaction: 0.84, accuracy: 0.76, kickThreshold: 0.5, predictTicks: 10, passIQ: 0.65, wobble: 8, aggression: 0.82 },
  world_class: { reaction: 0.95, accuracy: 0.9, kickThreshold: 0.4, predictTicks: 15, passIQ: 0.88, wobble: 3, aggression: 0.94 },
  legendary: { reaction: 1.0, accuracy: 0.98, kickThreshold: 0.32, predictTicks: 20, passIQ: 1.0, wobble: 0, aggression: 1.0 },
};

function predictBallPosition(sim: SimulationState, spec: StadiumSpec, ticks: number): { x: number; y: number } {
  let x = sim.ball.x;
  let y = sim.ball.y;
  let vx = sim.ball.vx;
  let vy = sim.ball.vy;
  const maxY = spec.fieldHeight / 2 - spec.ballRadius;
  const maxX = spec.fieldWidth / 2 - spec.ballRadius;

  for (let i = 0; i < ticks; i++) {
    x += vx;
    y += vy;
    vx *= spec.ballDamping;
    vy *= spec.ballDamping;
    if (y > maxY) {
      y = maxY - (y - maxY);
      vy *= -0.58;
    } else if (y < -maxY) {
      y = -maxY - (y + maxY);
      vy *= -0.58;
    }
    if (Math.abs(y) > spec.goalHalfHeight - spec.ballRadius) {
      if (x > maxX) {
        x = maxX - (x - maxX);
        vx *= -0.58;
      } else if (x < -maxX) {
        x = -maxX - (x + maxX);
        vx *= -0.58;
      }
    }
  }
  return { x, y };
}

function pointToSegmentDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.0001) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

function laneClearance(ax: number, ay: number, bx: number, by: number, opponents: DiscPlayer[]): number {
  let minD = 9999;
  for (const opp of opponents) {
    const d = pointToSegmentDist(opp.x, opp.y, ax, ay, bx, by) - opp.radius;
    if (d < minD) minD = d;
  }
  return minD;
}

function chooseOpenGoalTarget(
  bx: number,
  by: number,
  attackGoalX: number,
  goalHalfH: number,
  opponents: DiscPlayer[]
): { x: number; y: number; clearance: number } {
  const samples = [-0.84, -0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66, 0.84];
  let best = { x: attackGoalX, y: 0, clearance: -999 };
  let bestScore = -9999;
  for (const f of samples) {
    const gy = f * goalHalfH;
    const clear = laneClearance(bx, by, attackGoalX, gy, opponents);
    // Prefer open corners (far post / near post) over dead center
    const cornerBonus = Math.abs(f) * 9;
    // Slight preference for the far post on diagonal angles
    const farPostBonus = Math.sign(gy) !== Math.sign(by) && Math.abs(by) > 25 ? 6 : 0;
    const score = clear + cornerBonus + farPostBonus;
    if (score > bestScore) {
      bestScore = score;
      best = { x: attackGoalX, y: gy, clearance: clear };
    }
  }
  return best;
}

function chooseBestPassTarget(
  bot: DiscPlayer,
  sim: SimulationState,
  spec: StadiumSpec,
  teammates: DiscPlayer[],
  opponents: DiscPlayer[],
  dir: number
): { x: number; y: number; score: number; dist: number; isThroughBall: boolean } | null {
  const bx = sim.ball.x;
  const by = sim.ball.y;
  const fieldHalfW = spec.fieldWidth / 2;
  const fieldHalfH = spec.fieldHeight / 2;
  const attackGoalX = dir * fieldHalfW;
  let best: { x: number; y: number; score: number; dist: number; isThroughBall: boolean } | null = null;

  for (const mate of teammates) {
    if (mate.id === bot.id) continue;
    const dist = Math.hypot(mate.x - bx, mate.y - by);
    if (dist < 56 || dist > fieldHalfW * 1.25) continue;

    // Lead passing into stride/space — stronger forward lead for attacking through balls!
    const mateAhead = (mate.x - bx) * dir;
    const isThroughBall = mateAhead > 40 && Math.hypot(mate.vx, mate.vy) > 0.7;
    const leadX = clamp(
      mate.x + mate.vx * (isThroughBall ? 16 : 11) + dir * (isThroughBall ? 38 : 18),
      -fieldHalfW + 32,
      fieldHalfW - 32
    );
    const leadY = clamp(mate.y + mate.vy * 10, -fieldHalfH + 28, fieldHalfH - 28);

    const clearance = laneClearance(bx, by, leadX, leadY, opponents);
    if (clearance < 6) continue; // lane is blocked by an opponent

    // Check if the teammate has a great shooting angle on goal (for smart cutbacks & square tap-ins!)
    const mateShot = chooseOpenGoalTarget(leadX, leadY, attackGoalX, spec.goalHalfHeight, opponents);
    const mateGoalDist = Math.hypot(attackGoalX - leadX, leadY);
    const tapInBonus = mateGoalDist < fieldHalfW * 0.75 && mateShot.clearance > 22 ? 42 : 0;

    // Reward open space, forward progression, switching wings, and supporting the human player
    const oppSpace = Math.min(...opponents.map((o) => Math.hypot(o.x - leadX, o.y - leadY)), 210);
    const wingSwitchBonus = Math.abs(mate.y - by) > fieldHalfH * 0.5 ? 18 : 0;
    const humanBonus = !mate.isBot ? 34 : 0;
    const score =
      clearance * 1.05 +
      mateAhead * 0.52 +
      oppSpace * 0.34 +
      tapInBonus +
      wingSwitchBonus +
      humanBonus +
      (isThroughBall ? 24 : 0);

    if (!best || score > best.score) {
      best = { x: leadX, y: leadY, score, dist, isThroughBall };
    }
  }
  return best;
}

type TacticalRole = 'gk' | 'def' | 'press' | 'striker' | 'mid';

function assignBotRole(
  bot: DiscPlayer,
  sim: SimulationState,
  teamMates: DiscPlayer[],
  predBall: { x: number; y: number },
  defendGoalX: number,
  dir: number
): { role: TacticalRole; humanHasBallControl: boolean } {
  const count = teamMates.length;
  if (count === 1) return { role: 'press', humanHasBallControl: false };

  const humanMate = teamMates.find((m) => !m.isBot && m.id !== bot.id);
  const humanDistToBall = humanMate ? Math.hypot(humanMate.x - predBall.x, humanMate.y - predBall.y) : 9999;
  const ballInOurBox = Math.abs(predBall.x - defendGoalX) < 120;

  // Determine if our human teammate is already actively playing the ball (so AI supports instead of crowding!)
  const humanHasBallControl = Boolean(
    humanMate &&
      (humanDistToBall < 125 ||
        (humanDistToBall < 185 &&
          teamMates.every((m) => m.id === humanMate.id || Math.hypot(m.x - predBall.x, m.y - predBall.y) > humanDistToBall - 25)))
  );

  // Assign Goalkeeper role on 2v2+ to the teammate deepest/closest to own goal (never overriding human unless human is deep)
  const botsOnly = teamMates.filter((m) => m.isBot);
  const sortedByGoal = [...botsOnly].sort(
    (a, b) => Math.hypot(a.x - defendGoalX, a.y) - Math.hypot(b.x - defendGoalX, b.y)
  );
  const gkCandidate = count >= 2 ? sortedByGoal[0] : null;
  const humanIsGuardingGoal = Boolean(humanMate && Math.hypot(humanMate.x - defendGoalX, humanMate.y) < 115);

  if (gkCandidate && bot.id === gkCandidate.id && !humanIsGuardingGoal) {
    // Only step off GK duty if ball is right inside our penalty box and no other teammate is closer
    const botDist = Math.hypot(bot.x - predBall.x, bot.y - predBall.y);
    const closestAny = teamMates.reduce(
      (min, m) => Math.min(min, Math.hypot(m.x - predBall.x, m.y - predBall.y)),
      9999
    );
    if (!ballInOurBox || botDist > closestAny + 8) {
      return { role: 'gk', humanHasBallControl };
    }
  }

  // Remaining outfield bots (excluding GK)
  const outfieldBots = botsOnly.filter((m) => !(gkCandidate && m.id === gkCandidate.id && !humanIsGuardingGoal));
  const sortedOutfieldByBall = [...outfieldBots].sort(
    (a, b) => Math.hypot(a.x - predBall.x, a.y - predBall.y) - Math.hypot(b.x - predBall.x, b.y - predBall.y)
  );

  // Closest outfield bot presses ONLY when the human teammate is NOT already on the ball
  if (!humanHasBallControl && sortedOutfieldByBall[0]?.id === bot.id) {
    return { role: 'press', humanHasBallControl };
  }

  // If the ball is in our defensive half and there's a spare outfield bot, hold goal-side Defender/Pivot
  const ballInOurHalf = dir === 1 ? predBall.x < 25 : predBall.x > -25;
  if (count >= 3 && ballInOurHalf && outfieldBots.length >= 2) {
    const deepestOutfield = [...outfieldBots].sort((a, b) => (a.x - b.x) * dir)[0];
    if (deepestOutfield?.id === bot.id) {
      return { role: 'def', humanHasBallControl };
    }
  }

  // When human is carrying the ball, split teammates intelligently: striker run + defensive cover/mid triangle
  if (humanHasBallControl) {
    if (outfieldBots.length === 1) {
      // Single AI partner on 2v2 with human: make smart attacking run when human drives forward, cover when deep
      const humanAhead = (humanMate!.x - predBall.x) * dir > -35;
      return { role: humanAhead ? 'striker' : 'mid', humanHasBallControl };
    }
    const idx = sortedOutfieldByBall.findIndex((m) => m.id === bot.id);
    if (idx === 0) return { role: 'striker', humanHasBallControl };
    if (idx === 1) return { role: 'mid', humanHasBallControl };
    return { role: 'def', humanHasBallControl };
  }

  // Non-pressing bots during AI possession take striker / mid / defender roles
  const idx = sortedOutfieldByBall.findIndex((m) => m.id === bot.id);
  if (idx === 1) return { role: 'striker', humanHasBallControl };
  if (idx === 2) return { role: 'mid', humanHasBallControl };
  return { role: 'def', humanHasBallControl };
}

export function computeBotInput(
  sim: SimulationState,
  bot: DiscPlayer,
  difficulty: BotDifficulty
): PlayerInput {
  const spec = STADIUMS[sim.stadiumId];
  const cfg = DIFFICULTY_PARAMS[difficulty];
  const fieldHalfW = spec.fieldWidth / 2;
  const fieldHalfH = spec.fieldHeight / 2;
  const dir = bot.side === 'home' ? 1 : -1;
  const attackGoalX = dir * fieldHalfW;
  const defendGoalX = -dir * fieldHalfW;

  const teamMates = sim.players.filter((p) => p.side === bot.side).sort((a, b) => a.slotIndex - b.slotIndex);
  const opponents = sim.players.filter((p) => p.side !== bot.side);

  // Predict ball position including wall-bounce reflections
  const pred = predictBallPosition(sim, spec, cfg.predictTicks);
  const bx = pred.x;
  const by = pred.y;
  const distToRealBall = Math.hypot(sim.ball.x - bot.x, sim.ball.y - bot.y);

  const { role, humanHasBallControl } = assignBotRole(bot, sim, teamMates, pred, defendGoalX, dir);
  const closestOppDist = Math.min(
    ...opponents.map((o) => Math.hypot(o.x - sim.ball.x, o.y - sim.ball.y)),
    9999
  );
  const nearestOppToBot = Math.min(...opponents.map((o) => Math.hypot(o.x - bot.x, o.y - bot.y)), 9999);

  let targetX = bx;
  let targetY = by;
  let wantsKick = false;
  let softTouch = false;

  // ---------------- 1. KICKOFF TACTICS ----------------
  if (sim.phase === 'kickoff') {
    const closestMate = [...teamMates].sort(
      (a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)
    )[0];
    const isTaker = closestMate?.id === bot.id;

    if (sim.kickOffTeam === bot.side) {
      if (isTaker) {
        // Real kickoff play: lay off a crisp pass to a teammate in 2v2+, or drive a sharp angled snap shot!
        const passPartner =
          teamMates.find((m) => m.id !== bot.id && !m.isBot) ??
          teamMates.find((m) => m.id !== bot.id && m.position !== 'GK') ??
          teamMates.find((m) => m.id !== bot.id);
        if (passPartner && Math.random() < cfg.passIQ * 0.72) {
          const px = passPartner.x - sim.ball.x;
          const py = passPartner.y - sim.ball.y;
          const pl = Math.hypot(px, py) || 1;
          targetX = -(px / pl) * (bot.radius + sim.ball.radius + 3);
          targetY = -(py / pl) * (bot.radius + sim.ball.radius + 3);
          softTouch = true;
        } else {
          const angleSign = sim.tickCount % 2 === 0 ? 1 : -1;
          targetX = -dir * (bot.radius + 6);
          targetY = angleSign * 7;
        }
        if (distToRealBall <= bot.radius + sim.ball.radius + 14) {
          wantsKick = true;
        }
      } else if (role === 'gk') {
        targetX = defendGoalX + dir * Math.min(72, fieldHalfW * 0.14);
        targetY = 0;
      } else {
        // Support kickoff option inside own half ready for a one-two
        targetX = -dir * Math.min(108, fieldHalfW * 0.24);
        targetY = bot.slotIndex % 2 === 0 ? -fieldHalfH * 0.3 : fieldHalfH * 0.3;
      }
    } else {
      // Defending kickoff: block the direct shot lane outside center circle
      if (role === 'gk') {
        targetX = defendGoalX + dir * Math.min(62, fieldHalfW * 0.12);
        targetY = 0;
      } else if (role === 'press') {
        targetX = -dir * (spec.kickOffRadius + bot.radius + 16);
        targetY = 0;
      } else {
        targetX = -dir * (spec.kickOffRadius + 95);
        targetY = bot.slotIndex % 2 === 0 ? -72 : 72;
      }
    }
  }
  // ---------------- 2. GOALKEEPER ARC IQ ----------------
  else if (role === 'gk') {
    const ballThreatening = Math.abs(sim.ball.x - defendGoalX) < fieldHalfW * 0.34;
    const rushOut =
      ballThreatening &&
      Math.hypot(sim.ball.x - defendGoalX, sim.ball.y) < 125 &&
      distToRealBall < closestOppDist + 18;

    if (rushOut) {
      // Step out to clear safely toward the safer flank (never across goal center!)
      const clearSideY = sim.ball.y >= 0 ? fieldHalfH * 0.65 : -fieldHalfH * 0.65;
      const clearX = defendGoalX + dir * fieldHalfW * 0.7;
      const toCx = clearX - sim.ball.x;
      const toCy = clearSideY - sim.ball.y;
      const cl = Math.hypot(toCx, toCy) || 1;
      targetX = bx - (toCx / cl) * 16;
      targetY = by - (toCy / cl) * 16;

      if (distToRealBall <= bot.radius + sim.ball.radius + 13) {
        const align = ((sim.ball.x - bot.x) * dir) / (distToRealBall || 1);
        if (align > 0.25) wantsKick = true;
      }
    } else {
      // Real goalkeeper arc: stand along the ray from goal center toward the ball
      const gx = defendGoalX + dir * 8;
      const gy = 0;
      const vx = bx - gx;
      const vy = by - gy;
      const distGoalToBall = Math.hypot(vx, vy) || 1;
      const arcDepth = clamp(distGoalToBall * 0.16, 36, Math.min(82, fieldHalfW * 0.16));
      targetX = gx + (vx / distGoalToBall) * arcDepth;
      targetY = clamp((vy / distGoalToBall) * arcDepth * 1.15, -spec.goalHalfHeight * 0.82, spec.goalHalfHeight * 0.82);

      // Keep strictly inside goal mouth depth corridor
      if (dir === 1) targetX = clamp(targetX, defendGoalX + bot.radius + 6, defendGoalX + 100);
      else targetX = clamp(targetX, defendGoalX - 100, defendGoalX - bot.radius - 6);

      // Quick snap clear if ball reaches keeper
      if (distToRealBall <= bot.radius + sim.ball.radius + 14) {
        const awayFromOwnGoal = ((sim.ball.x - bot.x) * dir) / (distToRealBall || 1);
        if (awayFromOwnGoal > 0.3) wantsKick = true;
      }
    }
  }
  // ---------------- 3. GOAL-SIDE DEFENDER / PIVOT ----------------
  else if (role === 'def') {
    // Hold exact defensive lane between the ball and our goal center
    const t = 0.42;
    targetX = defendGoalX + (bx - defendGoalX) * t;
    targetY = by * 0.56;
    if (dir === 1) targetX = clamp(targetX, defendGoalX + 95, -fieldHalfW * 0.08);
    else targetX = clamp(targetX, fieldHalfW * 0.08, defendGoalX - 95);
    targetY = clamp(targetY, -fieldHalfH * 0.55, fieldHalfH * 0.55);

    // Step in cleanly to intercept if ball crosses near defender
    if (distToRealBall < 85 && (sim.ball.x - bot.x) * dir > -8) {
      targetX = bx - dir * 14;
      targetY = by;
      if (distToRealBall <= bot.radius + sim.ball.radius + 13) {
        const safePass = chooseBestPassTarget(bot, sim, spec, teamMates, opponents, dir);
        const aimX = safePass ? safePass.x : attackGoalX;
        const aimY = safePass ? safePass.y : by >= 0 ? fieldHalfH * 0.5 : -fieldHalfH * 0.5;
        const len = Math.hypot(aimX - sim.ball.x, aimY - sim.ball.y) || 1;
        const align =
          ((sim.ball.x - bot.x) * (aimX - sim.ball.x) + (sim.ball.y - bot.y) * (aimY - sim.ball.y)) /
          ((distToRealBall || 1) * len);
        if (align > 0.42) wantsKick = true;
      }
    }
  }
  // ---------------- 4. STRIKER DYNAMIC OFF-THE-BALL RUN ----------------
  else if (role === 'striker') {
    // Dynamic diagonal / overlapping / back-post runs that shift naturally over time so strikers feel alive!
    const runCycle = Math.sin(sim.tickCount * 0.022 + bot.slotIndex * 1.9);
    const ballInFinalThird = (bx - -attackGoalX) * dir > fieldHalfW * 1.15;
    const baseLaneSign = by > 18 ? -1 : by < -18 ? 1 : bot.slotIndex % 2 === 0 ? -1 : 1;
    // Cut inside toward the back post when the ball pushes wide into the final third
    const runY = ballInFinalThird
      ? baseLaneSign * fieldHalfH * 0.28 + runCycle * 18
      : baseLaneSign * fieldHalfH * 0.44 + runCycle * 32;
    const attackDepth = humanHasBallControl
      ? bx + dir * Math.min(195, fieldHalfW * 0.38)
      : bx + dir * Math.min(170, fieldHalfW * 0.33);
    targetX = attackDepth;
    if (dir === 1) targetX = clamp(targetX, -fieldHalfW * 0.08, fieldHalfW - 58);
    else targetX = clamp(targetX, -fieldHalfW + 58, fieldHalfW * 0.08);
    targetY = clamp(runY, -fieldHalfH * 0.68, fieldHalfH * 0.68);

    // Opportunistic one-touch volley finish OR smart layoff if a pass arrives near the striker!
    if (distToRealBall < 86) {
      const shot = chooseOpenGoalTarget(sim.ball.x, sim.ball.y, attackGoalX, spec.goalHalfHeight, opponents);
      const passOpt =
        shot.clearance < 14 && teamMates.length >= 2
          ? chooseBestPassTarget(bot, sim, spec, teamMates, opponents, dir)
          : null;
      const aimX = passOpt ? passOpt.x : shot.x;
      const aimY = passOpt ? passOpt.y : shot.y;
      if (passOpt) softTouch = passOpt.dist < 170;
      const sx = aimX - sim.ball.x;
      const sy = aimY - sim.ball.y;
      const sl = Math.hypot(sx, sy) || 1;
      targetX = bx - (sx / sl) * 16;
      targetY = by - (sy / sl) * 16;
      if (distToRealBall <= bot.radius + sim.ball.radius + 14) {
        const align = ((sim.ball.x - bot.x) * (sx / sl) + (sim.ball.y - bot.y) * (sy / sl)) / (distToRealBall || 1);
        if (align > cfg.kickThreshold) wantsKick = true;
      }
    }
  }
  // ---------------- 5. MIDFIELDER PASSING TRIANGLE & LATE BOX RUN ----------------
  else if (role === 'mid') {
    const laneOffset = by > 0 ? -Math.min(115, fieldHalfH * 0.46) : Math.min(115, fieldHalfH * 0.46);
    const wave = Math.sin(sim.tickCount * 0.018 + bot.slotIndex) * 26;
    const ballInAttack = (bx - -attackGoalX) * dir > fieldHalfW * 1.1;
    // Make late surging runs to the edge of the box for cutbacks & long shots!
    const desiredX = ballInAttack ? bx - dir * 72 : bx - dir * 88;
    targetX = clamp(desiredX, -fieldHalfW * 0.72, fieldHalfW * 0.68);
    targetY = clamp(by * 0.32 + laneOffset + wave, -fieldHalfH * 0.66, fieldHalfH * 0.66);

    // Actively intercept loose balls, ping smart passes, or rip a clean long shot!
    if (distToRealBall < 82 && !humanHasBallControl) {
      const shot = chooseOpenGoalTarget(sim.ball.x, sim.ball.y, attackGoalX, spec.goalHalfHeight, opponents);
      const distGoal = Math.hypot(attackGoalX - sim.ball.x, sim.ball.y);
      const passOpt =
        teamMates.length >= 2 ? chooseBestPassTarget(bot, sim, spec, teamMates, opponents, dir) : null;
      const shouldShoot = distGoal < fieldHalfW * 1.05 && shot.clearance > 22;
      const aimX = shouldShoot ? shot.x : passOpt ? passOpt.x : attackGoalX;
      const aimY = shouldShoot ? shot.y : passOpt ? passOpt.y : shot.y;
      if (!shouldShoot && passOpt) softTouch = passOpt.dist < 165 && !passOpt.isThroughBall;

      const ax = aimX - sim.ball.x;
      const ay = aimY - sim.ball.y;
      const al = Math.hypot(ax, ay) || 1;
      targetX = bx - (ax / al) * 16;
      targetY = by - (ay / al) * 16;
      if (distToRealBall <= bot.radius + sim.ball.radius + 14) {
        const align = ((sim.ball.x - bot.x) * (ax / al) + (sim.ball.y - bot.y) * (ay / al)) / (distToRealBall || 1);
        if (align > cfg.kickThreshold) wantsKick = true;
      }
    }
  }
  // ---------------- 6. ON-BALL PRESSER / PLAYMAKER ----------------
  else {
    const distToGoal = Math.hypot(attackGoalX - sim.ball.x, sim.ball.y);
    const shot = chooseOpenGoalTarget(sim.ball.x, sim.ball.y, attackGoalX, spec.goalHalfHeight, opponents);
    const bestPass =
      teamMates.length >= 2 && cfg.passIQ > 0.2
        ? chooseBestPassTarget(bot, sim, spec, teamMates, opponents, dir)
        : null;

    // Smart real-footballer decision: Shoot vs Pass (cutbacks/through balls!) vs Dribble wide!
    const inShootingRange = distToGoal < fieldHalfW * 1.05;
    const clearShot = shot.clearance > 16;
    const mateHasBetterLook = bestPass !== null && bestPass.score > 115 && !clearShot;
    const pressedByOpp = nearestOppToBot < 72;
    const shouldPass =
      bestPass !== null &&
      bestPass.score > 42 &&
      (mateHasBetterLook ||
        (!inShootingRange && (pressedByOpp || bestPass.isThroughBall || Math.random() < cfg.passIQ * 0.55)) ||
        (inShootingRange && !clearShot && bestPass.score > 58));

    let aimX = shot.x;
    let aimY = shot.y;

    if (shouldPass && bestPass) {
      aimX = bestPass.x;
      aimY = bestPass.y;
      softTouch = bestPass.dist < 175 && !bestPass.isThroughBall;
    } else if (!clearShot && !inShootingRange) {
      // Blocked lane in midfield: cut diagonally wide toward open wing space to open a passing lane
      aimX = sim.ball.x + dir * 120;
      aimY = sim.ball.y > 0 ? Math.max(-fieldHalfH * 0.58, sim.ball.y - 105) : Math.min(fieldHalfH * 0.58, sim.ball.y + 105);
    } else if (inShootingRange && !clearShot) {
      // Blocked shot near the box: shift slightly laterally to open a shooting window
      aimX = sim.ball.x + dir * 48;
      aimY = shot.y >= sim.ball.y ? Math.min(fieldHalfH * 0.55, sim.ball.y + 62) : Math.max(-fieldHalfH * 0.55, sim.ball.y - 62);
    }

    const toAimX = aimX - sim.ball.x;
    const toAimY = aimY - sim.ball.y;
    const aimLen = Math.hypot(toAimX, toAimY) || 1;
    const ax = toAimX / aimLen;
    const ay = toAimY / aimLen;

    const behindBall = dir === 1 ? bot.x < sim.ball.x - 1 : bot.x > sim.ball.x + 1;
    const tooCloseOwnGoal = Math.abs(sim.ball.x - defendGoalX) < 88;

    if (behindBall) {
      // Smooth curved approach behind ball aligned with the chosen shot/pass lane
      const approachOffset = clamp(distToRealBall - 14, 0, 28);
      targetX = bx - ax * approachOffset;
      targetY = by - ay * approachOffset;

      // Avoid pinning ball directly against top/bottom wall blindly
      if (Math.abs(sim.ball.y) > fieldHalfH - 28 && Math.abs(bot.y - sim.ball.y) < 12) {
        targetY += sim.ball.y > 0 ? -18 : 18;
      }

      if (distToRealBall <= bot.radius + sim.ball.radius + 14) {
        const align = ((sim.ball.x - bot.x) * ax + (sim.ball.y - bot.y) * ay) / (distToRealBall || 1);
        const kickGate = shouldPass ? Math.min(cfg.kickThreshold + 0.04, 0.66) : cfg.kickThreshold;
        if (align > kickGate) {
          wantsKick = true;
        }
      }
    } else {
      // Anti-own-goal arc around the ball (always swing WIDE around the ball, never push toward own net!)
      const avoidSign = bot.y <= sim.ball.y ? -1 : 1;
      const swingDist = tooCloseOwnGoal ? 48 : 40;
      targetX = bx - dir * (tooCloseOwnGoal ? 48 : 38);
      targetY = by + avoidSign * swingDist;
      targetY = clamp(targetY, -fieldHalfH + bot.radius + 8, fieldHalfH - bot.radius - 8);
      wantsKick = false;
    }
  }

  // ---------------- 7. TEAMMATE ANTI-CROWDING SEPARATION ----------------
  if (role !== 'press' && role !== 'gk') {
    for (const mate of teamMates) {
      if (mate.id === bot.id) continue;
      const dxm = bot.x - mate.x;
      const dym = bot.y - mate.y;
      const dm = Math.hypot(dxm, dym);
      const minSep = !mate.isBot ? 84 : 62;
      if (dm < minSep && dm > 1) {
        const push = ((minSep - dm) / minSep) * 45;
        targetX += (dxm / dm) * push;
        targetY += (dym / dm) * push;
      }
    }
  }

  // Keep target inside playable arena
  targetX = clamp(targetX, -spec.width / 2 + bot.radius, spec.width / 2 - bot.radius);
  targetY = clamp(targetY, -spec.height / 2 + bot.radius, spec.height / 2 - bot.radius);

  // Mild human-like imperfection on lower difficulties only
  if (cfg.wobble > 0) {
    targetY += Math.sin(sim.tickCount * 0.045 + bot.slotIndex * 2.3) * cfg.wobble;
  }

  const dx = targetX - bot.x;
  const dy = targetY - bot.y;
  const deadzone = 6;

  // Crisp weighted one-touch pass (tap kickPressed) vs full power strike on shots/through balls!
  return {
    left: dx < -deadzone,
    right: dx > deadzone,
    up: dy < -deadzone,
    down: dy > deadzone,
    kick: wantsKick && !softTouch,
    kickPressed: wantsKick && Math.random() < cfg.reaction,
  };
}

export function simulateQuickMatchResult(
  homeTeamId: string,
  awayTeamId: string,
  allowDraw = true
): { homeScore: number; awayScore: number } {
  const home = getTeamById(homeTeamId);
  const away = getTeamById(awayTeamId);
  const diff = (home.rating - away.rating) * 0.1 + 0.18; // subtle home edge

  const poisson = (lambda: number) => {
    const L = Math.exp(-Math.max(0.25, lambda));
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 9);
    return k - 1;
  };

  let hs = poisson(1.45 + diff * 0.85);
  let as = poisson(1.25 - diff * 0.7);

  if (!allowDraw && hs === as) {
    if (Math.random() < 0.5 + clamp(diff * 0.25, -0.35, 0.35)) hs++;
    else as++;
  }
  return { homeScore: hs, awayScore: as };
}
