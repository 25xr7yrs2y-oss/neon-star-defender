import { ink, makeArenaBackdrop, paintArena, paintShip, fillPath, ring, strokePath } from './arena-art.js';
import { ARENA_HEIGHT, ARENA_WIDTH, CHAIN_FRAMES, DASH_COOLDOWN, WAVE_NAMES, WEAPON_DURATION } from './simulation.js';

export const WIDTH = 1120;
export const HEIGHT = 480;
export const FIELD = { x: 240, y: 64, w: ARENA_WIDTH, h: ARENA_HEIGHT };
export const START = { x: 275, y: 330, w: 180, h: 42 };
export const RESTART = { x: 473, y: 309, w: 174, h: 43 };

const UI = {
  navy: '#0a1120',
  rule: '#2b4055',
  panel: '#101d2e',
  light: '#aabdd0',
  subdued: '#849cae',
};
const MONO = 'monospace';
const SANS = 'Arial, sans-serif';

function text(ctx, value, x, y, { size = 14, color = ink.white, font = SANS, weight = 600, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function label(ctx, value, x, y, color = UI.light) {
  text(ctx, value, x, y, { size: 11, color, font: MONO, weight: 700 });
}

function scoreText(score) {
  return String(score).padStart(6, '0');
}

function waveName(wave) {
  return WAVE_NAMES[(wave - 1) % WAVE_NAMES.length];
}

function wideText(ctx, value, x, y, size, color, compression = 0.9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(compression, 1);
  text(ctx, value, 0, 0, { size, color, font: '"Arial Black", Arial, sans-serif', weight: 900 });
  ctx.restore();
}

function rule(ctx, x1, x2, y, color = UI.rule) {
  strokePath(ctx, [[x1, y + 0.5], [x2, y + 0.5]], color);
}

function northStar(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  fillPath(ctx, [[0, -15], [3, -4], [12, 0], [3, 4], [0, 15], [-3, 4], [-12, 0], [-3, -4]], color);
  ctx.restore();
}

function paintBrand(ctx) {
  ctx.fillStyle = ink.ice;
  ctx.fillRect(24, 22, 3, 25);
  northStar(ctx, 42, 29, 0.58, ink.ice);
  label(ctx, 'ORBITAL ARCADE', 55, 34, ink.ice);
  label(ctx, 'FLIGHT DECK', 55, 48, UI.subdued);
  wideText(ctx, 'NEON', 22, 106, 49, ink.white, 0.95);
  wideText(ctx, 'STAR', 22, 151, 49, ink.white, 0.95);
  ctx.fillStyle = ink.ice;
  ctx.fillRect(24, 163, 147, 25);
  text(ctx, 'D E F E N D E R', 34, 181, { size: 13, color: UI.navy, weight: 900 });
  northStar(ctx, 185, 176, 0.47, ink.ice);
  rule(ctx, 24, 211, 204);
}

function paintHeader(ctx, state, best) {
  label(ctx, 'SCORE', 240, 25, ink.ice);
  text(ctx, scoreText(state.score), 239, 52, { size: 30, font: MONO, weight: 800 });
  strokePath(ctx, [[393.5, 20], [393.5, 51]], UI.rule);
  label(ctx, 'BEST', 413, 25);
  text(ctx, scoreText(best), 413, 48, { size: 19, color: UI.light, font: MONO, weight: 700 });
  strokePath(ctx, [[551.5, 20], [551.5, 51]], UI.rule);
  label(ctx, 'WAVE', 572, 25, ink.ice);
  text(ctx, String(state.wave || 1).padStart(2, '0'), 571, 52, { size: 30, font: MONO, weight: 800 });
  label(ctx, waveName(state.wave), 620, 47, UI.light);
  strokePath(ctx, [[883.5, 20], [883.5, 51]], UI.rule);
  label(ctx, 'LIVES', 908, 25, ink.ice);
  text(ctx, String(state.lives).padStart(2, '0'), 908, 48, { size: 21, font: MONO, weight: 800 });
  for (let i = 0; i < 3; i++) {
    const x = 967 + i * 35;
    const alive = i < state.lives;
    const icon = [[x, 28], [x + 9, 45], [x, 42], [x - 9, 45]];
    fillPath(ctx, icon, alive ? '#58eee9' : '#182638');
    strokePath(ctx, icon, alive ? '#d4ffff' : '#426278', 1, true);
  }
}

function paintMeter(ctx, x, y, count, filled, color, total = 187) {
  const gap = 3;
  const width = (total - (count - 1) * gap) / count;
  for (let i = 0; i < count; i++) {
    const amount = Math.max(0, Math.min(1, filled * count - i));
    ctx.fillStyle = '#27364a';
    ctx.fillRect(x + i * (width + gap), y, width, 6);
    if (amount > 0) {
      ctx.fillStyle = color;
      ctx.fillRect(x + i * (width + gap), y, width * amount, 6);
    }
  }
}

function paintPhasePanel(ctx, state) {
  label(ctx, 'PHASE DRIVE', 24, 226, ink.gold);
  text(ctx, 'Cut through fire.', 24, 253, { size: 21, weight: 800 });
  text(ctx, 'Dash into hostile bolts', 24, 275, { size: 14, color: UI.light });
  text(ctx, 'to charge your Nova.', 24, 293, { size: 14, color: UI.light });
  label(ctx, 'NOVA CHARGE', 24, 326, ink.ice);
  const phase = Math.min(1, Math.max(0, state.phase));
  text(ctx, phase >= 1 ? 'E / FIRE' : Math.round(phase * 100) + '%', 211, 326, {
    size: 12, color: phase >= 1 ? ink.gold : ink.ice, font: MONO, weight: 700, align: 'right',
  });
  paintMeter(ctx, 24, 337, 12, phase, phase >= 1 ? ink.gold : ink.ice);
  label(ctx, 'DASH DRIVE', 24, 372, ink.gold);
  text(ctx, state.dashCooldown > 0 ? 'CHARGING' : 'READY', 211, 372, {
    size: 11, color: ink.gold, font: MONO, align: 'right',
  });
  paintMeter(ctx, 24, 383, 12, 1 - state.dashCooldown / DASH_COOLDOWN, ink.gold);
}

function paintCombatPanel(ctx, state) {
  const x = 907;
  const weapon = state.weapon || 'PULSE';
  const boosted = weapon !== 'PULSE';
  const weaponColor = weapon === 'LANCE' ? ink.violet : boosted ? ink.gold : ink.ice;
  label(ctx, 'ARMORY', x, 84, UI.light);
  text(ctx, weapon, x, 117, { size: 30, color: weaponColor, weight: 900 });
  text(ctx, { PULSE: 'Standard fire', SPREAD: 'Three-way fire', LANCE: 'Piercing fire' }[weapon], x, 137, {
    size: 14, color: UI.light,
  });
  paintMeter(ctx, x, 150, 10, boosted ? state.weaponTime / WEAPON_DURATION : 1, weaponColor, 188);
  rule(ctx, x, 1096, 177);
  label(ctx, 'COMBO', x, 198, UI.light);
  text(ctx, '×' + (state.multiplier ?? 1), x, 239, { size: 37, font: MONO, color: ink.gold, weight: 800 });
  const chain = state.chain ?? 0;
  text(ctx, chain + (chain === 1 ? ' link' : ' links'), x + 77, 233, { size: 14, color: UI.light });
  text(ctx, 'Chain cuts and takedowns.', x, 260, { size: 14, color: UI.light });
  paintMeter(ctx, x, 268, 10, state.chainTime / CHAIN_FRAMES, ink.gold, 188);
  rule(ctx, x, 1096, 281);

  const boss = state.enemies.find((enemy) => enemy.type === 'warden');
  if (boss) {
    label(ctx, 'WARDEN / HULL', x, 304, ink.pink);
    paintMeter(ctx, x, 315, 10, boss.hp / boss.maxHp, ink.pink, 188);
  } else {
    label(ctx, 'TAKEDOWNS', x, 304);
    text(ctx, String(state.kills ?? 0).padStart(2, '0'), x + 188, 305, {
      size: 14, font: MONO, color: ink.white, align: 'right',
    });
  }
  rule(ctx, x, 1096, 336);
  label(ctx, 'SIGNALS', x, 359);
  strokePath(ctx, [[x + 6, 371], [x + 12, 377], [x + 6, 383], [x, 377]], ink.gold, 1.5, true);
  text(ctx, 'Weapon pickup', x + 20, 382, { size: 13, color: UI.light });
  ring(ctx, x + 6, 401, 4.5, ink.coral, 2);
  text(ctx, 'Hostile fire', x + 20, 405, { size: 13, color: UI.light });
}

function keyHint(ctx, x, key, description, color = ink.ice) {
  const y = 444;
  const width = 14 + key.length * 7;
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x, y, width, 21);
  ctx.strokeStyle = UI.rule;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 20);
  text(ctx, key, x + width / 2, y + 14, { size: 10, color, font: MONO, weight: 800, align: 'center' });
  text(ctx, description, x + width + 6, y + 15, { size: 12, color: UI.light });
}

