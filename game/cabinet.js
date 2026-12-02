import { fillPath, makeArenaBackdrop, paintArena, strokePath } from './arena-art.js';
import { ARENA_HEIGHT, ARENA_WIDTH, CHAIN_FRAMES, LOADOUTS, OVERDRIVE_FRAMES, WAVE_NAMES } from './simulation.js';
import { digits, display, HEIGHT, label, line, meter, MONO, PALETTE as p, plate, star, WEAPON_COLOR, WIDTH, word } from './display.js';
import { paintCombatReport, paintLoadoutSelect } from './screens.js';
import { paintUpgradeDraft } from './draft.js';

export const FIELD = { x: 191, y: 57, w: 738, h: 384 };
const PHASE_COLORS = [p.violet, p.pink, p.orange];
const ROMAN_PHASE = ['I', 'II', 'III'];

function waveName(wave) {
  return WAVE_NAMES[(wave - 1) % WAVE_NAMES.length];
}

function paintScoreboard(ctx, state, best, boss) {
  star(ctx, 30, 21, 7, p.cyan);
  label(ctx, 'NEON STAR', 45, 26, p.cyan, 'left', 16);
  display(ctx, 'DEFENDER', 21, 48, { size: 23, lean: 0 });

  label(ctx, 'SCORE', 191, 18, p.cyan, 'left', 12);
  word(ctx, digits(state.score, 6), 189, 48, { size: 34, font: MONO, weight: 900 });
  strokePath(ctx, [[360.5, 10], [360.5, 47]], '#394962');

  label(ctx, 'BEST', 380, 18);
  word(ctx, digits(best, 6), 380, 44, { size: 23, font: MONO, color: p.dim });
  strokePath(ctx, [[512.5, 10], [512.5, 47]], '#394962');

  label(ctx, 'WAVE', 534, 18, p.cyan, 'left', 12);
  word(ctx, digits(state.wave), 532, 48, { size: 34, font: MONO, weight: 900 });
  label(ctx, boss ? 'BOSS WAVE' : waveName(state.wave), 590, 29, p.dim, 'left', 13);
  if (!boss && state.formation && state.formation !== waveName(state.wave)) {
    label(ctx, state.formation, 590, 47, p.violet);
  }

  label(ctx, 'LIVES', 948, 18, p.cyan, 'left', 12);
  word(ctx, digits(state.lives), 946, 48, { size: 31, font: MONO, weight: 900 });
  for (let i = 0; i < 3; i++) {
    const x = 1011 + i * 34;
    const live = i < state.lives;
    const ship = [[x, 23], [x + 10, 44], [x, 40], [x - 10, 44]];
    fillPath(ctx, ship, live ? '#27cfcb' : '#172437');
    strokePath(ctx, ship, live ? '#cefffc' : '#4c647e', 1.2, true);
  }
}

function paintPhaseDrive(ctx, state) {
  const x = 21;
  const width = 151;
  const right = x + width;
  const ready = state.phase >= 1;
  label(ctx, 'PHASE DRIVE', x, 77, p.cyan, 'left', 12);
  display(ctx, 'NOVA', x, 107, { size: 31, color: ready ? p.solar : p.white, lean: 0 });
  label(ctx, ready ? '[ E ]' : Math.round(state.phase * 100) + '%', right, 105, ready ? p.solar : p.cyan, 'right', 14);
  meter(ctx, x, 118, width, 8, 11, state.phase, ready ? p.solar : p.cyan);
  word(ctx, 'Dash through fire', x, 144, { color: p.dim, size: 13 });
  line(ctx, x, right, 154);

  const overdrive = state.overdrive > 0;
  const grazeColor = overdrive ? p.solar : p.violet;
  label(ctx, 'GRAZE OVERDRIVE', x, 175, grazeColor, 'left', 12);
  meter(ctx, x, 185, width, 8, 9, overdrive ? state.overdrive / OVERDRIVE_FRAMES : state.grazeCharge, grazeColor);
  label(ctx, overdrive ? 'ACTIVE' : 'NEAR MISSES', x, 211, grazeColor);
  label(ctx, digits(state.grazes ?? 0), right, 211, p.white, 'right', 13);
  line(ctx, x, right, 224);

  label(ctx, 'DASH', x, 244, p.solar, 'left', 12);
  label(ctx, state.dashCooldown > 0 ? 'CHARGING' : 'READY', right, 244, p.dim, 'right', 11);
  meter(ctx, x, 256, width, 6, 10, 1 - state.dashCooldown / state.dashMax, p.solar);

  label(ctx, 'SALVAGE', x, 287, p.dim, 'left', 12);
  pickupMark(ctx, x + 9, 305, p.solar, false);
  word(ctx, 'Weapon evolution', x + 24, 310, { size: 13 });
  pickupMark(ctx, x + 9, 328, p.cyan, true);
  word(ctx, 'Shield cell', x + 24, 333, { size: 13 });
  line(ctx, x, right, 349);

  const loadout = LOADOUTS.find(item => item.id === state.loadout);
  label(ctx, 'SECONDARY [Q]', x, 373, p.cyan);
  word(ctx, loadout.secondary.replace(/^Q \/ /, ''), x, 394, { size: 15 });
  const secondaryState = state.secondaryCooldown > 0 ? 'RECHARGING' :
    state.hull === 'AEGIS' && state.shield === 2 ? 'GUARD FULL' : 'READY';
  label(ctx, secondaryState, x, 416, secondaryState === 'READY' ? p.cyan : p.dim);
  meter(ctx, x + 82, 411, width - 82, 5, 7, 1 - state.secondaryCooldown / state.secondaryMax, p.cyan);
}

