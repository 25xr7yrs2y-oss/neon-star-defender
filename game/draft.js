import { fillPath, strokePath } from './arena-art.js';
import { digits, display, label, PALETTE as p, plate, word } from './display.js';

export const DRAFT_CARDS = [0, 1, 2].map((index) => ({ x: 217 + 232 * index, y: 270, w: 222, h: 148 }));
const CARD_COLORS = [p.cyan, p.violet, p.solar];

function paintDescription(ctx, description, x, y, limit) {
  ctx.font = '700 15px Arial, sans-serif';
  let row = '';
  for (const wordPart of description.split(' ')) {
    const next = row ? row + ' ' + wordPart : wordPart;
    if (row && ctx.measureText(next).width > limit) {
      word(ctx, row, x, y, { size: 15, color: p.dim });
      y += 19;
      row = wordPart;
    } else {
      row = next;
    }
  }
  if (row) word(ctx, row, x, y, { size: 15, color: p.dim });
}

function paintUpgradeCard(ctx, card, index, isSelected) {
  const box = DRAFT_CARDS[index];
  const { x, y, w, h } = box;
  const color = CARD_COLORS[index];
  plate(ctx, box, isSelected ? '#242440' : '#111a2d', isSelected ? color : '#526880', 13);
  const notch = [[x + 9, y + 2], [x + 49, y + 2], [x + 42, y + 8], [x + 9, y + 8]];
  fillPath(ctx, notch, isSelected ? color : '#3f4a69');
  label(ctx, '0' + (index + 1), x + 15, y + 28, color, 'left', 13);
  if (isSelected) label(ctx, 'SELECTED', x + w - 15, y + 28, color, 'right', 10);
  display(ctx, card.name.toUpperCase(), x + 14, y + 60, {
    size: card.name.length > 15 ? 18 : 23, color: p.white, lean: 0, squeeze: .9,
  });
  paintDescription(ctx, card.description, x + 15, y + 86, w - 27);
  strokePath(ctx, [[x + 15, y + h - 11], [x + w - 16, y + h - 11]], color + '55', 1);
}

export function paintUpgradeDraft(ctx, state, selected) {
  const { upcomingWave, options } = state.draft;
  const shade = ctx.createLinearGradient(0, 160, 0, 441);
  shade.addColorStop(0, '#0b132100');
  shade.addColorStop(.35, '#0b1321d9');
  shade.addColorStop(1, '#0b1321f7');
  ctx.fillStyle = shade;
  ctx.fillRect(191, 160, 738, 281);

  const hot = state.overdrive > 0;
  const summaryColor = hot ? p.solar : p.cyan;
  const summary = (hot ? 'GRAZE OVERDRIVE ACTIVE' : state.grazes + ' GRAZES') +
    '  /  ' + 'COMBO ×' + state.multiplier;
  plate(ctx, { x: 365, y: 148, w: 390, h: 26 }, '#13233aea', summaryColor + 'ad', 7);
  label(ctx, summary, 560, 166, summaryColor, 'center', 12);
  const clearBonus = state.effects.findLast(effect => effect.type === 'score' && effect.label?.startsWith('CLEAR +'));
  const cleared = 'WAVE ' + digits(state.wave) + ' CLEARED' + (clearBonus ? '  /  ' + clearBonus.label.slice(6) : '');
  label(ctx, cleared, 560, 198, p.cyan, 'center', 12);
  display(ctx, 'UPGRADE DRAFT', 560, 235, {
    size: 40, color: p.white, align: 'center', squeeze: .95,
  });
  label(ctx, 'CHOOSE ONE  /  1–3 OR ← → + ENTER  /  NEXT WAVE ' + digits(upcomingWave), 560, 257, p.dim, 'center', 11);

  options.forEach((card, index) => paintUpgradeCard(ctx, card, index, index === selected));
}