function paintFooter(ctx, muted) {
  rule(ctx, 24, 1096, 429);
  keyHint(ctx, 24, 'WASD / ↑↓←→', 'Move');
  keyHint(ctx, 182, 'MOUSE', 'Aim');
  keyHint(ctx, 292, 'LMB / SPACE', 'Fire');
  keyHint(ctx, 450, 'SHIFT / RMB', 'Dash', ink.gold);
  keyHint(ctx, 611, 'E', 'Nova', ink.gold);
  keyHint(ctx, 698, 'P', 'Pause');
  keyHint(ctx, 795, 'M', muted ? 'Sound off' : 'Sound on');
  label(ctx, 'N.S.D.  /  FLIGHT SYSTEM', 924, 459, UI.subdued);
}

function paintFrame(ctx) {
  const { x, y, w, h } = FIELD;
  ctx.strokeStyle = '#3d6884';
  ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) {
    strokePath(ctx, [[cx + 21 * sx, cy], [cx, cy], [cx, cy + 15 * sy]], '#78dfe7', 2);
  }
}

function paintButton(ctx, area, caption) {
  const { x, y, w, h } = area;
  fillPath(ctx, [[x, y], [x + w - 9, y], [x + w, y + 9], [x + w, y + h], [x, y + h]], ink.ice);
  text(ctx, caption, x + w / 2, y + 26, { size: 14, color: '#091825', weight: 900, align: 'center' });
}