function pickupMark(ctx, x, y, color, shield) {
  const icon = shield
    ? [[x - 7, y - 7], [x + 7, y - 7], [x + 7, y + 2], [x, y + 8], [x - 7, y + 2]]
    : [[x, y - 7], [x + 7, y], [x, y + 7], [x - 7, y]];
  fillPath(ctx, icon, color + '22');
  strokePath(ctx, icon, color, 1.5, true);
  if (shield) {
    strokePath(ctx, [[x - 3, y], [x + 3, y]], color, 1.2);
    strokePath(ctx, [[x, y - 3], [x, y + 3]], color, 1.2);
  }
}

function paintArmory(ctx, state) {
  const x = 949;
  const width = 150;
  const color = WEAPON_COLOR[state.weapon] ?? p.cyan;
  const level = state.evolutionTier ?? 0;
  label(ctx, 'ARMORY', x, 77, p.dim, 'left', 12);
  display(ctx, state.weapon, x, 112, { size: 31, color, lean: 0 });
  label(ctx, 'EVOLUTION', x, 136, p.dim);
  label(ctx, digits(level) + ' / 03', x + width, 136, color, 'right');
  meter(ctx, x, 145, width, 7, 3, level / 3, color);

  label(ctx, 'SHIELD', x, 184, p.cyan, 'left', 12);
  label(ctx, (state.shield ?? 0) + ' / 2', x + width, 184, p.dim, 'right');
  for (let i = 0; i < 2; i++) pickupMark(ctx, x + 8 + 25 * i, 201, i < state.shield ? p.cyan : '#526883', true);
  line(ctx, x, x + width, 220);

  const mult = state.multiplier ?? 1;
  const heat = mult >= 5;
  const comboColor = heat ? p.solar : p.cyan;
  const combo = { x: x - 1, y: 235, w: width + 2, h: 121 };
  plate(ctx, combo, heat ? '#392820' : '#121e30', heat ? '#ac7442' : '#3b536f');
  label(ctx, 'COMBO', x + 10, 255, comboColor, 'left', 13);
  display(ctx, '×' + mult, x + 7, 307, { size: 57, color: comboColor, squeeze: .96 });
  label(ctx, String(state.chain ?? 0) + ' LINKS', x + width - 9, 313, p.white, 'right', 11);
  meter(ctx, x + 9, 326, width - 18, 8, 10, state.chainTime / CHAIN_FRAMES, comboColor, '#392f36');
  label(ctx, 'PEAK ×' + (state.maxMultiplier ?? mult), x + 9, 347, p.dim);
  label(ctx, 'NOVAS FIRED', x, 384, p.dim);
  word(ctx, digits(state.novas ?? 0), x + width, 387, { font: MONO, size: 18, color: p.cyan, align: 'right' });
}

function keyHint(ctx, x, key, description, color = p.cyan) {
  const y = 453;
  const width = 12 + key.length * 7;
  ctx.fillStyle = '#19253a';
  ctx.fillRect(x, y, width, 18);
  ctx.strokeStyle = '#344c68';
  ctx.strokeRect(x + .5, y + .5, width - 1, 17);
  label(ctx, key, x + width / 2, y + 13, color, 'center', 10);
  word(ctx, description, x + width + 7, y + 13, { size: 12, color: p.dim });
}

function paintControls(ctx, muted) {
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 447, WIDTH, 33);
  line(ctx, 20, 1100, 446, '#42617a');
  keyHint(ctx, 21, 'WASD / ↑↓←→', 'Move');
  keyHint(ctx, 186, 'MOUSE', 'Aim');
  keyHint(ctx, 291, 'LMB / SPACE', 'Fire');
  keyHint(ctx, 451, 'SHIFT / RMB', 'Phase dash', p.solar);
  keyHint(ctx, 641, 'E', 'Nova', p.solar);
  keyHint(ctx, 724, 'Q', 'Secondary');
  keyHint(ctx, 845, 'P', 'Pause');
  keyHint(ctx, 946, 'M', muted ? 'Sound off' : 'Sound on');
}

function paintArenaFrame(ctx, state) {
  const { x, y, w, h } = FIELD;
  ctx.strokeStyle = '#4d7192';
  ctx.strokeRect(x - .5, y - .5, w + 1, h + 1);
  const accent = state.multiplier >= 5 ? p.solar : p.cyan;
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) {
    strokePath(ctx, [[cx + 26 * sx, cy], [cx, cy], [cx, cy + 16 * sy]], accent, 2);
  }
}

