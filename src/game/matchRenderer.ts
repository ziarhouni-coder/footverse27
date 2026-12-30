import { GoalCelebrationType, KitColors, PitchTheme, SimEvent, StadiumSpec } from '../shared/types';
import { STADIUM_APRON_END_PAD, STADIUM_APRON_Y } from '../shared/pitchPhysics';
import {
  CELEBRATION_EMOJIS,
  drawCelebrationOverFX,
  drawCelebrationUnderFX,
  getCelebrationPose,
  getTeammateEmoji,
} from './celebrationFx';

export interface RenderPlayer {
  id: string;
  shortName: string;
  number: number;
  side: 'home' | 'away';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kicking: boolean;
  kickFlash: number;
  chargeTime: number;
  isBot: boolean;
  ownerName?: string;
}

export interface RenderState {
  spec: StadiumSpec;
  theme: PitchTheme;
  homeKit: KitColors;
  awayKit: KitColors;
  kickOffTeam: 'home' | 'away';
  phase: string;
  lastGoalSide?: 'home' | 'away' | null;
  lastScorerId?: string | null;
  lastCelebration?: GoalCelebrationType | null;
  lastCelebrationLine?: string | null;
  celebrationElapsed?: number;
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    spinAngle: number;
    lastKickPower: number;
  };
  players: RenderPlayer[];
  localPlayerIds: Set<string>;
  showNames: boolean;
  cameraMode: 'full' | 'dynamic';
}

interface Spectator {
  x: number;
  y: number;
  row: number;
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
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'rect';
  rot: number;
  vrot: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

export class MatchRenderer {
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private ballTrail: TrailPoint[] = [];
  private camX = 0;
  private camY = 0;
  private screenShake = 0;
  private animTime = 0;
  private spectators: Spectator[] = [];
  private crowdKey = '';

  public resetEffects(): void {
    this.particles = [];
    this.shockwaves = [];
    this.ballTrail = [];
    this.camX = 0;
    this.camY = 0;
    this.screenShake = 0;
  }

  private ensureCrowd(spec: StadiumSpec, homeKit: KitColors, awayKit: KitColors): void {
    const key = `${spec.id}_${homeKit.primary}_${awayKit.primary}`;
    if (this.crowdKey === key && this.spectators.length > 0) return;
    this.crowdKey = key;
    this.spectators = [];

    // Deterministic pseudo-random helper so crowd never flickers
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const pickColor = (side: 'home' | 'away') => {
      const kit = side === 'home' ? homeKit : awayKit;
      const r = rand();
      if (r < 0.48) return kit.primary;
      if (r < 0.68) return kit.secondary;
      const neutrals = ['#CBD5E1', '#94A3B8', '#334155', '#E2E8F0', '#475569'];
      return neutrals[Math.floor(rand() * neutrals.length)];
    };

    const fhw = spec.fieldWidth / 2;
    const fhh = spec.fieldHeight / 2;
    const rows = 2;
    const rowSpacing = 10;
    const colSpacing = 15;

    // Top & bottom slim stadium stands framing a wide open turf apron
    for (const vert of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const y = vert * (fhh + STADIUM_APRON_Y + 8 + r * rowSpacing);
        const startX = -fhw - 20;
        const endX = fhw + 20;
        for (let x = startX; x <= endX; x += colSpacing) {
          if (rand() < 0.08) continue;
          const side: 'home' | 'away' = x < 0 ? 'home' : 'away';
          this.spectators.push({
            x: x + (rand() - 0.5) * 3.5,
            y: y + (rand() - 0.5) * 1.6,
            row: r,
            color: pickColor(side),
            side,
            phase: rand() * Math.PI * 2,
            size: 3.9 + rand() * 0.8,
          });
        }
      }
    }

    // Behind-goal slim end stands behind the wide end apron
    for (const horiz of [-1, 1]) {
      const side: 'home' | 'away' = horiz === -1 ? 'home' : 'away';
      for (let r = 0; r < 2; r++) {
        const x = horiz * (fhw + spec.goalDepth + STADIUM_APRON_END_PAD + 8 + r * 10);
        for (let y = -fhh + 8; y <= fhh - 8; y += 15) {
          if (rand() < 0.1) continue;
          this.spectators.push({
            x: x + (rand() - 0.5) * 1.6,
            y: y + (rand() - 0.5) * 3,
            row: r,
            color: pickColor(side),
            side,
            phase: rand() * Math.PI * 2,
            size: 3.9 + rand() * 0.8,
          });
        }
      }
    }
  }

