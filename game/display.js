import { fillPath, strokePath } from './arena-art.js';

export const WIDTH = 1120;
export const HEIGHT = 480;
export const MONO = 'monospace';
export const PALETTE = {
  white: '#f1fbff',
  dim: '#adc1d6',
  muted: '#7c94ae',
  cyan: '#72f7f1',
  solar: '#ffd065',
  orange: '#ff9466',
  violet: '#b5a3ff',
  pink: '#ff75bc',
  line: '#304259',
  dark: '#0a1020',
};

export const WEAPON_COLOR = {
  PULSE: PALETTE.cyan,
  SPREAD: PALETTE.solar,
  LANCE: PALETTE.violet,
};

export function word(ctx, value, x, y, { size = 14, color = PALETTE.white, font = 'Arial, sans-serif', weight = 700, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(value), x, y);
}

export function label(ctx, value, x, y, color = PALETTE.dim, align = 'left', size = 11) {
  word(ctx, value, x, y, { font: MONO, size, color, align });
}

export function display(ctx, value, x, y, { size, color = PALETTE.white, squeeze = 0.92, lean = -0.08, align = 'left' }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(squeeze, 0, lean, 1, 0, 0);
  word(ctx, value, 0, 0, { size, color, align, weight: 900, font: '"Arial Black", Arial, sans-serif' });
  ctx.restore();
}

export function digits(value, count = 2) {
  return String(value).padStart(count, '0');
}

export function line(ctx, x1, x2, y, color = PALETTE.line) {
  strokePath(ctx, [[x1, y + 0.5], [x2, y + 0.5]], color);
}

export function plate(ctx, box, fill, stroke, bevel = 9) {
  const { x, y, w, h } = box;
  const points = [[x, y], [x + w - bevel, y], [x + w, y + bevel],
    [x + w, y + h], [x + bevel, y + h], [x, y + h - bevel]];
  fillPath(ctx, points, fill);
  if (stroke) strokePath(ctx, points, stroke, 1, true);
}

export function button(ctx, box, caption, color, outlined = false) {
  plate(ctx, box, outlined ? '#111526' : color, outlined ? color : null);
  word(ctx, caption, box.x + box.w / 2, box.y + box.h / 2 + 5, {
    size: 14,
    color: outlined ? color : '#091322',
    align: 'center',
    weight: 900,
  });
}

export function meter(ctx, x, y, width, height, segments, progress, color, empty = '#25364c') {
  const gap = 3;
  const unit = (width + gap) / segments;
  for (let i = 0; i < segments; i++) {
    const fill = Math.min(1, Math.max(0, progress * segments - i));
    const left = Math.round(x + i * unit);
    const right = Math.round(x + (i + 1) * unit - gap);
    ctx.fillStyle = empty;
    ctx.fillRect(left, y, right - left, height);
    if (fill > 0) {
      ctx.fillStyle = color;
      ctx.fillRect(left, y, (right - left) * fill, height);
    }
  }
}

export function star(ctx, x, y, radius, color) {
  fillPath(ctx, [[x, y - radius], [x + radius * .23, y - radius * .23], [x + radius, y],
    [x + radius * .23, y + radius * .23], [x, y + radius], [x - radius * .23, y + radius * .23],
    [x - radius, y], [x - radius * .23, y - radius * .23]], color);
}
