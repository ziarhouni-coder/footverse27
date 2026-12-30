import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  Trophy,
  RefreshCw,
  Keyboard,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  CompactSimSnapshot,
  MatchResult,
  MatchSettings,
  PlayerInput,
  PlayerProfile,
  SimulationState,
  UserSettings,
} from '../shared/types';
import {
  computeBotInput,
  createSimulation,
  FIXED_DT,
  kitsConflict,
  PITCH_THEMES,
  STADIUMS,
  stepSimulation,
} from '../shared/pitchPhysics';
import { getTeamById } from '../shared/teamsData';
import { MatchRenderer } from '../game/matchRenderer';
import { sound } from '../game/sound';
import { ControlBindings, formatKeyCode } from '../game/controls';
import { TeamCrest } from './TeamCrest';

export interface ActiveMatchConfig {
  mode: 'kickoff' | 'career' | 'tournament' | 'local_2p' | 'online' | 'practice';
  practiceWithKeeper?: boolean;
  label: string; // e.g. "Premier League · Matchday 4"
  homeTeamId: string;
  awayTeamId: string;
  settings: MatchSettings;
  homeLineup?: PlayerProfile[];
  awayLineup?: PlayerProfile[];
  userSide?: 'home' | 'away' | 'both';
  allowDraw?: boolean;
  onExit: () => void;
  onComplete?: (result: MatchResult) => void;
  onGoToPenalties?: (tiedResult: MatchResult) => void;
  // Online multiplayer bindings
  onlineClientId?: string;
  onlineSnapshot?: CompactSimSnapshot | null;
  onSendOnlineInput?: (input: PlayerInput) => void;
  onHostStopOnline?: () => void;
  isOnlineHost?: boolean;
  // Customizable controls
  controls: ControlBindings;
  controlsModalOpen?: boolean;
  onOpenControls: () => void;
  userSettings?: UserSettings;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const PitchView: React.FC<{ config: ActiveMatchConfig }> = ({ config }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<MatchRenderer>(new MatchRenderer());
  const simRef = useRef<SimulationState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pendingKickP1Ref = useRef(false);
  const pendingKickP2Ref = useRef(false);
  const prevPhaseRef = useRef<SimulationState['phase']>('kickoff');
  const onlineSimRef = useRef<CompactSimSnapshot | null>(config.onlineSnapshot ?? null);
  const prevOnlineInputRef = useRef<string>('');
  const localControlSlotRef = useRef<string>('h_0');
  const touchInputRef = useRef<PlayerInput>({ up: false, down: false, left: false, right: false, kick: false });
  const controlsRef = useRef<ControlBindings>(config.controls);
  const controlsModalOpenRef = useRef<boolean>(Boolean(config.controlsModalOpen));

  useEffect(() => {
    controlsRef.current = config.controls;
  }, [config.controls]);

  useEffect(() => {
    controlsModalOpenRef.current = Boolean(config.controlsModalOpen);
    if (config.controlsModalOpen) {
      keysRef.current.clear();
    }
  }, [config.controlsModalOpen]);

  const [muted, setMuted] = useState(sound.muted);
  const [paused, setPaused] = useState(false);
  const [cameraMode, setCameraMode] = useState<'full' | 'dynamic'>(
    config.settings.stadiumId === 'big' || config.settings.stadiumId === 'grand' || config.settings.stadiumId === 'world_cup'
      ? 'dynamic'
      : 'full'
  );
  const [showNames, setShowNames] = useState(true);
  const [hud, setHud] = useState({
    homeScore: 0,
    awayScore: 0,
    clockSeconds: 0,
    phase: 'kickoff' as string,
    isGoldenGoal: false,
    extraTimeRemaining: 0,
    lastGoalSide: null as 'home' | 'away' | null,
    lastGoalText: '',
    lastGoalSubtext: '',
    activePlayerName: '',
    activePlayerNum: 0,
  });
  const [finalResult, setFinalResult] = useState<MatchResult | null>(null);
  const [endedTiedForPens, setEndedTiedForPens] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const EXTRA_TIME_SECONDS = 30;

  const homeTeam = getTeamById(config.homeTeamId);
  const awayTeam = getTeamById(config.awayTeamId);
  const isOnline = config.mode === 'online';
  const pensEnabled = Boolean(config.settings.penaltiesAfterExtraTime && config.onGoToPenalties && !isOnline);

  // Keep latest online snapshot accessible inside RAF
  useEffect(() => {
    if (isOnline && config.onlineSnapshot) {
      const prev = onlineSimRef.current;
      onlineSimRef.current = config.onlineSnapshot;
      const evs = config.onlineSnapshot.events;
      if (evs && evs.length > 0) {
        const useAwayKit = kitsConflict(homeTeam.homeKit, awayTeam.homeKit);
        rendererRef.current.emitEvents(evs, homeTeam.homeKit, useAwayKit ? awayTeam.awayKit : awayTeam.homeKit);
        playSimEvents(evs);
      }
      if (
        !prev ||
        prev.homeScore !== config.onlineSnapshot.homeScore ||
        prev.awayScore !== config.onlineSnapshot.awayScore ||
        Math.floor(prev.clockSeconds) !== Math.floor(config.onlineSnapshot.clockSeconds) ||
        prev.phase !== config.onlineSnapshot.phase
      ) {
        setHud({
          homeScore: config.onlineSnapshot.homeScore,
          awayScore: config.onlineSnapshot.awayScore,
          clockSeconds: config.onlineSnapshot.clockSeconds,
          phase: config.onlineSnapshot.phase,
          isGoldenGoal: config.onlineSnapshot.isGoldenGoal,
          extraTimeRemaining: 0,
          lastGoalSide: config.onlineSnapshot.lastGoalSide,
          lastGoalText: config.onlineSnapshot.lastGoalText,
          lastGoalSubtext: config.onlineSnapshot.lastGoalSubtext,
          activePlayerName: '',
          activePlayerNum: 0,
        });
      }
    }
  }, [config.onlineSnapshot, isOnline, homeTeam, awayTeam]);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    } else {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  };