  public emitEvents(events: SimEvent[], homeKit: KitColors, awayKit: KitColors): void {
    for (const ev of events) {
      if (ev.type === 'kick' && ev.x !== undefined && ev.y !== undefined) {
        const power = ev.power ?? 0.5;
        this.shockwaves.push({
          x: ev.x,
          y: ev.y,
          radius: 8,
          maxRadius: 24 + power * 26,
          alpha: 0.72,
          color: '#FFFFFF',
        });
        if (power > 0.72) {
          this.screenShake = Math.max(this.screenShake, 2.5);
        }
      } else if (ev.type === 'post' && ev.x !== undefined && ev.y !== undefined) {
        this.shockwaves.push({
          x: ev.x,
          y: ev.y,
          radius: 6,
          maxRadius: 34,
          alpha: 0.85,
          color: '#FDE047',
        });
        this.screenShake = Math.max(this.screenShake, 5);
        for (let i = 0; i < 8; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.5 + Math.random() * 2.5;
          this.particles.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.2,
            size: 2.5,
            color: '#FEF08A',
            shape: 'circle',
            rot: 0,
            vrot: 0,
          });
        }
      } else if (ev.type === 'goal' && ev.x !== undefined && ev.y !== undefined) {
        this.screenShake = Math.max(this.screenShake, 9);
        const kit = ev.side === 'away' ? awayKit : homeKit;
        const colors = [kit.primary, kit.secondary, '#FFFFFF', '#FACC15', '#1DB954'];
        for (let i = 0; i < 48; i++) {
          const ang = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.35;
          const spd = 2.0 + Math.random() * 5.8;
          this.particles.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.9,
            size: 4 + Math.random() * 5,
            color: colors[i % colors.length],
            shape: i % 2 === 0 ? 'rect' : 'circle',
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 12,
          });
        }
        this.shockwaves.push({
          x: ev.x,
          y: ev.y,
          radius: 10,
          maxRadius: 150,
          alpha: 0.9,
          color: '#FFFFFF',
        });
        // Extra confetti burst firing out from the scoring spectators' stands
        for (const sp of this.spectators) {
          if (ev.side && sp.side !== ev.side) continue;
          if (Math.random() > 0.12) continue;
          const vx = (sp.x < 0 ? 1 : -1) * (0.4 + Math.random() * 1.8) + (Math.random() - 0.5) * 2.2;
          const vy = (sp.y < 0 ? 1 : -1) * (0.8 + Math.random() * 2.2);
          this.particles.push({
            x: sp.x,
            y: sp.y,
            vx,
            vy,
            life: 0,
            maxLife: 1.0 + Math.random() * 0.7,
            size: 3 + Math.random() * 3.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            shape: 'rect',
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 14,
          });
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number, state: RenderState, dt: number): void {
    const { spec, theme } = state;
    this.animTime += dt;
    this.ensureCrowd(spec, state.homeKit, state.awayKit);

    // Update effects
    this.screenShake = Math.max(0, this.screenShake - dt * 22);
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
    if (ballSpeed > 4.2 || state.ball.lastKickPower > 0.3) {
      this.ballTrail.push({ x: state.ball.x, y: state.ball.y, alpha: Math.min(0.6, ballSpeed / 12) });
      if (this.ballTrail.length > 14) this.ballTrail.shift();
    }
    for (let i = this.ballTrail.length - 1; i >= 0; i--) {
      this.ballTrail[i].alpha -= dt * 2.4;
      if (this.ballTrail[i].alpha <= 0) this.ballTrail.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 12);
      s.alpha -= dt * 2.2;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= 0.95;
      pt.vy *= 0.95;
      pt.rot += pt.vrot * dt;
    }

    // Outer stadium apron fill
    ctx.save();
    ctx.fillStyle = theme.outerBg;
    ctx.fillRect(0, 0, width, height);

    // Subtle stadium radial vignette around outer background
    const bgGrad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.25,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    bgGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
    bgGrad.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Compute camera scale flush edge-to-edge so the pitch & wide turf apron fill the viewport
    const standThickness = 26;
    const outerWorldW = spec.fieldWidth + (spec.goalDepth + STADIUM_APRON_END_PAD + standThickness) * 2;
    const outerWorldH = spec.fieldHeight + (STADIUM_APRON_Y + standThickness) * 2;
    const fitScale = Math.min(width / outerWorldW, height / outerWorldH);
    const scale = state.cameraMode === 'dynamic' ? fitScale * 1.16 : fitScale;

    if (state.cameraMode === 'dynamic') {
      const targetX = state.ball.x * 0.42;
      const targetY = state.ball.y * 0.42;
      const maxPanX = Math.max(0, (outerWorldW * scale - width) / (2 * scale) + 24);
      const maxPanY = Math.max(0, (outerWorldH * scale - height) / (2 * scale) + 20);
      this.camX += (Math.max(-maxPanX, Math.min(maxPanX, targetX)) - this.camX) * Math.min(1, dt * 6);
      this.camY += (Math.max(-maxPanY, Math.min(maxPanY, targetY)) - this.camY) * Math.min(1, dt * 6);
    } else {
      this.camX = 0;
      this.camY = 0;
    }

    const shakeX = (Math.random() - 0.5) * this.screenShake;
    const shakeY = (Math.random() - 0.5) * this.screenShake;

    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    ctx.scale(scale, scale);
    ctx.translate(-this.camX, -this.camY);

    const fw = spec.fieldWidth;
    const fh = spec.fieldHeight;
    const hw = fw / 2;
    const hh = fh / 2;
    const r = spec.cornerRadius;

    // 1. Wide turf apron, slim stadium stands & animated spectators
    this.drawStandsAndSpectators(
      ctx,
      spec,
      state.phase,
      state.lastGoalSide ?? null,
      theme.id === 'futsal_wood',
      theme.outerBg
    );

    // 2. Clipped striped mowed grass pitch
    ctx.save();
    this.traceRoundedRect(ctx, -hw, -hh, fw, fh, r);
    ctx.clip();

    const stripes = 12;
    const stripeW = fw / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? theme.stripeA : theme.stripeB;
      ctx.fillRect(-hw + i * stripeW, -hh, stripeW + 1, fh);
    }

    // Subtle floodlight sheen across pitch center
    if (theme.ambientGlow) {
      const pitchLight = ctx.createRadialGradient(0, 0, 20, 0, 0, fw * 0.58);
      pitchLight.addColorStop(0, theme.ambientGlow);
      pitchLight.addColorStop(1, 'rgba(0,0,0,0.08)');
      ctx.fillStyle = pitchLight;
      ctx.fillRect(-hw, -hh, fw, fh);
    }

    // Subtle hardwood grain lines for Futsal theme
    if (theme.id === 'futsal_wood') {
      ctx.strokeStyle = 'rgba(72, 42, 16, 0.08)';
      ctx.lineWidth = 1;
      for (let y = -hh; y <= hh; y += 14) {
        ctx.beginPath();
        ctx.moveTo(-hw, y);
        ctx.lineTo(hw, y);
        ctx.stroke();
      }
    }

    // Penalty box subtle shading
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    const boxW = Math.min(205, fw * 0.155);
    const boxH = Math.min(spec.goalHalfHeight * 2.45, fh * 0.68);
    ctx.fillRect(-hw, -boxH / 2, boxW, boxH);
    ctx.fillRect(hw - boxW, -boxH / 2, boxW, boxH);

    // 3. Crisp pitch markings
    ctx.strokeStyle = theme.lineColor;
    ctx.lineWidth = 3;

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(0, hh);
    ctx.stroke();

    // Center circle (accented lightly during kickoff)
    ctx.beginPath();
    ctx.arc(0, 0, spec.kickOffRadius, 0, Math.PI * 2);
    if (state.phase === 'kickoff') {
      ctx.save();
      ctx.strokeStyle = state.kickOffTeam === 'home' ? state.homeKit.primary : state.awayKit.primary;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.stroke();
    }

    // Center spot
    ctx.fillStyle = theme.lineColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes & 6-yard areas
    ctx.strokeRect(-hw, -boxH / 2, boxW, boxH);
    ctx.strokeRect(hw - boxW, -boxH / 2, boxW, boxH);
    const sixW = boxW * 0.4;
    const sixH = spec.goalHalfHeight * 1.38;
    ctx.strokeRect(-hw, -sixH / 2, sixW, sixH);
    ctx.strokeRect(hw - sixW, -sixH / 2, sixW, sixH);

    // Penalty spots
    ctx.beginPath();
    ctx.arc(-hw + boxW * 0.72, 0, 3, 0, Math.PI * 2);
    ctx.arc(hw - boxW * 0.72, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    // Corner arcs
    if (r === 0) {
      ctx.beginPath();
      ctx.arc(-hw, -hh, 16, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hw, -hh, 16, Math.PI / 2, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hw, hh, 16, Math.PI, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-hw, hh, 16, Math.PI * 1.5, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Outer pitch boundary crisp white border
    ctx.strokeStyle = theme.lineColor;
    ctx.lineWidth = 3;
    this.traceRoundedRect(ctx, -hw, -hh, fw, fh, r);
    ctx.stroke();

    // 4. Goals (crosshatch net meshes + steel frame)
    this.drawGoal(ctx, -hw, -spec.goalHalfHeight, -spec.goalDepth, spec.goalHalfHeight * 2, theme);
    this.drawGoal(ctx, hw, -spec.goalHalfHeight, spec.goalDepth, spec.goalHalfHeight * 2, theme);

    // 5. Shockwaves on turf
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Ball power trail
    for (const pt of this.ballTrail) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = Math.max(0, pt.alpha * 0.45);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, state.ball.radius * (0.5 + pt.alpha * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Player discs (with crisp kick ring, team kit pattern & goal celebrations!)
    const isGoalCeleb = state.phase === 'goal_celebration' && Boolean(state.lastGoalSide);
    const activeCeleb: GoalCelebrationType = state.lastCelebration ?? 'knee_slide';
    const celebTime = state.celebrationElapsed ?? 0;
    for (const p of state.players) {
      const kit = p.side === 'home' ? state.homeKit : state.awayKit;
      const isLocal = state.localPlayerIds.has(p.id);
      const isScorer = isGoalCeleb && state.lastScorerId === p.id;
      const isCelebratingTeam = isGoalCeleb && p.side === state.lastGoalSide;
      const isDejectedTeam = isGoalCeleb && p.side !== state.lastGoalSide;
      this.drawPlayerDisc(
        ctx,
        p,
        kit,
        isLocal,
        state.showNames,
        isCelebratingTeam
          ? {
              celeb: activeCeleb,
              elapsed: celebTime,
              isScorer,
              quote: state.lastCelebrationLine ?? undefined,
            }
          : undefined,
        isDejectedTeam
      );
    }

    // 8. Soccer ball (crisp shadow + rolling panel pattern)
    this.drawBall(ctx, state.ball);

    // 9. Goalposts rendered on top of nets for physical clarity
    const posts = [
      { x: -hw, y: -spec.goalHalfHeight },
      { x: -hw, y: spec.goalHalfHeight },
      { x: hw, y: -spec.goalHalfHeight },
      { x: hw, y: spec.goalHalfHeight },
    ];
    for (const post of posts) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(post.x + 1.5, post.y + 2, spec.postRadius + 1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.postColor;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(post.x, post.y, spec.postRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny metallic highlight
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(post.x - spec.postRadius * 0.3, post.y - spec.postRadius * 0.3, spec.postRadius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Celebration confetti particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'rect') {
        ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.66);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawStandsAndSpectators(
    ctx: CanvasRenderingContext2D,
    spec: StadiumSpec,
    phase: string,
    lastGoalSide: 'home' | 'away' | null,
    isFutsal: boolean,
    apronColor: string
  ): void {
    const fhw = spec.fieldWidth / 2;
    const fhh = spec.fieldHeight / 2;
    const endStart = fhw + spec.goalDepth + STADIUM_APRON_END_PAD;
    const apronY = STADIUM_APRON_Y;
    const standThickness = 26;
    const tierDepth = apronY + standThickness;
    const sideDepth = standThickness;

    ctx.save();
    // Base slim concrete stand slab along outer edge of the stadium
    const standBase = isFutsal ? '#1F2937' : '#18212C';
    const standStep = isFutsal ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.05)';
    const outerW = (endStart + sideDepth) * 2;
    const outerH = (fhh + tierDepth) * 2;

    ctx.fillStyle = standBase;
    ctx.fillRect(-endStart - sideDepth, -fhh - tierDepth, outerW, outerH);

    // Wide open turf run-off apron between the pitch lines and the stands
    ctx.fillStyle = isFutsal ? '#2B3544' : apronColor;
    ctx.fillRect(-endStart, -fhh - apronY, endStart * 2, (fhh + apronY) * 2);

    // Compact tier step lines (2 slim rows)
    ctx.strokeStyle = standStep;
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 2; i++) {
      const yTop = -fhh - apronY - i * 10;
      const yBot = fhh + apronY + i * 10;
      ctx.beginPath();
      ctx.moveTo(-endStart - sideDepth, yTop);
      ctx.lineTo(endStart + sideDepth, yTop);
      ctx.moveTo(-endStart - sideDepth, yBot);
      ctx.lineTo(endStart + sideDepth, yBot);
      ctx.stroke();
    }
    for (let i = 1; i <= 2; i++) {
      const xL = -endStart - i * 10;
      const xR = endStart + i * 10;
      ctx.beginPath();
      ctx.moveTo(xL, -fhh - tierDepth);
      ctx.lineTo(xL, fhh + tierDepth);
      ctx.moveTo(xR, -fhh - tierDepth);
      ctx.lineTo(xR, fhh + tierDepth);
      ctx.stroke();
    }

    // Crisp pitch-side barrier rail (matches exact physics wall!)
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-endStart, -fhh - apronY, endStart * 2, (fhh + apronY) * 2);

    // Render spectators with lively goal celebration reaction (jumping, waving arms, scarves & stand flash!)
    const celebrating = phase === 'goal_celebration';
    if (celebrating) {
      const pulse = 0.14 + Math.abs(Math.sin(this.animTime * 9)) * 0.18;
      ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.5})`;
      if (lastGoalSide === 'home') {
        ctx.fillRect(-endStart - sideDepth, -fhh - tierDepth, endStart + sideDepth, standThickness);
        ctx.fillRect(-endStart - sideDepth, fhh + apronY, endStart + sideDepth, standThickness);
        ctx.fillRect(-endStart - sideDepth, -fhh - apronY, sideDepth, (fhh + apronY) * 2);
      } else if (lastGoalSide === 'away') {
        ctx.fillRect(0, -fhh - tierDepth, endStart + sideDepth, standThickness);
        ctx.fillRect(0, fhh + apronY, endStart + sideDepth, standThickness);
        ctx.fillRect(endStart, -fhh - apronY, sideDepth, (fhh + apronY) * 2);
      }
    }

    for (const sp of this.spectators) {
      const isCheering = celebrating && (lastGoalSide === null || sp.side === lastGoalSide);
      const isDejected = celebrating && lastGoalSide !== null && sp.side !== lastGoalSide;
      const bounce = isCheering
        ? -Math.abs(Math.sin(this.animTime * 13 + sp.phase)) * 6.5
        : isDejected
          ? 1.5
          : Math.sin(this.animTime * 1.9 + sp.phase) * 0.9;
      const sx = sp.x;
      const sy = sp.y + bounce;

      // Waving arms & team-color scarf burst when cheering!
      if (isCheering) {
        const wave = Math.sin(this.animTime * 16 + sp.phase * 1.7) * 3.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx - sp.size * 0.85, sy - 1);
        ctx.lineTo(sx - sp.size * 1.45, sy - sp.size * 1.6 + wave * 0.4);
        ctx.moveTo(sx + sp.size * 0.85, sy - 1);
        ctx.lineTo(sx + sp.size * 1.45, sy - sp.size * 1.6 - wave * 0.4);
        ctx.stroke();

        // Occasional scarf / flag waved high in the scoring fans section
        if (Math.floor(sp.phase * 10) % 3 === 0) {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx - sp.size * 1.5, sy - sp.size * 1.75 + wave * 0.5);
          ctx.lineTo(sx + sp.size * 1.5, sy - sp.size * 1.75 - wave * 0.5);
          ctx.stroke();
        }
      }

      // Seated body / shirt in team colors
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
      ctx.fill();

      // Head highlight so each dot reads unmistakably as a spectator
      ctx.fillStyle = isCheering ? '#FEF08A' : isDejected ? 'rgba(148, 163, 184, 0.55)' : 'rgba(241, 215, 190, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy - 0.5, sp.size * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    if (r <= 0) {
      ctx.rect(x, y, w, h);
      return;
    }
    const cr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + cr, y);
    ctx.lineTo(x + w - cr, y);
    ctx.arcTo(x + w, y, x + w, y + cr, cr);
    ctx.lineTo(x + w, y + h - cr);
    ctx.arcTo(x + w, y + h, x + w - cr, y + h, cr);
    ctx.lineTo(x + cr, y + h);
    ctx.arcTo(x, y + h, x, y + h - cr, cr);
    ctx.lineTo(x, y + cr);
    ctx.arcTo(x, y, x + cr, y, cr);
    ctx.closePath();
  }

  private drawGoal(ctx: CanvasRenderingContext2D, lineX: number, topY: number, signedDepth: number, height: number, theme: PitchTheme): void {
    const x0 = signedDepth < 0 ? lineX + signedDepth : lineX;
    const w = Math.abs(signedDepth);

    ctx.save();
    // Subtle dark recessed net interior
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x0, topY, w, height);

    // Crosshatch net mesh
    ctx.strokeStyle = theme.netColor;
    ctx.lineWidth = 1.2;
    const step = 11;
    ctx.beginPath();
    for (let x = x0; x <= x0 + w; x += step) {
      ctx.moveTo(x, topY);
      ctx.lineTo(x, topY + height);
    }
    for (let y = topY; y <= topY + height; y += step) {
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + w, y);
    }
    ctx.stroke();

    // Goal outer steel frame
    ctx.strokeStyle = theme.netFrame;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(lineX, topY);
    ctx.lineTo(lineX + signedDepth, topY);
    ctx.lineTo(lineX + signedDepth, topY + height);
    ctx.lineTo(lineX, topY + height);
    ctx.stroke();
    ctx.restore();
  }

  private drawPlayerDisc(
    ctx: CanvasRenderingContext2D,
    p: RenderPlayer,
    kit: KitColors,
    isLocal: boolean,
    showNames: boolean,
    celebInfo?: { celeb: GoalCelebrationType; elapsed: number; isScorer: boolean; quote?: string },
    isDejected = false
  ): void {
    ctx.save();

    const pose = celebInfo ? getCelebrationPose(celebInfo.celeb, celebInfo.elapsed, celebInfo.isScorer) : { offsetY: 0, scale: 1, shadowScale: 1 };
    const drawX = p.x;
    const drawY = p.y + pose.offsetY;
    const drawR = p.radius * pose.scale;

    if (celebInfo) {
      drawCelebrationUnderFX(ctx, p.x, p.y, p.vx, p.vy, p.radius, kit, celebInfo.celeb, celebInfo.elapsed, celebInfo.isScorer);
    }

    // Local controlled player crisp outer indicator ring
    if (isLocal) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(drawX, drawY, drawR + 7, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle charge progress arc when holding kick
      if (p.chargeTime > 0.05) {
        const pct = Math.min(1, p.chargeTime / 0.6);
        ctx.strokeStyle = pct > 0.8 ? '#FACC15' : '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(drawX, drawY, drawR + 7, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      }
    }

    // Contact ground shadow (scales slightly when player jumps during celebration!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.arc(p.x + 2, p.y + 3, p.radius * pose.shadowScale, 0, Math.PI * 2);
    ctx.fill();

    if (isDejected) {
      ctx.globalAlpha = 0.72;
    }

    // Clip to player circle to paint crisp authentic kit pattern
    ctx.save();
    ctx.beginPath();
    ctx.arc(drawX, drawY, drawR, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = kit.primary;
    ctx.fillRect(drawX - drawR, drawY - drawR, drawR * 2, drawR * 2);

    ctx.fillStyle = kit.secondary;
    if (kit.pattern === 'stripes') {
      const w = (drawR * 2) / 5;
      for (let i = 1; i < 5; i += 2) {
        ctx.fillRect(drawX - drawR + i * w, drawY - drawR, w, drawR * 2);
      }
    } else if (kit.pattern === 'hoops') {
      const h = (drawR * 2) / 5;
      for (let i = 1; i < 5; i += 2) {
        ctx.fillRect(drawX - drawR, drawY - drawR + i * h, drawR * 2, h);
      }
    } else if (kit.pattern === 'halves') {
      ctx.fillRect(drawX, drawY - drawR, drawR, drawR * 2);
    } else if (kit.pattern === 'sash') {
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(-Math.PI / 4);
      ctx.fillRect(-drawR * 1.4, -4.5, drawR * 2.8, 9);
      ctx.restore();
    } else if (kit.pattern === 'cross') {
      ctx.fillRect(drawX - 3.5, drawY - drawR, 7, drawR * 2);
      ctx.fillRect(drawX - drawR, drawY - 3.5, drawR * 2, 7);
    }

    // Subtle top specular disc shading for crisp polish
    const grad = ctx.createRadialGradient(drawX - drawR * 0.35, drawY - drawR * 0.35, 1, drawX, drawY, drawR * 1.15);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(drawX - drawR, drawY - drawR, drawR * 2, drawR * 2);

    ctx.restore();

    // Thick crisp disc outline (flashes bright WHITE when kicking, gold when celebrating scorer!)
    const ringFlash = p.kicking || p.kickFlash > 0.2;
    ctx.strokeStyle = celebInfo?.isScorer ? '#FACC15' : ringFlash ? '#FFFFFF' : '#0F172A';
    ctx.lineWidth = celebInfo?.isScorer || ringFlash ? 3.2 : 2.6;
    ctx.beginPath();
    ctx.arc(drawX, drawY, drawR, 0, Math.PI * 2);
    ctx.stroke();

    // Shirt number — swapped for an expressive emoji while celebrating!
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (celebInfo) {
      const emoji = celebInfo.isScorer ? CELEBRATION_EMOJIS[celebInfo.celeb] : getTeammateEmoji(p.number);
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(drawR * 0.98)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      const metrics = ctx.measureText(emoji);
      const vOffset =
        metrics.actualBoundingBoxAscent !== undefined && metrics.actualBoundingBoxDescent !== undefined
          ? (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
          : 1;
      ctx.fillText(emoji, drawX, drawY + vOffset);
      ctx.restore();
    } else {
      ctx.font = `700 ${Math.round(drawR * 0.85)}px "Barlow Condensed", sans-serif`;
      const isLightPrimary = kit.primary.toLowerCase() === '#ffffff' || kit.primary.toLowerCase() === '#f8fafc' || kit.primary.toLowerCase() === '#ffdf00' || kit.primary.toLowerCase() === '#fde100';
      if (kit.pattern === 'stripes' || kit.pattern === 'halves' || kit.pattern === 'sash') {
        ctx.lineWidth = 3;
        ctx.strokeStyle = isLightPrimary ? '#FFFFFF' : 'rgba(15, 23, 42, 0.9)';
        ctx.strokeText(String(p.number), drawX, drawY + 0.8);
      }
      ctx.fillStyle = kit.text;
      ctx.fillText(String(p.number), drawX, drawY + 0.8);
    }

    // Simple special effects & celebratory chat bubble above scorer
    if (celebInfo) {
      drawCelebrationOverFX(
        ctx,
        drawX,
        drawY,
        drawR,
        kit,
        celebInfo.celeb,
        celebInfo.elapsed,
        celebInfo.isScorer,
        celebInfo.quote
      );
    }

    // Compact player nameplate below disc
    if (showNames) {
      const label = p.ownerName || p.shortName;
      ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.strokeText(label, drawX, drawY + drawR + 5);
      ctx.fillStyle = isLocal ? '#FFFFFF' : 'rgba(241, 245, 249, 0.92)';
      ctx.fillText(label, drawX, drawY + drawR + 5);
    }

    ctx.restore();
  }

  private drawBall(
    ctx: CanvasRenderingContext2D,
    ball: RenderState['ball']
  ): void {
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.arc(ball.x + 1.8, ball.y + 2.4, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Base crisp white match ball
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rolling classic pentagon seam mark
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.spinAngle);
    ctx.fillStyle = '#1E293B';
    const pr = ball.radius * 0.36;
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * ball.radius * 0.85, Math.sin(ang) * ball.radius * 0.85, pr * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp thick dark ball outline
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.8, ball.radius * 0.22);
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
