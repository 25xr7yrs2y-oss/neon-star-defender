import { fillPath, paintShip, ring, strokePath } from './arena-art.js';
import { LOADOUTS, MISSION_WAVES } from './simulation.js';
import { button, digits, display, label, line, MONO, PALETTE as p, plate, star, WEAPON_COLOR, word } from './display.js';

export const START = { x: 633, y: 369, w: 221, h: 42 };
export const RESTART = { x: 51, y: 352, w: 218, h: 47 };
export const HANGAR = { x: 282, y: 352, w: 176, h: 47 };
export const LOADOUT_CARDS = LOADOUTS.map((_, index) => ({ x: 633, y: 90 + 88 * index, w: 447, h: 74 }));

function paintHangarOrbit(ctx, loadout) {
  const cx = 315;
  const cy = 287;
  const glow = ctx.createRadialGradient(cx, cy, 15, cx, cy, 292);
  glow.addColorStop(0, '#354593');
  glow.addColorStop(.44, '#23194f');
  glow.addColorStop(1, '#0c102000');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 624, 438);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 52, 601, 386);
  ctx.clip();
  fillPath(ctx, [[0, 416], [525, 63], [602, 63], [602, 95], [112, 437]], '#7049cb1c');
  strokePath(ctx, [[-32, 419], [480, 76], [595, 76]], '#9b79ff49');
  strokePath(ctx, [[49, 438], [557, 90], [603, 90]], '#a392ff35');
  for (let i = 0; i < 57; i++) {
    const x = (i * 137 + 13) % 600;
    const y = 52 + (i * 83 + 37) % 386;
    ctx.fillStyle = i % 7 === 0 ? '#b198ff' : '#7264a366';
    ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }
  ctx.setLineDash([2, 7]);
  ring(ctx, cx, cy, 146, '#9d8bff8a');
  ring(ctx, cx, cy, 169, '#8761de50');
  ctx.setLineDash([]);
  ring(ctx, cx, cy, 125, '#7879c567');
  ring(ctx, cx, cy, 151, '#a08ee276');
  ring(ctx, cx, cy, 151, '#bdabff', 2, 5.03, 5.68);
  ring(ctx, cx, cy, 151, '#bdabff', 2, 2.05, 2.59);

  const color = WEAPON_COLOR[loadout.weapon];
  const exhaust = ctx.createLinearGradient(90, 407, cx + 50, cy - 32);
  exhaust.addColorStop(0, '#8454d100');
  exhaust.addColorStop(.57, '#696cff7c');
  exhaust.addColorStop(1, color);
  fillPath(ctx, [[100, 418], [277, 292], [314, 338]], exhaust);
  strokePath(ctx, [[146, 411], [284, 306]], '#ad90fa7f', 3);
  strokePath(ctx, [[191, 407], [303, 321]], '#91d5ff89', 1);

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 13;
  paintShip(ctx, cx + 12, cy + 7, -.68, 3.1, 12, 18, loadout.hull);
  ctx.restore();
  star(ctx, 417, 215, 11, p.white);
  star(ctx, 208, 338, 8, p.violet);
  star(ctx, 471, 275, 5, color);
  star(ctx, 369, 360, 4, p.white);
  ctx.restore();
}

function paintLoadoutCard(ctx, item, index, selected, box) {
  const color = WEAPON_COLOR[item.weapon];
  plate(ctx, box, selected ? '#20223f' : '#12192b', selected ? color : '#39445e', 12);
  if (selected) {
    ctx.fillStyle = color;
    ctx.fillRect(box.x, box.y + 4, 4, box.h - 17);
  }
  const chip = { x: box.x + 17, y: box.y + 18, w: 35, h: 35 };
  plate(ctx, chip, selected ? color : '#243148', null, 5);
  label(ctx, index + 1, chip.x + chip.w / 2, chip.y + 23, selected ? '#10162b' : p.dim, 'center', 17);

  display(ctx, item.hull + ' / ' + item.name, box.x + 68, box.y + 29, { size: 24, color: selected ? p.white : color, lean: 0 });
  label(ctx, item.passive, box.x + 68, box.y + 48, p.dim, 'left', 11);
  label(ctx, item.secondary, box.x + 68, box.y + 64, color, 'left', 11);
  if (selected) {
    star(ctx, box.x + box.w - 34, box.y + 24, 8, color);
    label(ctx, 'EQUIPPED', box.x + box.w - 20, box.y + 56, color, 'right');
  }
}

export function paintLoadoutSelect(ctx, selected) {
  const background = ctx.createLinearGradient(0, 0, 1120, 480);
  background.addColorStop(0, '#17102c');
  background.addColorStop(.53, '#111629');
  background.addColorStop(1, '#0a1120');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1120, 480);
  paintHangarOrbit(ctx, LOADOUTS[selected]);
  star(ctx, 40, 40, 9, p.cyan);
  label(ctx, 'ORBITAL ARCADE', 57, 44, p.cyan, 'left', 13);
  display(ctx, 'NEON STAR', 34, 122, { size: 78, squeeze: .91 });
  display(ctx, 'DEFENDER', 34, 194, { size: 78, color: p.cyan, squeeze: .91 });
  label(ctx, 'MISSION / REACH WAVE ' + digits(MISSION_WAVES) + ' AND BREAK WARDEN IX', 37, 400, '#eee6ff', 'left', 13);
  label(ctx, 'DASH THROUGH FIRE TO CHARGE YOUR NOVA.', 37, 423, p.cyan, 'left', 13);

  strokePath(ctx, [[600, 32], [600, 412], [610, 422]], '#67588992');
  display(ctx, 'SELECT LOADOUT', 632, 63, { size: 34, lean: 0 });
  LOADOUTS.forEach((item, index) => paintLoadoutCard(ctx, item, index, index === selected, LOADOUT_CARDS[index]));
  button(ctx, START, 'LAUNCH  [ENTER]', p.cyan);
  label(ctx, '1–3 / ↑↓ TO SELECT', 878, 395, p.dim, 'left', 12);
}