  const showTouchControls =
    config.userSettings?.showMobileControls === 'always'
      ? true
      : config.userSettings?.showMobileControls === 'off'
        ? false
        : isTouchDevice;

  const playSimEvents = (events: Array<{ type: string; power?: number }>) => {
    for (const ev of events) {
      if (ev.type === 'kick') sound.playKick(ev.power ?? 0.5);
      else if (ev.type === 'post') sound.playPost(ev.power ?? 0.6);
      else if (ev.type === 'wall') sound.playWall();
      else if (ev.type === 'goal') sound.playGoal();
      else if (ev.type === 'whistle_start') sound.playWhistle('start');
      else if (ev.type === 'whistle_end') sound.playWhistle('end');
    }
  };

  const switchControlledPlayer = (sim: SimulationState) => {
    const userSide = config.userSide === 'away' ? 'away' : 'home';
    const candidates = sim.players.filter((p) => p.side === userSide);
    if (candidates.length <= 1) return;
    // Switch to the teammate closest to the ball (other than current)
    const current = candidates.find((p) => p.controllerId === 'local1');
    const sorted = [...candidates]
      .filter((p) => p.id !== current?.id)
      .sort((a, b) => Math.hypot(a.x - sim.ball.x, a.y - sim.ball.y) - Math.hypot(b.x - sim.ball.x, b.y - sim.ball.y));
    const next = sorted[0];
    if (next && current) {
      current.isBot = true;
      current.controllerId = 'bot';
      current.ownerName = current.shortName;
      next.isBot = false;
      next.controllerId = 'local1';
      next.ownerName = config.mode === 'local_2p' ? 'P1' : next.shortName;
      localControlSlotRef.current = next.id;
      setHud((h) => ({ ...h, activePlayerName: next.shortName, activePlayerNum: next.number }));
    }
  };