function paintTitle(ctx) {
  const { x, y, w, h } = FIELD;
  const cover = ctx.createLinearGradient(x, y, x + w, y);
  cover.addColorStop(0, '#090f20');
  cover.addColorStop(0.59, '#10182deb');
  cover.addColorStop(1, '#14264bbb');
  ctx.fillStyle = cover;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  ctx.save();
  ctx.translate(728, 222);
  const flare = ctx.createRadialGradient(0, 0, 4, 0, 0, 115);
  flare.addColorStop(0, '#55efe55e');
  flare.addColorStop(1, '#38c8ee00');
  ctx.fillStyle = flare;
  ctx.fillRect(-115, -115, 230, 230);
  for (let i = 0; i < 25; i++) {
    const a = (i * 61 % 360) * Math.PI / 180;
    const r = 45 + i * 2.6;
    ctx.fillStyle = i % 3 ? '#4f80a5' : ink.gold;
    ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, i % 4 ? 2 : 3, i % 4 ? 2 : 3);
  }
  ring(ctx, 0, 0, 91, '#53bdca67');
  ring(ctx, 0, 0, 107, '#6ba5d05e');
  ring(ctx, 0, 0, 109, '#54dacf', 2, -1.16, -0.37);
  ring(ctx, 0, 0, 109, '#54dacf', 2, 2.02, 2.81);
  ring(ctx, 0, 0, 71, '#367cab');
  strokePath(ctx, [[-103, 53], [103, -53]], '#62ddd289', 1);
  strokePath(ctx, [[-48, 88], [48, -88]], '#62ddd289', 1);
  paintShip(ctx, 5, -1, -0.62, 2.65, 9, 3);
  northStar(ctx, 55, -52, 0.76, '#e2ffff');
  northStar(ctx, -55, 58, 0.44, '#e2ffff');
  ctx.restore();

  label(ctx, 'PILOT BRIEFING', 275, 111, ink.gold);
  wideText(ctx, 'SHOOT.', 272, 167, 54, ink.white);
  wideText(ctx, 'PHASE.', 272, 218, 54, ink.white);
  wideText(ctx, 'SURVIVE.', 272, 269, 54, ink.ice);
  text(ctx, 'Dash through incoming fire to charge your Nova.', 275, 298, {
    size: 15, color: UI.light,
  });
  paintButton(ctx, START, 'LAUNCH  [ENTER]');
}

