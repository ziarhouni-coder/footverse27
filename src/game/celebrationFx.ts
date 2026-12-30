import { GoalCelebrationType, KitColors } from '../shared/types';

export const CELEBRATION_EMOJIS: Record<GoalCelebrationType, string> = {
  knee_slide: '😎',
  siuuu: '🔥',
  corner_flag: '🎉',
  arms_wide: '🙌',
  spin_dance: '🕺',
  shush: '🥶',
};

export const TEAMMATE_EMOJIS = ['😄', '🙌', '👏', '🔥', '🤩'];

export const CELEBRATION_QUOTES: Record<GoalCelebrationType, string[]> = {
  knee_slide: ['Too easy!', 'What a finish!', 'Pure class!', 'Smooth!'],
  siuuu: ['SIUUU!', 'BOOM!', 'Unstoppable!', 'What a goal!'],
  corner_flag: ['YESSS!', "Let's go!", 'Get in!', 'Come on!'],
  arms_wide: ['Who else?!', "I'm here!", 'What a moment!', 'Enjoy that!'],
  spin_dance: ['Dance time!', 'Too slick!', "Let's party!", 'Vibes!'],
  shush: ['Ice cold.', 'Stay calm.', 'Shhh...', 'Too quiet.'],
};

export function pickCelebrationQuote(celeb: GoalCelebrationType): string {
  const list = CELEBRATION_QUOTES[celeb];
  return list[Math.floor(Math.random() * list.length)];
}

export function getTeammateEmoji(seedNumber: number): string {
  return TEAMMATE_EMOJIS[Math.abs(seedNumber) % TEAMMATE_EMOJIS.length];
}

export interface CelebrationPose {
  offsetY: number;
  scale: number;
  shadowScale: number;
}

export function getCelebrationPose(
  celeb: GoalCelebrationType,
  elapsed: number,
  isScorer: boolean
): CelebrationPose {
  if (!isScorer) {
    const hop = Math.abs(Math.sin(elapsed * 9.5)) * 4;
    return { offsetY: -hop, scale: 1, shadowScale: 1 - hop * 0.025 };
  }
  if (celeb === 'siuuu') {
    if (elapsed > 0.5 && elapsed < 1.15) {
      const t = (elapsed - 0.5) / 0.65;
      const arc = Math.sin(t * Math.PI);
      return {
        offsetY: -arc * 18,
        scale: 1 + arc * 0.2,
        shadowScale: 1 - arc * 0.24,
      };
    }
    const postHop = Math.abs(Math.sin(elapsed * 8)) * 3.5;
    return { offsetY: -postHop, scale: 1.04, shadowScale: 1 - postHop * 0.02 };
  }
  if (celeb === 'knee_slide') {
    return { offsetY: elapsed > 0.5 ? 1 : -2, scale: 1.02, shadowScale: 1.05 };
  }
  if (celeb === 'shush') {
    return { offsetY: Math.sin(elapsed * 4.5) * 1.5, scale: 1.03, shadowScale: 0.98 };
  }
  const hop = Math.abs(Math.sin(elapsed * 10.5)) * 6;
  return { offsetY: -hop, scale: 1.04 + (hop / 6) * 0.05, shadowScale: 1 - hop * 0.02 };
}