function paintReportMetric(ctx, x, y, width, title, value, color) {
  plate(ctx, { x, y, w: width, h: 75 }, '#1c1a2a', '#744353', 8);
  label(ctx, title, x + 14, y + 23, p.dim, 'left', 12);
  display(ctx, value, x + 14, y + 59, { size: 35, color, squeeze: .93 });
}

export function paintCombatReport(ctx, state, best) {
  const clear = state.outcome === 'clear';
  const wash = ctx.createLinearGradient(0, 0, 1120, 480);
  wash.addColorStop(0, '#291421');
  wash.addColorStop(.55, '#1a172a');
  wash.addColorStop(1, '#26192b');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1120, 480);
  const flare = ctx.createRadialGradient(996, 327, 18, 996, 327, 335);
  flare.addColorStop(0, '#6f282d');
  flare.addColorStop(.54, '#432036');
  flare.addColorStop(1, '#24152b00');
  ctx.fillStyle = flare;
  ctx.fillRect(530, 0, 590, 442);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1120, 442);
  ctx.clip();
  for (let i = 0; i < 10; i++) ring(ctx, 1014, 323, 150 + 16 * i, '#d06f6e22', 1, 2.96, 5.6);
  ctx.restore();

  star(ctx, 37, 35, 8, p.orange);
  label(ctx, 'NEON STAR DEFENDER', 53, 39, p.orange, 'left', 13);
  label(ctx, 'BEST', 460, 39, p.dim, 'right', 12);
  word(ctx, digits(best, 6), 476, 40, { color: p.white, size: 16, font: MONO });
  label(ctx, 'LIVES ' + digits(state.lives), 1085, 39, p.orange, 'right', 13);
  line(ctx, 25, 1095, 57, '#764352');

  const points = [[29, 84], [492, 84], [513, 105], [513, 420], [50, 420], [29, 399]];
  fillPath(ctx, points, '#100f1b');
  strokePath(ctx, points, '#975163', 1.5, true);
  ctx.fillStyle = p.orange;
  ctx.fillRect(29, 109, 4, 54);
  if (clear) label(ctx, 'GAME OVER', 53, 116, '#ffc5b2', 'left', 13);
  display(ctx, clear ? 'MISSION CLEAR' : 'GAME OVER', 52, 159, {
    size: clear ? 54 : 58, color: clear ? '#ffe59a' : '#ff9faf', squeeze: .91,
  });
  label(ctx, 'FINAL SCORE', 53, 202, '#ffceb3', 'left', 17);
  word(ctx, digits(state.score, 6), 49, 278, { size: 76, font: MONO, weight: 900 });
  label(ctx, clear ? 'OBJECTIVE' : 'FINAL HIT', 53, 323, p.orange, 'left', 12);
  word(ctx, clear ? 'WARDEN IX DEFEATED' : state.lastHit || 'HULL DEPLETED', 152, 323, { size: 17, color: p.white });
  button(ctx, RESTART, 'RESTART  [ENTER]', p.orange);
  button(ctx, HANGAR, 'LOADOUTS  [L]', '#ffbc9d', true);

  label(ctx, 'SORTIE DEBRIEF', 545, 106, '#ffbc9d', 'left', 16);
  const stats = [
    ['WAVE REACHED', digits(state.wave), p.white],
    ['PEAK COMBO', '×' + (state.maxMultiplier ?? 1), p.solar],
    ['TAKEDOWNS', digits(state.kills ?? 0), p.white],
    ['PHASE CUTS', digits(state.cuts ?? 0), p.cyan],
    ['GRAZES', digits(state.grazes), p.violet],
    ['NOVA CLEARS', digits(state.novaClears ?? 0), p.cyan],
    ['DRAFT UPGRADES', digits(state.draftPicks), p.solar],
    ['WEAPON EVOLVES', digits(state.evolutions ?? 0), p.violet],
    ['HITS ABSORBED', digits(state.shieldHits), p.cyan],
  ];
  stats.forEach(([title, value, color], index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    paintReportMetric(ctx, 544 + column * 183, 129 + row * 84, 171, title, value, color);
  });
  const loadout = LOADOUTS.find((item) => item.id === state.loadout);
  label(ctx, (loadout?.hull ?? 'AEGIS') + ' / ' + (loadout?.name ?? 'PULSE'), 545, 404, p.dim, 'left', 13);
  label(ctx, digits(state.overdrives) + ' OVERDRIVES', 1069, 404, '#f9bcaf', 'right', 13);
}