function paintGameOver(ctx, state) {
  const { x, y, w, h } = FIELD;
  ctx.fillStyle = '#080d1bd9';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  const card = [[372, 108], [734, 108], [750, 124], [750, 356], [388, 356], [372, 340]];
  fillPath(ctx, card, '#111c30');
  strokePath(ctx, card, '#9c5571', 1.5, true);
  ctx.fillStyle = ink.pink;
  ctx.fillRect(372, 130, 3, 39);
  ctx.fillRect(747, 286, 3, 39);
  const center = x + w / 2;
  text(ctx, 'GAME OVER', center, 161, { size: 38, color: '#ff9fba', align: 'center', weight: 900 });
  rule(ctx, 407, 715, 175, '#4f3553');
  text(ctx, 'FINAL SCORE', center, 202, { size: 13, color: UI.light, font: MONO, align: 'center', weight: 800 });
  text(ctx, scoreText(state.score), center, 249, { size: 44, font: MONO, align: 'center', weight: 900 });
  text(ctx, 'WAVE ' + String(state.wave).padStart(2, '0') + '  /  ' + state.kills + ' TAKEDOWNS', center, 274, {
    size: 13, color: ink.ice, font: MONO, align: 'center',
  });
  text(ctx, state.lastHit || 'Hull depleted', center, 294, { size: 14, color: UI.light, align: 'center' });
  paintButton(ctx, RESTART, 'RESTART  [ENTER]');
}

function paintBanner(ctx, state) {
  const w = 252;
  const x = FIELD.x + (FIELD.w - w) / 2;
  const y = 76;
  ctx.fillStyle = '#122239eb';
  ctx.fillRect(x, y, w, 27);
  strokePath(ctx, [[x, y + 26], [x, y], [x + w, y], [x + w, y + 26]], '#487690');
  const message = 'WAVE ' + String(state.wave).padStart(2, '0') + '  /  ' + waveName(state.wave);
  text(ctx, message, x + w / 2, y + 18, {
    size: 13, font: MONO, color: state.wave % 4 === 0 ? '#ffb9ef' : ink.ice, align: 'center',
  });
}

function paintPause(ctx) {
  ctx.fillStyle = '#080d1bd9';
  ctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  text(ctx, 'PAUSED', 560, 235, { size: 41, align: 'center', weight: 900 });
  text(ctx, 'P or Enter to resume', 560, 265, { size: 16, color: ink.ice, align: 'center' });
}

function paintImpact(ctx, state) {
  const panel = [[425, 377], [687, 377], [696, 386], [696, 404], [425, 404]];
  fillPath(ctx, panel, '#301e32');
  strokePath(ctx, panel, '#bb638c', 1, true);
  text(ctx, 'SHIP LOST  /  ' + state.lastHit, 560, 395, {
    size: 12, font: MONO, color: '#ffbfd5', align: 'center',
  });
}

export function createCabinet(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = makeArenaBackdrop();
  return function draw(state, { aim, best = 0, muted = false, paused = false } = {}) {
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    const wash = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    wash.addColorStop(0, '#131d30');
    wash.addColorStop(0.45, '#090e1a');
    wash.addColorStop(1, '#101d2d');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    paintBrand(ctx);
    paintHeader(ctx, state, best);
    paintPhasePanel(ctx, state);
    paintCombatPanel(ctx, state);
    paintFooter(ctx, muted);
    ctx.save();
    ctx.translate(FIELD.x, FIELD.y);
    ctx.beginPath();
    ctx.rect(0, 0, FIELD.w, FIELD.h);
    ctx.clip();
    paintArena(ctx, backdrop, state, aim);
    ctx.restore();
    if (state.mode === 'title') paintTitle(ctx);
    else if (state.mode === 'over') paintGameOver(ctx, state);
    else if (paused) paintPause(ctx);
    else {
      if (state.banner > 0) paintBanner(ctx, state);
      if (state.lastHit && state.player.invulnerable > 48) paintImpact(ctx, state);
    }
    paintFrame(ctx);
  };
}