  // Initialize offline simulation
  const initLocalSim = () => {
    const userSide = config.userSide === 'away' ? 'away' : 'home';
    const teamSize = Math.max(1, Math.min(5, config.settings.teamSize));
    const homeControllers =
      config.mode === 'local_2p'
        ? Array.from({ length: teamSize }, (_, i) => ({
            id: i === 0 ? 'local1' : 'bot',
            name: i === 0 ? 'P1' : '',
            isBot: i > 0,
          }))
        : userSide === 'home'
          ? Array.from({ length: teamSize }, (_, i) => ({
              id: i === 0 ? 'local1' : 'bot',
              name: i === 0 ? 'YOU' : '',
              isBot: i > 0,
            }))
          : Array.from({ length: teamSize }, () => ({ id: 'bot', name: '', isBot: true }));

    const awayControllers =
      config.mode === 'local_2p'
        ? Array.from({ length: teamSize }, (_, i) => ({
            id: i === 0 ? 'local2' : 'bot',
            name: i === 0 ? 'P2' : '',
            isBot: i > 0,
          }))
        : userSide === 'away'
          ? Array.from({ length: teamSize }, (_, i) => ({
              id: i === 0 ? 'local1' : 'bot',
              name: i === 0 ? 'YOU' : '',
              isBot: i > 0,
            }))
          : Array.from({ length: teamSize }, () => ({ id: 'bot', name: '', isBot: true }));

    const sim = createSimulation({
      homeTeamId: config.homeTeamId,
      awayTeamId: config.awayTeamId,
      settings: {
        ...config.settings,
        timeLimitSeconds: config.mode === 'practice' ? 0 : config.settings.timeLimitSeconds,
        scoreLimit: config.mode === 'practice' ? 0 : config.settings.scoreLimit,
        extraTimeGoldenGoal:
          config.mode === 'practice' ? false : config.allowDraw === false ? true : config.settings.extraTimeGoldenGoal,
      },
      homeLineup: config.homeLineup,
      awayLineup: config.awayLineup,
      localMode: config.mode === 'local_2p' ? 'local_2p' : 'vs_cpu',
      homeControllers,
      awayControllers,
    });

    if (config.mode === 'practice') {
      if (!config.practiceWithKeeper) {
        sim.players = sim.players.filter((p) => p.side === 'home');
      } else {
        const spec = STADIUMS[sim.stadiumId];
        sim.players = sim.players.filter((p, _, arr) => p.side === 'home' || p === arr.find((a) => a.side === 'away'));
        const gk = sim.players.find((p) => p.side === 'away');
        if (gk) {
          gk.x = spec.fieldWidth / 2 - gk.radius - 16;
          gk.y = 0;
          gk.vx = 0;
          gk.vy = 0;
          gk.ownerName = 'GK';
        }
      }
      sim.phase = 'playing';
      const shooter = sim.players.find((p) => p.side === 'home');
      if (shooter) {
        shooter.x = -120;
        shooter.y = 0;
      }
    }

    for (const p of sim.players) {
      if (p.isBot && !p.ownerName) p.ownerName = p.shortName;
      if (p.controllerId === 'local1') {
        localControlSlotRef.current = p.id;
      }
    }

    simRef.current = sim;
    rendererRef.current.resetEffects();
    setFinalResult(null);
    setEndedTiedForPens(false);
    setPaused(false);
    const active = sim.players.find((p) => p.controllerId === 'local1');
    setHud({
      homeScore: 0,
      awayScore: 0,
      clockSeconds: 0,
      phase: 'kickoff',
      isGoldenGoal: false,
      extraTimeRemaining: 0,
      lastGoalSide: null,
      lastGoalText: '',
      lastGoalSubtext: '',
      activePlayerName: active?.shortName ?? '',
      activePlayerNum: active?.number ?? 0,
    });
    sound.playWhistle('start');
  };