function paintBossHud(ctx, boss) {
  const phase = Math.max(1, Math.min(3, boss.phase ?? 1));
  const color = PHASE_COLORS[phase - 1];
  const x = 674;
  const y = 4;
  const w = 255;
  plate(ctx, { x, y, w, h: 50 }, '#201627', color + 'b3', 7);
  star(ctx, x + 12, y + 12, 5, color);
  display(ctx, boss.name ?? 'WARDEN IX', x + 22, y + 18, { size: 18, color: p.white, lean: 0 });
  label(ctx, 'PHASE ' + ROMAN_PHASE[phase - 1] + ' / III', x + w - 9, y + 16, color, 'right', 11);
  meter(ctx, x + 9, y + 23, w - 18, 8, 15, Math.max(0, boss.hp / boss.maxHp), color, '#442e42');
  const attack = boss.phaseLock > 0 ? 'PHASE SHIFT / GUARD ARMOR' :
    boss.attackTime > 0 ? boss.activeAttack : boss.attack;
  label(ctx, attack ?? 'APPROACHING', x + 9, y + 43, color, 'left', 10);
  label(ctx, Math.ceil(100 * boss.hp / boss.maxHp) + '% HULL', x + w - 9, y + 43, p.white, 'right', 10);
}

function paintWaveRibbon(ctx, state) {
  const caption = 'WAVE ' + digits(state.wave) + '  /  ' + waveName(state.wave);
  plate(ctx, { x: 426, y: 68, w: 268, h: 31 }, '#0e1b2cde', '#496580');
  label(ctx, caption, 560, 88, p.cyan, 'center', 13);
}

function paintActionCallout(ctx, state) {
  const action = state.action;
  const hurt = state.lastHit && state.player.invulnerable > 59;
  if (!hurt && (!action?.frames || !action.kind)) return;
  const options = {
    nova: [action?.count > 0 ? 'NOVA CLEAR  /  ' + action.count : 'NOVA BURST', p.cyan],
    cut: ['PHASE CUT  ×' + (action?.count ?? 0), p.solar],
    upgrade: ['WEAPON EVOLVED  /  ' + state.weapon, p.violet],
    shield: ['SHIELD  /  ' + (action?.count ?? 0) + ' CELL' + (action?.count === 1 ? '' : 'S'), p.cyan],
    graze: ['GRAZE  /  +' + (action?.count ?? 1), p.violet],
    overdrive: ['GRAZE OVERDRIVE', p.solar],
    secondary: ['SECONDARY FIRED', p.violet],
  };
  const [caption, color] = hurt ? ['SHIP LOST  /  ' + state.lastHit, '#ff9db0'] : options[action.kind] ?? ['', p.cyan];
  if (!caption) return;
  const width = action?.kind === 'nova' && !hurt ? 302 : 282;
  const x = (WIDTH - width) / 2;
  plate(ctx, { x, y: 393, w: width, h: 33 }, '#0b1327e8', color + 'bd');
  display(ctx, caption, 560, 416, { size: action?.kind === 'nova' && !hurt ? 22 : 17, color, lean: 0, align: 'center' });
}

function paintPause(ctx) {
  ctx.fillStyle = '#080c1cdb';
  ctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  display(ctx, 'PAUSED', 560, 244, { size: 51, color: p.white, align: 'center' });
  label(ctx, 'P OR ENTER TO RESUME', 560, 280, p.cyan, 'center', 15);
}

export function createCabinet(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = makeArenaBackdrop();
  return function draw(state, { aim, best = 0, muted = false, paused = false, selected = 0, draftSelected = 0 } = {}) {
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    if (state.mode === 'title') {
      paintLoadoutSelect(ctx, selected);
    } else if (state.mode === 'over') {
      paintCombatReport(ctx, state, best);
    } else {
      const wash = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      wash.addColorStop(0, '#151632');
      wash.addColorStop(.45, '#0b1020');
      wash.addColorStop(1, '#171926');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const boss = state.enemies.find((enemy) => enemy.type === 'warden');
      paintScoreboard(ctx, state, best, boss);
      paintPhaseDrive(ctx, state);
      paintArmory(ctx, state);
      ctx.save();
      ctx.beginPath();
      ctx.rect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
      ctx.clip();
      ctx.translate(FIELD.x, FIELD.y);
      ctx.scale(FIELD.w / ARENA_WIDTH, FIELD.h / ARENA_HEIGHT);
      paintArena(ctx, backdrop, state, aim);
      ctx.restore();
      if (boss) paintBossHud(ctx, boss);
      if (state.mode === 'draft') paintUpgradeDraft(ctx, state, draftSelected);
      else if (paused) paintPause(ctx);
      else {
        if (!boss && state.banner > 0) paintWaveRibbon(ctx, state);
        paintActionCallout(ctx, state);
      }
      paintArenaFrame(ctx, state);
    }
    paintControls(ctx, muted);
  };
}