export function drawCelebrationUnderFX(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius: number,
  kit: KitColors,
  celeb: GoalCelebrationType,
  elapsed: number,
  isScorer: boolean
): void {
  ctx.save();
  if (!isScorer) {
    const pulse = (Math.sin(elapsed * 8) + 1) * 0.5;
    ctx.strokeStyle = kit.primary;
    ctx.globalAlpha = 0.2 + pulse * 0.18;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius + 4 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (celeb === 'knee_slide') {
    // Crisp twin white turf-slide streaks behind the disc
    const spd = Math.hypot(vx, vy);
    const ux = spd > 0.2 ? vx / spd : 1;
    const uy = spd > 0.2 ? vy / spd : 0;
    const px = -uy;
    const py = ux;
    const streakLen = elapsed > 0.45 ? 24 + Math.min(20, spd * 5) : 12;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const sx = x + px * side * (radius * 0.45);
      const sy = y + py * side * (radius * 0.45);
      const grad = ctx.createLinearGradient(sx, sy, sx - ux * streakLen, sy - uy * streakLen);
      grad.addColorStop(0, 'rgba(255,255,255,0.75)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - ux * streakLen, sy - uy * streakLen);
      ctx.stroke();
    }
  }

  if (celeb === 'shush') {
    // Cool icy-blue frost ripple rings
    for (let i = 0; i < 2; i++) {
      const phase = (elapsed * 1.3 + i * 0.5) % 1;
      ctx.strokeStyle = '#38BDF8';
      ctx.globalAlpha = (1 - phase) * 0.72;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y, radius + phase * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (celeb === 'siuuu') {
    // Fiery golden expanding ring
    const phase = (elapsed * 1.6) % 1;
    ctx.strokeStyle = elapsed > 0.5 && elapsed < 1.3 ? '#F97316' : '#FACC15';
    ctx.globalAlpha = (1 - phase) * 0.85;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(x, y, radius + phase * 34, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Soft glowing highlight halo ring
    const pulse = (Math.sin(elapsed * 8) + 1) * 0.5;
    ctx.strokeStyle = celeb === 'arms_wide' ? '#FFFFFF' : '#FACC15';
    ctx.globalAlpha = 0.42 + pulse * 0.36;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(x, y, radius + 7 + pulse * 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCelebrationOverFX(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  drawY: number,
  radius: number,
  _kit: KitColors,
  celeb: GoalCelebrationType,
  elapsed: number,
  isScorer: boolean,
  quote?: string
): void {
  if (!isScorer) return;

  ctx.save();

  // Simple crisp special effects orbiting the scorer disc
  if (celeb === 'spin_dance' || celeb === 'corner_flag' || celeb === 'knee_slide') {
    const colors = celeb === 'corner_flag' ? ['#FACC15', '#3BE477', '#FFFFFF', '#38BDF8'] : ['#FACC15', '#FFFFFF'];
    const count = celeb === 'corner_flag' ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const ang = elapsed * 4.8 + (i * Math.PI * 2) / count;
      const dist = radius + 9 + Math.sin(elapsed * 7 + i) * 2.5;
      const sx = drawX + Math.cos(ang) * dist;
      const sy = drawY + Math.sin(ang) * dist;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (celeb === 'siuuu') {
    for (let i = 0; i < 4; i++) {
      const ang = elapsed * 5.5 + (i * Math.PI) / 2;
      const dist = radius + 10;
      const sx = drawX + Math.cos(ang) * dist;
      const sy = drawY + Math.sin(ang) * dist;
      ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#FDE047';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (celeb === 'shush') {
    for (let i = 0; i < 3; i++) {
      const ang = elapsed * 2.6 + (i * Math.PI * 2) / 3;
      const dist = radius + 10;
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.arc(drawX + Math.cos(ang) * dist, drawY + Math.sin(ang) * dist, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute pop-in chat bubble above the scorer!
  const text = quote || CELEBRATION_QUOTES[celeb][0];
  const pop = Math.min(1, elapsed / 0.18);
  const bubbleScale = pop < 1 ? 0.6 + Math.sin(pop * Math.PI * 0.6) * 0.45 : 1;

  ctx.save();
  const anchorY = drawY - radius - 8;
  ctx.translate(drawX, anchorY);
  ctx.scale(bubbleScale, bubbleScale);

  ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 18;
  const bh = 23;
  const bx = -bw / 2;
  const by = -bh - 6;

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.roundRect(bx + 1, by + 2, bw, bh, 10);
  ctx.fill();

  // White speech bubble body
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = celeb === 'shush' ? '#38BDF8' : '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();

  // Tiny speech tail pointing down to scorer
  ctx.beginPath();
  ctx.moveTo(-5, by + bh - 0.5);
  ctx.lineTo(0, by + bh + 6.5);
  ctx.lineTo(5, by + bh - 0.5);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = celeb === 'shush' ? '#38BDF8' : '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, by + bh);
  ctx.lineTo(0, by + bh + 6.5);
  ctx.lineTo(5, by + bh);
  ctx.stroke();

  // Clean readable message text
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, by + bh / 2 + 0.5);

  ctx.restore();
  ctx.restore();
}