  useEffect(() => {
    if (!isOnline) {
      initLocalSim();
    } else {
      rendererRef.current.resetEffects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.homeTeamId, config.awayTeamId, config.settings.stadiumId, config.mode]);

  // Keyboard bindings (reads live customizable bindings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsModalOpenRef.current) return;
      const code = e.code;
      const c = controlsRef.current;
      const p1 = c.p1;
      const p2 = c.p2;

      const isBound =
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        Object.values(p1).includes(code) ||
        Object.values(p2).includes(code);
      if (isBound && e.target === document.body) {
        e.preventDefault();
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      sound.unlock();

      if (code === 'Escape' || code === p1.pause) {
        if (!isOnline && !finalResult) {
          setPaused((prev) => {
            const next = !prev;
            if (simRef.current) {
              if (next) {
                prevPhaseRef.current = simRef.current.phase;
                simRef.current.phase = 'paused';
              } else {
                simRef.current.phase = prevPhaseRef.current;
              }
            }
            return next;
          });
        }
        return;
      }

      if (code === 'KeyR' && config.mode === 'practice' && simRef.current) {
        const sim = simRef.current;
        sim.ball.x = 0;
        sim.ball.y = 0;
        sim.ball.vx = 0;
        sim.ball.vy = 0;
        sim.ball.lastKickPower = 0;
        const me = sim.players.find((p) => p.controllerId === 'local1');
        if (me) {
          me.x = -120;
          me.y = 0;
          me.vx = 0;
          me.vy = 0;
        }
        sim.phase = 'playing';
        return;
      }

      if (code === p1.switchPlayer && !isOnline && simRef.current) {
        switchControlledPlayer(simRef.current);
        return;
      }

      if (!keysRef.current.has(code)) {
        const isP1Kick = code === p1.kick || code === p1.altKick;
        const isP2Kick = code === p2.kick || code === p2.altKick;
        if (isP1Kick) {
          pendingKickP1Ref.current = true;
        }
        if (isP2Kick) {
          pendingKickP2Ref.current = true;
        }
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, finalResult]);

  // Main 60fps simulation & canvas render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTick = 0;

    const getLocalP1Input = (): PlayerInput => {
      const k = keysRef.current;
      const t = touchInputRef.current;
      const c = controlsRef.current;
      const p1 = c.p1;
      const dualArrows = config.mode !== 'local_2p' && c.allowArrowsForP1;
      const up = k.has(p1.up) || (dualArrows && k.has('ArrowUp')) || t.up;
      const down = k.has(p1.down) || (dualArrows && k.has('ArrowDown')) || t.down;
      const left = k.has(p1.left) || (dualArrows && k.has('ArrowLeft')) || t.left;
      const right = k.has(p1.right) || (dualArrows && k.has('ArrowRight')) || t.right;
      const kick = k.has(p1.kick) || k.has(p1.altKick) || t.kick;
      const kickPressed = pendingKickP1Ref.current;
      pendingKickP1Ref.current = false;
      return { up, down, left, right, kick, kickPressed };
    };

    const getLocalP2Input = (): PlayerInput => {
      const k = keysRef.current;
      const p2 = controlsRef.current.p2;
      const kickPressed = pendingKickP2Ref.current;
      pendingKickP2Ref.current = false;
      return {
        up: k.has(p2.up),
        down: k.has(p2.down),
        left: k.has(p2.left),
        right: k.has(p2.right),
        kick: k.has(p2.kick) || k.has(p2.altKick),
        kickPressed,
      };
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(200, Math.floor(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const theme = PITCH_THEMES[config.settings.themeId] ?? PITCH_THEMES.classic_turf;

          if (isOnline) {
            const inp = getLocalP1Input();
            const keyStr = `${inp.up ? 1 : 0}${inp.down ? 1 : 0}${inp.left ? 1 : 0}${inp.right ? 1 : 0}${inp.kick ? 1 : 0}${inp.kickPressed ? 1 : 0}`;
            if (config.onSendOnlineInput && (keyStr !== prevOnlineInputRef.current || inp.kickPressed)) {
              prevOnlineInputRef.current = keyStr;
              config.onSendOnlineInput(inp);
            }

            const snap = onlineSimRef.current;
            if (snap) {
              const spec = STADIUMS[snap.stadiumId];
              const useAway = kitsConflict(homeTeam.homeKit, awayTeam.homeKit);
              const localIds = new Set<string>();
              snap.players.forEach((p) => {
                if (p.controllerId === config.onlineClientId) localIds.add(p.id);
              });
              rendererRef.current.render(
                ctx,
                w,
                h,
                {
                  spec,
                  theme,
                  homeKit: homeTeam.homeKit,
                  awayKit: useAway ? awayTeam.awayKit : awayTeam.homeKit,
                  kickOffTeam: snap.kickOffTeam,
                  phase: snap.phase,
                  lastGoalSide: snap.lastGoalSide,
                  lastScorerId: snap.lastScorerId,
                  lastCelebration: snap.lastCelebration,
                  lastCelebrationLine: snap.lastCelebrationLine,
                  celebrationElapsed: snap.celebrationElapsed,
                  ball: {
                    ...snap.ball,
                    radius: spec.ballRadius,
                  },
                  players: snap.players.map((p) => ({
                    ...p,
                    radius: spec.playerRadius,
                  })),
                  localPlayerIds: localIds,
                  showNames,
                  cameraMode,
                },
                dt
              );
            }
          } else {
            const sim = simRef.current;
            if (sim) {
              accumulator += dt;
              while (accumulator >= FIXED_DT) {
                if (sim.phase !== 'paused' && sim.phase !== 'fulltime') {
                  const inputs: Record<string, PlayerInput> = {};
                  const p1Inp = getLocalP1Input();
                  const p2Inp = config.mode === 'local_2p' ? getLocalP2Input() : null;

                  for (const p of sim.players) {
                    if (p.controllerId === 'local1') {
                      inputs[p.id] = p1Inp;
                    } else if (p.controllerId === 'local2' && p2Inp) {
                      inputs[p.id] = p2Inp;
                    } else if (config.mode === 'practice' && p.side === 'away') {
                      const spec = STADIUMS[sim.stadiumId];
                      const goalX = spec.fieldWidth / 2 - p.radius - 16;
                      const clampY = Math.max(-spec.goalHalfHeight + 18, Math.min(spec.goalHalfHeight - 18, sim.ball.y * 0.72));
                      inputs[p.id] = {
                        up: p.y > clampY + 8,
                        down: p.y < clampY - 8,
                        left: p.x > goalX + 5,
                        right: p.x < goalX - 5,
                        kick: Math.hypot(sim.ball.x - p.x, sim.ball.y - p.y) < p.radius + sim.ball.radius + 14,
                      };
                    } else {
                      inputs[p.id] = computeBotInput(sim, p, config.settings.difficulty);
                    }
                  }

                  stepSimulation(sim, inputs, FIXED_DT);
                  if (sim.events.length > 0) {
                    rendererRef.current.emitEvents(sim.events, sim.homeKit, sim.awayKit);
                    playSimEvents(sim.events);
                  }

                  const updatedPhase: string = sim.phase;
                  if (
                    pensEnabled &&
                    sim.isGoldenGoal &&
                    sim.timeLimitSeconds > 0 &&
                    sim.homeScore === sim.awayScore &&
                    updatedPhase === 'playing' &&
                    sim.clockSeconds >= sim.timeLimitSeconds + EXTRA_TIME_SECONDS
                  ) {
                    sim.phase = 'fulltime';
                    sound.playWhistle('end');
                    const res: MatchResult = {
                      homeTeamId: sim.homeTeamId,
                      awayTeamId: sim.awayTeamId,
                      homeScore: sim.homeScore,
                      awayScore: sim.awayScore,
                      stats: { ...sim.stats, goals: [...sim.stats.goals] },
                      durationSeconds: Math.round(sim.clockSeconds),
                      endedByGoldenGoal: false,
                    };
                    setEndedTiedForPens(true);
                    setFinalResult(res);
                  } else if (updatedPhase === 'fulltime') {
                    const res: MatchResult = {
                      homeTeamId: sim.homeTeamId,
                      awayTeamId: sim.awayTeamId,
                      homeScore: sim.homeScore,
                      awayScore: sim.awayScore,
                      stats: { ...sim.stats, goals: [...sim.stats.goals] },
                      durationSeconds: Math.round(sim.clockSeconds),
                      endedByGoldenGoal: sim.isGoldenGoal,
                    };
                    setEndedTiedForPens(false);
                    setFinalResult(res);
                  }
                }
                accumulator -= FIXED_DT;
              }

              const localIds = new Set<string>();
              sim.players.forEach((p) => {
                if (p.controllerId === 'local1' || p.controllerId === 'local2') localIds.add(p.id);
              });

              const spec = STADIUMS[sim.stadiumId];
              rendererRef.current.render(
                ctx,
                w,
                h,
                {
                  spec,
                  theme,
                  homeKit: sim.homeKit,
                  awayKit: sim.awayKit,
                  kickOffTeam: sim.kickOffTeam,
                  phase: sim.phase,
                  lastGoalSide: sim.lastGoalSide,
                  lastScorerId: sim.lastScorerId,
                  lastCelebration: sim.lastCelebration,
                  lastCelebrationLine: sim.lastCelebrationLine,
                  celebrationElapsed: sim.celebrationElapsed,
                  ball: sim.ball,
                  players: sim.players,
                  localPlayerIds: localIds,
                  showNames,
                  cameraMode,
                },
                dt
              );

              hudTick++;
              if (hudTick % 6 === 0) {
                const active = sim.players.find((p) => p.controllerId === 'local1');
                const etRem =
                  pensEnabled && sim.isGoldenGoal && sim.timeLimitSeconds > 0
                    ? Math.max(0, sim.timeLimitSeconds + EXTRA_TIME_SECONDS - sim.clockSeconds)
                    : 0;
                setHud({
                  homeScore: sim.homeScore,
                  awayScore: sim.awayScore,
                  clockSeconds: sim.clockSeconds,
                  phase: sim.phase,
                  isGoldenGoal: sim.isGoldenGoal,
                  extraTimeRemaining: etRem,
                  lastGoalSide: sim.lastGoalSide,
                  lastGoalText: sim.lastGoalText,
                  lastGoalSubtext: sim.lastGoalSubtext,
                  activePlayerName: active?.shortName ?? '',
                  activePlayerNum: active?.number ?? 0,
                });
              }
            }
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, cameraMode, showNames, config.mode, config.settings.themeId, config.settings.difficulty]);

  const toggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  };

  const togglePause = () => {
    if (isOnline || finalResult) return;
    setPaused((prev) => {
      const next = !prev;
      if (simRef.current) {
        if (next) {
          prevPhaseRef.current = simRef.current.phase;
          simRef.current.phase = 'paused';
        } else {
          simRef.current.phase = prevPhaseRef.current;
        }
      }
      return next;
    });
  };

  const remainingTime =
    config.settings.timeLimitSeconds > 0 && !hud.isGoldenGoal
      ? Math.max(0, config.settings.timeLimitSeconds - hud.clockSeconds)
      : hud.clockSeconds;

  const homePossPct = finalResult
    ? (() => {
        const tot = finalResult.stats.homePossessionTicks + finalResult.stats.awayPossessionTicks;
        return tot > 0 ? Math.round((finalResult.stats.homePossessionTicks / tot) * 100) : 50;
      })()
    : 50;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0C1116] text-slate-100 select-none overflow-hidden">
      {/* Broadcast Top Scoreboard Bar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-[#0E141B]/95 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={isOnline && config.isOnlineHost && config.onHostStopOnline ? config.onHostStopOnline : config.onExit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isOnline && config.isOnlineHost ? 'End Match' : 'Exit'}
          </button>
          <span className="hidden md:inline text-xs text-slate-400 truncate max-w-[240px]">{config.label}</span>
        </div>

        {/* FIFA / UCL Broadcast Score Bug */}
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
          <div
            className={`px-3 py-1.5 font-mono tabular-nums font-bold text-xs min-w-[66px] text-center ${
              hud.isGoldenGoal ? 'bg-amber-500 text-slate-950' : 'bg-[#1DB954] text-[#052E16]'
            }`}
          >
            {hud.isGoldenGoal
              ? hud.extraTimeRemaining > 0
                ? `ET ${formatClock(hud.extraTimeRemaining)}`
                : 'GG'
              : formatClock(remainingTime)}
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setCameraMode((c) => (c === 'full' ? 'dynamic' : 'full'))}
            title="Toggle Camera"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            {cameraMode === 'full' ? 'Full' : 'Follow'}
          </button>
          <button
            onClick={() => setShowNames((n) => !n)}
            title="Toggle Player Names"
            className="hidden sm:flex px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showNames ? 'Names On' : 'Names Off'}
          </button>
          {config.mode === 'practice' && (
            <button
              onClick={() => {
                const sim = simRef.current;
                if (!sim) return;
                sim.ball.x = 0;
                sim.ball.y = 0;
                sim.ball.vx = 0;
                sim.ball.vy = 0;
                const me = sim.players.find((p) => p.controllerId === 'local1');
                if (me) {
                  me.x = -120;
                  me.y = 0;
                  me.vx = 0;
                  me.vy = 0;
                }
                sim.phase = 'playing';
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-sky-200 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Ball (R)
            </button>
          )}
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            title="Fullscreen"
            className="hidden sm:flex p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {!isOnline && (
            <button
              onClick={togglePause}
              aria-label={paused ? 'Resume' : 'Pause'}
              className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Main Arena Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full bg-[#0C1116]">
        <canvas ref={canvasRef} className="block w-full h-full touch-none" />

        {/* Kickoff Cue */}
        {hud.phase === 'kickoff' && !paused && !finalResult && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#0C1116]/85 border border-white/15 rounded-md text-xs font-medium text-slate-200 tracking-wide">
            Kick Off · {hud.isGoldenGoal ? 'Golden Goal' : 'First touch starts the clock'}
          </div>
        )}

        {/* Golden Goal Indicator */}
        {hud.isGoldenGoal && hud.phase === 'playing' && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <div className="pointer-events-none px-4 py-1 bg-amber-500/90 text-slate-950 rounded-md font-display font-bold text-sm tracking-wide">
              {pensEnabled ? 'Extra Time · Golden Goal or Penalties' : 'Golden Goal · Next Goal Wins'}
            </div>
            {pensEnabled && simRef.current && (
              <button
                onClick={() => {
                  const sim = simRef.current!;
                  config.onGoToPenalties?.({
                    homeTeamId: sim.homeTeamId,
                    awayTeamId: sim.awayTeamId,
                    homeScore: sim.homeScore,
                    awayScore: sim.awayScore,
                    stats: { ...sim.stats, goals: [...sim.stats.goals] },
                    durationSeconds: Math.round(sim.clockSeconds),
                    endedByGoldenGoal: false,
                  });
                }}
                className="px-3 py-1 bg-[#0C1116]/90 border border-amber-400/60 hover:bg-amber-500 hover:text-slate-950 text-amber-300 rounded-md text-xs font-semibold transition-colors cursor-pointer"
              >
                Skip to Penalties
              </button>
            )}
          </div>
        )}

        {/* Goal Broadcast Celebration Banner (top-center so you can watch the scorer & teammates celebrate on the pitch!) */}
        {hud.phase === 'goal_celebration' && (
          <div className="pointer-events-none absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 bg-[#0C1116]/90 backdrop-blur-sm border border-white/20 rounded-xl px-7 py-3.5 text-center shadow-2xl">
            <div className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-none">
              Goal!
            </div>
            <div className="mt-1 font-display text-xl font-bold text-[#1DB954] tracking-wide">
              {hud.lastGoalText}
            </div>
            {hud.lastGoalSubtext && (
              <div className="mt-0.5 text-xs text-slate-300">{hud.lastGoalSubtext}</div>
            )}
          </div>
        )}

        {/* Pause Menu Overlay */}
        {paused && !finalResult && !isOnline && (
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-[#141B23] border border-white/10 rounded-xl p-6 text-center shadow-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">Paused</h2>
              <p className="mt-1 text-sm text-slate-400">
                {homeTeam.shortName} {hud.homeScore} – {hud.awayScore} {awayTeam.shortName}
              </p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  onClick={togglePause}
                  className="w-full py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  Resume Match
                </button>
                <button
                  onClick={config.onOpenControls}
                  className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/15 text-white font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Keyboard className="w-4 h-4" />
                  Controls Settings
                </button>
                {pensEnabled && hud.homeScore === hud.awayScore && simRef.current && (
                  <button
                    onClick={() => {
                      const sim = simRef.current!;
                      config.onGoToPenalties?.({
                        homeTeamId: sim.homeTeamId,
                        awayTeamId: sim.awayTeamId,
                        homeScore: sim.homeScore,
                        awayScore: sim.awayScore,
                        stats: { ...sim.stats, goals: [...sim.stats.goals] },
                        durationSeconds: Math.round(sim.clockSeconds),
                        endedByGoldenGoal: false,
                      });
                    }}
                    className="w-full py-2.5 px-4 bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                  >
                    Go to Penalties
                  </button>
                )}
                <button
                  onClick={() => initLocalSim()}
                  className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/15 text-white font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart Match
                </button>
                <button
                  onClick={config.onExit}
                  className="w-full py-2.5 px-4 bg-transparent hover:bg-white/5 text-slate-300 font-medium text-sm rounded-lg transition-colors cursor-pointer"
                >
                  Leave Match
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full-Time Results Overlay */}
        {finalResult && !isOnline && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-[#141B23] border border-white/10 rounded-xl p-6 sm:p-8 shadow-2xl">
              <div className="text-center">
                <div className="text-xs font-medium text-[#1DB954] tracking-wide">
                  {endedTiedForPens
                    ? 'After Extra Time · Decided by Penalties'
                    : finalResult.endedByGoldenGoal
                      ? 'Full Time · Golden Goal'
                      : 'Full Time'}
                </div>
                <div className="mt-4 flex items-center justify-center gap-6">
                  <div className="flex flex-col items-center gap-2 w-28">
                    <TeamCrest team={homeTeam} size={56} />
                    <span className="font-display font-bold text-lg text-white truncate max-w-full">
                      {homeTeam.shortName}
                    </span>
                  </div>
                  <div className="font-display text-6xl font-extrabold tabular-nums text-white tracking-tight">
                    {finalResult.homeScore} – {finalResult.awayScore}
                  </div>
                  <div className="flex flex-col items-center gap-2 w-28">
                    <TeamCrest team={awayTeam} size={56} />
                    <span className="font-display font-bold text-lg text-white truncate max-w-full">
                      {awayTeam.shortName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-sm">
                <StatBar label="Possession" home={`${homePossPct}%`} away={`${100 - homePossPct}%`} pct={homePossPct} />
                <StatBar
                  label="Shots"
                  home={String(finalResult.stats.homeShots)}
                  away={String(finalResult.stats.awayShots)}
                  pct={
                    finalResult.stats.homeShots + finalResult.stats.awayShots > 0
                      ? Math.round(
                          (finalResult.stats.homeShots /
                            (finalResult.stats.homeShots + finalResult.stats.awayShots)) *
                            100
                        )
                      : 50
                  }
                />
                <StatBar
                  label="Passes"
                  home={String(finalResult.stats.homePasses)}
                  away={String(finalResult.stats.awayPasses)}
                  pct={
                    finalResult.stats.homePasses + finalResult.stats.awayPasses > 0
                      ? Math.round(
                          (finalResult.stats.homePasses /
                            (finalResult.stats.homePasses + finalResult.stats.awayPasses)) *
                            100
                        )
                      : 50
                  }
                />
              </div>

              {/* Scorers */}
              {finalResult.stats.goals.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10 text-xs text-slate-400 flex flex-wrap justify-center gap-x-4 gap-y-1">
                  {finalResult.stats.goals.map((g, idx) => (
                    <span key={idx} className="tabular-nums">
                      {g.minute}' {g.scorerShortName}
                      {g.ownGoal ? ' (OG)' : ''}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {endedTiedForPens && config.onGoToPenalties ? (
                  <button
                    onClick={() => config.onGoToPenalties?.(finalResult)}
                    className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Take Penalties
                  </button>
                ) : config.onComplete ? (
                  <button
                    onClick={() => config.onComplete?.(finalResult)}
                    className="flex-1 py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Continue
                  </button>
                ) : (
                  <button
                    onClick={() => initLocalSim()}
                    className="flex-1 py-2.5 px-4 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Play Again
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

        {/* Touch controls overlay for mobile/tablet */}
        {showTouchControls && !paused && !finalResult && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-between px-4">
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 opacity-80">
              <div />
              <TouchBtn
                label="↑"
                onDown={() => (touchInputRef.current.up = true)}
                onUp={() => (touchInputRef.current.up = false)}
              />
              <div />
              <TouchBtn
                label="←"
                onDown={() => (touchInputRef.current.left = true)}
                onUp={() => (touchInputRef.current.left = false)}
              />
              <TouchBtn
                label="↓"
                onDown={() => (touchInputRef.current.down = true)}
                onUp={() => (touchInputRef.current.down = false)}
              />
              <TouchBtn
                label="→"
                onDown={() => (touchInputRef.current.right = true)}
                onUp={() => (touchInputRef.current.right = false)}
              />
            </div>
            <div className="pointer-events-auto flex items-end gap-2.5">
              {!isOnline && config.settings.teamSize > 1 && (
                <button
                  onTouchStart={(e) => {
                    e.preventDefault();
                    if (simRef.current) switchControlledPlayer(simRef.current);
                  }}
                  onClick={() => {
                    if (simRef.current) switchControlledPlayer(simRef.current);
                  }}
                  className="w-12 h-12 rounded-full bg-white/20 border border-white/40 text-white text-[10px] font-bold uppercase tracking-wide active:scale-95"
                >
                  Switch
                </button>
              )}
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  touchInputRef.current.kick = true;
                  pendingKickP1Ref.current = true;
                }}
                onTouchEnd={() => {
                  touchInputRef.current.kick = false;
                }}
                onMouseDown={() => {
                  touchInputRef.current.kick = true;
                  pendingKickP1Ref.current = true;
                }}
                onMouseUp={() => {
                  touchInputRef.current.kick = false;
                }}
                onMouseLeave={() => {
                  touchInputRef.current.kick = false;
                }}
                className="w-20 h-20 rounded-full bg-[#1DB954]/85 border-2 border-white/60 text-[#052E16] font-display font-extrabold text-lg tracking-wide active:scale-95"
              >
                Kick
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Slim Bottom Key Legend */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2 bg-[#0E141B] border-t border-white/10 text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-3 truncate">
          {config.mode === 'local_2p' ? (
            <>
              <span>
                P1: {formatKeyCode(config.controls.p1.up)}
                {formatKeyCode(config.controls.p1.left)}
                {formatKeyCode(config.controls.p1.down)}
                {formatKeyCode(config.controls.p1.right)} + {formatKeyCode(config.controls.p1.kick)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                P2: {formatKeyCode(config.controls.p2.up)}
                {formatKeyCode(config.controls.p2.left)}
                {formatKeyCode(config.controls.p2.down)}
                {formatKeyCode(config.controls.p2.right)} + {formatKeyCode(config.controls.p2.kick)}
              </span>
            </>
          ) : (
            <>
              <span>
                Move: {formatKeyCode(config.controls.p1.up)}
                {formatKeyCode(config.controls.p1.left)}
                {formatKeyCode(config.controls.p1.down)}
                {formatKeyCode(config.controls.p1.right)}
                {config.controls.allowArrowsForP1 ? ' / Arrows' : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kick: {formatKeyCode(config.controls.p1.kick)}
                {config.controls.p1.altKick ? ` / ${formatKeyCode(config.controls.p1.altKick)}` : ''}
              </span>
              {!isOnline && config.settings.teamSize > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Switch: {formatKeyCode(config.controls.p1.switchPlayer)}</span>
                </>
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0 tabular-nums">
          {hud.activePlayerName && !isOnline && (
            <span className="hidden sm:inline text-slate-200 font-medium">
              Controlling #{hud.activePlayerNum} {hud.activePlayerName}
              {config.settings.teamSize > 1 ? ' · Teammates: AI' : ''}
            </span>
          )}
          <span className="hidden md:inline">{STADIUMS[config.settings.stadiumId].name}</span>
          <button
            onClick={config.onOpenControls}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            Controls
          </button>
        </div>
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string; home: string; away: string; pct: number }> = ({ label, home, away, pct }) => (
  <div>
    <div className="flex items-center justify-between text-xs mb-1">
      <span className="font-mono tabular-nums text-white font-semibold">{home}</span>
      <span className="text-slate-400">{label}</span>
      <span className="font-mono tabular-nums text-white font-semibold">{away}</span>
    </div>
    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden flex">
      <div className="h-full bg-[#1DB954] transition-all duration-300" style={{ width: `${pct}%` }} />
      <div className="h-full bg-slate-500/70 transition-all duration-300 flex-1" />
    </div>
  </div>
);

const TouchBtn: React.FC<{ label: string; onDown: () => void; onUp: () => void }> = ({ label, onDown, onUp }) => (
  <button
    onTouchStart={(e) => {
      e.preventDefault();
      onDown();
    }}
    onTouchEnd={(e) => {
      e.preventDefault();
      onUp();
    }}
    className="w-12 h-12 rounded-lg bg-white/15 border border-white/25 text-white font-bold text-lg flex items-center justify-center active:bg-white/30"
  >
    {label}
  </button>
);
