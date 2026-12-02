export const ARENA_WIDTH = 640;
export const ARENA_HEIGHT = 352;
export const STEP = 1 / 60;
export const DASH_COOLDOWN = 75;
export const WEAPON_DURATION = 660;
export const CHAIN_FRAMES = 240;
export const ENTRANCE_FRAMES = 33;
export const MAX_MULTIPLIER = 8;
export const MAX_SHIELD = 2;
export const MISSION_WAVES = 8;
export const OVERDRIVE_FRAMES = 390;
export const WAVE_NAMES = ['BREACH SIGNAL', 'CROSSFIRE', 'RIFT STORM', 'WARDEN ARRAY'];
export const LOADOUTS = [
  { id: 'pulse', name: 'PULSE', tagline: 'RAPID, STRAIGHT FIRE', weapon: 'PULSE', hull: 'AEGIS', passive: 'START WITH 1 GUARD', secondary: 'Q / RECHARGE GUARD', secondaryCooldown: 850 },
  { id: 'spread', name: 'SPREAD', tagline: 'TRIPLE ARC COVERAGE', weapon: 'SPREAD', hull: 'COMET', passive: 'FASTER PHASE RECHARGE', secondary: 'Q / SHOCK FAN', secondaryCooldown: 475 },
  { id: 'lance', name: 'LANCE', tagline: 'PIERCES ENEMY LINES', weapon: 'LANCE', hull: 'VECTOR', passive: 'FASTER CRUISE SPEED', secondary: 'Q / RIFT SPEAR', secondaryCooldown: 440 },
];

const UPGRADES = {
  capacitor: { name: 'Star Capacitor', description: 'Expand Nova and charge faster from phase cuts.' },
  booster: { name: 'Phase Relay', description: 'Shorten dash cooldown and widen the phase cut.' },
  warhead: { name: 'Flux Warhead', description: 'Add permanent damage to every primary shot.' },
  guard: { name: 'Guard Matrix', description: 'Gain one guard and more Nova charge on a block.' },
  servo: { name: 'Vector Servo', description: 'Increase cruise speed and tighten weapon recovery.' },
};

const UPGRADE_DRAFTS = [
  ['capacitor', 'guard', 'booster'], ['warhead', 'servo', 'guard'],
  ['booster', 'warhead', 'capacitor'], ['servo', 'guard', 'capacitor'],
  ['warhead', 'guard', 'booster'], ['capacitor', 'servo', 'warhead'],
  ['guard', 'booster', 'capacitor'],
];

const SEED = 0xa012e653;
const TAU = Math.PI * 2;
const EDGE = 15;
const PLAYER_RADIUS = 8;
const DASH_FRAMES = 11;

const ENEMY = {
  drone: { hp: 2, radius: 11, value: 125, color: '#ff627d', name: 'SEEKER DRONE' },
  prism: { hp: 4, radius: 15, value: 240, color: '#f378ff', name: 'PRISM' },
  arc: { hp: 3, radius: 13, value: 190, color: '#ffbd70', name: 'ARC RUNNER' },
  lancer: { hp: 4, radius: 15, value: 295, color: '#b093ff', name: 'RIFT LANCER' },
  splitter: { hp: 5, radius: 17, value: 365, color: '#f6cb6a', name: 'MINE CARRIER' },
  warden: { hp: 117, radius: 29, value: 2100, color: '#f697ff', name: 'WARDEN IX' },
};

const WAVE_FORMATIONS = [
  [
    ['BLADE PAIR', 79, [['drone', 0], ['drone', 3]]],
    ['PRISM ESCORT', 110, [['drone', 8], ['prism', 9], ['drone', 0]]],
    ['BACKSWEEP', 95, [['prism', 4], ['drone', 5]]],
  ],
  [
    ['CROSSCUT', 94, [['arc', 1], ['arc', 6], ['lancer', 9]]],
    ['LANCE WING', 100, [['lancer', 7], ['drone', 5], ['prism', 3]]],
    ['THREE-POINT PINCER', 94, [['arc', 0], ['arc', 8], ['drone', 4]]],
  ],
  [
    ['MINE SCREEN', 103, [['splitter', 9], ['arc', 0], ['prism', 8]]],
    ['BREAKWATER', 100, [['lancer', 2], ['splitter', 4], ['lancer', 6]]],
    ['RIFT BRACKET', 98, [['prism', 8], ['arc', 5], ['splitter', 1], ['drone', 0]]],
  ],
  [
    ['WARDEN IX', 134, [['warden', 1]]],
    ['OUTER GUARD', 154, [['arc', 4], ['arc', 9]]],
    ['INTERCEPT WING', 154, [['lancer', 0], ['lancer', 3]]],
    ['MINE SCREEN', 110, [['splitter', 5], ['drone', 8]]],
  ],
];

const PERIMETER = [
  [68, 54], [202, 38], [428, 38], [575, 55], [601, 174],
  [568, 294], [438, 312], [204, 312], [69, 288], [39, 170],
];

const BOSS_ATTACKS = [
  ['SPOKE RING', 'TRIDENT FAN'],
  ['CROSS LATTICE', 'SPLIT FAN'],
  ['CROWN SPIRAL', 'CLOSING FANS'],
];

const BOLT_RADII = { needle: 3.4, orb: 5, rail: 4, mine: 8, shard: 3.1 };

const WEAPONS = {
  PULSE: { speed: 575, radius: 2.7, damage: 1, pierce: 1, cooldown: 6, angles: [0] },
  SPREAD: { speed: 540, radius: 2.4, damage: 1, pierce: 1, cooldown: 11, angles: [0, -0.19, 0.19] },
  LANCE: { speed: 790, radius: 3.8, damage: 3, pierce: 3, cooldown: 15, angles: [0] },
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function random(state, key = 'random') {
  let bits = state[key];
  bits ^= bits << 13;
  bits ^= bits >>> 17;
  bits ^= bits << 5;
  state[key] = bits >>> 0;
  return state[key] / 0x100000000;
}

export function createGame(seed = SEED) {
  seed = (seed >>> 0) || SEED;
  return {
    seed, random: seed, fxRandom: (seed ^ 0x7219fe30) >>> 0 || SEED,
    mode: 'title', outcome: '', frame: 0, score: 0, lives: 3, wave: 1, kills: 0,
    multiplier: 1, maxMultiplier: 1, chain: 0, bestChain: 0, chainTime: 0, cuts: 0,
    phase: 0.3, loadout: LOADOUTS[0].id, starterWeapon: LOADOUTS[0].weapon, hull: LOADOUTS[0].hull,
    weapon: LOADOUTS[0].weapon, weaponTime: 0, dashCooldown: 0,
    evolutions: 0, evolutionTier: 0, shield: 0, shieldHits: 0, novas: 0, novaClears: 0,
    grazes: 0, grazeCharge: 0, overdrive: 0, overdrives: 0,
    secondaryCooldown: 0, secondaryMax: LOADOUTS[0].secondaryCooldown, secondaryUses: 0,
    dashMax: DASH_COOLDOWN, draft: null, draftPicks: 0,
    upgrades: { capacitor: 0, booster: 0, warhead: 0, guard: 0, servo: 0 },
    action: { kind: '', count: 0, frames: 0 }, lastDashCuts: 0,
    banner: 0, lastHit: '', waveTime: 0, interval: 0, spawned: 0, nextSpawn: 0,
    cohort: 0, formation: '', formationTime: 0,
    player: {
      x: ARENA_WIDTH / 2, y: ARENA_HEIGHT * 0.56, angle: -Math.PI / 2,
      invulnerable: 0, dash: 0, dashX: 0, dashY: 0, dashHits: new Set(), fireCooldown: 0,
    },
    enemies: [], shots: [], bolts: [], pickups: [], effects: [], events: [],
  };
}

export function startRun(state, loadoutId = state.loadout) {
  const loadout = LOADOUTS.find(item => item.id === loadoutId) ?? LOADOUTS[0];
  Object.assign(state, createGame(state.seed));
  state.loadout = loadout.id;
  state.starterWeapon = loadout.weapon;
  state.weapon = loadout.weapon;
  state.hull = loadout.hull;
  state.secondaryMax = loadout.secondaryCooldown;
  state.shield = loadout.id === 'pulse' ? 1 : 0;
  state.dashMax = loadout.id === 'spread' ? DASH_COOLDOWN - 12 : DASH_COOLDOWN;
  state.mode = 'playing';
  state.player.invulnerable = 54;
  state.banner = 92;
  state.nextSpawn = 10;
}

function effect(state, type, x, y, life, details = {}) {
  state.effects.push({ x, y, type, age: 0, life, ...details });
}

function sparks(state, x, y, count, color, power) {
  for (let i = 0; i < count; i++) {
    const angle = random(state, 'fxRandom') * TAU;
    const speed = power * (0.28 + random(state, 'fxRandom') * 0.72);
    effect(state, 'spark', x, y, 13 + random(state, 'fxRandom') * 24, {
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      radius: 0.8 + random(state, 'fxRandom') * 2.5, color,
    });
  }
}

function addChain(state, amount, points, x, y, color) {
  state.chain += amount;
  state.chainTime = CHAIN_FRAMES;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.multiplier = Math.min(MAX_MULTIPLIER, 1 + Math.floor(state.chain / 4));
  state.maxMultiplier = Math.max(state.maxMultiplier, state.multiplier);
  const earned = points * state.multiplier;
  state.score += earned;
  effect(state, 'score', x, y, 49, { value: earned, label: `+${earned}`, color, vy: -28 });
}

function setAction(state, kind, count, frames) {
  if (state.action.kind === 'nova' && state.action.frames > 28 && (kind === 'cut' || kind === 'graze')) return;
  if (state.action.kind === 'overdrive' && state.action.frames > 28 && kind === 'graze') return;
  state.action = { kind, count, frames };
}

function updateEffects(state) {
  for (const fx of state.effects) {
    fx.age++;
    if (fx.vx !== undefined) fx.x += fx.vx * STEP;
    if (fx.vy !== undefined) fx.y += fx.vy * STEP;
    if (fx.type === 'nova') fx.radius = 23 + fx.age * fx.speed;
  }
  state.effects = state.effects.filter(fx => fx.age < fx.life);
}

function spawnShot(state, offset, variant = state.weapon, secondary = false) {
  const player = state.player;
  const angle = player.angle + offset;
  const weapon = WEAPONS[variant];
  const tier = state.evolutionTier;
  const overdrive = state.weaponTime > 0;
  const speed = weapon.speed + tier * 14 + (secondary ? 105 : 0);
  state.shots.push({
    x: player.x + Math.cos(angle) * 13, y: player.y + Math.sin(angle) * 13,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: weapon.radius + tier * 0.35 + (secondary ? 2 : 0), type: variant,
    damage: weapon.damage + (overdrive ? 0.35 : 0) + tier * 0.22 + state.upgrades.warhead * 0.34
      + (state.overdrive > 0 ? 0.4 : 0) + (secondary ? 1.7 : 0),
    remaining: weapon.pierce + (tier >= 3 && offset === 0 ? 1 : 0) + (secondary && variant === 'LANCE' ? 3 : 0),
    secondary, hit: new Set(),
  });
}

function fireSecondary(state) {
  if (state.secondaryCooldown > 0 || (state.loadout === 'pulse' && state.shield === MAX_SHIELD)) return;
  const { player } = state;
  const color = state.loadout === 'pulse' ? '#7fdfff' : state.loadout === 'spread' ? '#ffca6f' : '#c5afff';
  if (state.loadout === 'pulse') {
    state.shield++;
  } else if (state.loadout === 'spread') {
    for (let arm = -3; arm <= 3; arm++) spawnShot(state, arm * 0.15, 'SPREAD', true);
  } else {
    spawnShot(state, 0, 'LANCE', true);
  }
  state.secondaryUses++;
  state.secondaryCooldown = state.secondaryMax;
  setAction(state, 'secondary', state.secondaryUses, 45);
  effect(state, 'secondary', player.x, player.y, 28, { radius: 22, color });
  sparks(state, player.x, player.y, 15, color, 142);
  state.events.push('secondary');
}

function movePlayer(state, input) {
  const player = state.player;
  const dx = input.dx ?? 0;
  const dy = input.dy ?? 0;
  const magnitude = Math.hypot(dx, dy);
  const aimX = (input.aimX ?? player.x) - player.x;
  const aimY = (input.aimY ?? player.y) - player.y;
  if (Math.hypot(aimX, aimY) > 2) player.angle = Math.atan2(aimY, aimX);
  if (player.invulnerable > 0) player.invulnerable--;
  if (state.dashCooldown > 0) state.dashCooldown--;
  if (state.secondaryCooldown > 0) state.secondaryCooldown--;
  if (input.dash && state.dashCooldown === 0) {
    state.dashCooldown = Math.max(27, state.dashMax - (state.overdrive > 0 ? 17 : 0));
    state.lastDashCuts = 0;
    player.dash = DASH_FRAMES;
    player.dashHits.clear();
    player.dashX = magnitude > 0 ? dx / magnitude : Math.cos(player.angle);
    player.dashY = magnitude > 0 ? dy / magnitude : Math.sin(player.angle);
    state.events.push('dash');
    sparks(state, player.x, player.y, 9, '#76fff3', 140);
  }
  if (player.dash > 0) {
    effect(state, 'dash', player.x, player.y, 17, { angle: Math.atan2(player.dashY, player.dashX) });
    player.x += player.dashX * 668 * STEP;
    player.y += player.dashY * 668 * STEP;
  } else if (magnitude > 0) {
    const speed = 204 + (state.loadout === 'lance' ? 28 : 0) + state.upgrades.servo * 15;
    player.x += dx / Math.max(1, magnitude) * speed * STEP;
    player.y += dy / Math.max(1, magnitude) * speed * STEP;
  }
  player.x = clamp(player.x, EDGE, ARENA_WIDTH - EDGE);
  player.y = clamp(player.y, EDGE, ARENA_HEIGHT - EDGE);
  if (input.secondary) fireSecondary(state);

  if (player.fireCooldown > 0) player.fireCooldown--;
  if (state.weaponTime > 0 && --state.weaponTime === 0) state.weapon = state.starterWeapon;
  if (input.fire && player.fireCooldown === 0) {
    const weapon = WEAPONS[state.weapon];
    for (const angle of weapon.angles) spawnShot(state, angle);
    player.fireCooldown = Math.max(3, weapon.cooldown - (state.weaponTime > 0 ? 1 : 0) - state.upgrades.servo - (state.overdrive > 0 ? 2 : 0));
    state.events.push('shoot');
  }

  if (input.nova && state.phase >= 1) {
    state.phase = 0;
    state.novas++;
    setAction(state, 'nova', 0, 76);
    player.invulnerable = Math.max(player.invulnerable, 28);
    const speed = 11.6 + state.upgrades.capacitor * 1.3 + (state.overdrive > 0 ? 2.2 : 0);
    effect(state, 'nova', player.x, player.y, 42, { radius: 23, speed, hit: new Set(), serial: state.novas, count: 0 });
    sparks(state, player.x, player.y, 34, '#b4fff1', 360);
    state.events.push('nova');
  }
}

function waveFormations(wave) {
  return WAVE_FORMATIONS[(wave - 1) % WAVE_FORMATIONS.length];
}

function spawnEnemy(state, type, x, y) {
  const template = ENEMY[type];
  const hp = template.hp + Math.floor((state.wave - 1) / 4) * (type === 'warden' ? 12 : 1);
  const boss = type === 'warden';
  state.enemies.push({
    x, y, originX: x, originY: y, angle: 0, type, name: template.name, age: 0,
    radius: template.radius, hp, maxHp: hp, flash: 0,
    volley: 0, strafe: random(state) < 0.5 ? -1 : 1,
    aimLock: 0, aimLocked: false,
    cooldown: (boss ? 48 : 35) + Math.floor(random(state) * 21),
    ...(boss ? { phase: 1, phaseLock: 0, attack: BOSS_ATTACKS[0][0], attackIndex: 0 } : {}),
  });
  if (boss) state.events.push('boss');
}

function arrangeFormation(state, members) {
  const start = Math.floor(random(state) * 4);
  let best = [];
  let clearance = -Infinity;
  for (let variation = 0; variation < 4; variation++) {
    const mirror = (start + variation) % 4;
    const anchors = members.map(([type, index]) => {
      if (type === 'warden') return { type, x: 320, y: 65 };
      const [x, y] = PERIMETER[index];
      return { type, x: mirror & 1 ? ARENA_WIDTH - x : x, y: mirror & 2 ? ARENA_HEIGHT - y : y };
    });
    const playerSpace = Math.min(...anchors.map(anchor => distance(anchor, state.player)));
    let overlap = 0;
    for (const anchor of anchors) {
      for (const enemy of state.enemies) overlap += Math.max(0, 61 - distance(anchor, enemy));
    }
    const quality = Math.min(150, playerSpace) - overlap;
    if (quality > clearance) {
      best = anchors;
      clearance = quality;
    }
  }
  return best;
}

function offerUpgradeDraft(state) {
  const ids = UPGRADE_DRAFTS[state.wave - 1];
  state.draft = {
    upcomingWave: state.wave + 1,
    options: ids.map(id => ({ id, ...UPGRADES[id] })),
  };
  state.mode = 'draft';
  state.events.push('draft');
}

export function chooseUpgrade(state, id) {
  if (state.mode !== 'draft' || !state.draft.options.some(option => option.id === id)) return false;
  state.upgrades[id]++;
  state.draftPicks++;
  if (id === 'guard') {
    if (state.shield === MAX_SHIELD) state.phase = Math.min(1, state.phase + 0.32);
    state.shield = Math.min(MAX_SHIELD, state.shield + 1);
  }
  if (id === 'booster') state.dashMax -= 8;
  state.draft = null;
  state.interval = 61;
  state.mode = 'playing';
  state.events.push('upgrade');
  return true;
}

function advanceWave(state) {
  const formations = waveFormations(state.wave);
  const ascent = Math.floor((state.wave - 1) / 4);
  const count = formations.length + Math.min(2, ascent);
  if (state.banner > 0) state.banner--;
  if (state.formationTime > 0) state.formationTime--;
  if (state.interval > 0) {
    if (--state.interval === 0) {
      state.wave++;
      state.waveTime = 0;
      state.spawned = 0;
      state.cohort = 0;
      state.nextSpawn = 8;
      state.banner = 94;
      state.events.push('wave');
    }
    return;
  }
  state.waveTime++;
  if (state.cohort < count && state.waveTime >= state.nextSpawn) {
    const reinforcement = ['RIFT RESERVES', 91, [['lancer', 0], ['splitter', 3], ['arc', 7]]];
    const [name, delay, members] = formations[state.cohort] ?? reinforcement;
    for (const { type, x, y } of arrangeFormation(state, members)) {
      spawnEnemy(state, type, x, y);
      state.spawned++;
    }
    state.cohort++;
    state.formation = name;
    state.formationTime = 85;
    state.nextSpawn += Math.max(65, delay - ascent * 5);
  }
  if (state.cohort === count && state.enemies.length === 0) {
    const bonus = 250 * state.wave + state.multiplier * 50;
    state.score += bonus;
    state.phase = Math.min(1, state.phase + 0.12);
    state.bolts.length = 0;
    effect(state, 'score', 320, 118, 72, { label: `CLEAR +${bonus}`, color: '#cefff8', vy: -14 });
    if (state.wave === MISSION_WAVES) {
      state.score += state.lives * 2500 + state.shield * 500;
      state.mode = 'over';
      state.outcome = 'clear';
      state.events.push('clear');
    } else {
      offerUpgradeDraft(state);
    }
  }
}

function fireBolt(state, enemy, angle, speed, type = 'needle') {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  const muzzle = enemy.radius - 1;
  state.bolts.push({
    x: enemy.x + x * muzzle, y: enemy.y + y * muzzle,
    vx: x * speed, vy: y * speed, radius: BOLT_RADII[type], color: ENEMY[enemy.type].color,
    type, source: ENEMY[enemy.type].name, age: 0, grazed: false,
    ...(type === 'mine' ? { fuse: 78 } : {}),
  });
}

function fireFan(state, enemy, aim, arms, separation, speed, type) {
  for (let arm = -arms; arm <= arms; arm++) {
    fireBolt(state, enemy, aim + arm * separation, speed, type);
  }
}

function fireRing(state, enemy, aim, rays, speed, type) {
  for (let ray = 0; ray < rays; ray++) {
    fireBolt(state, enemy, aim + ray * TAU / rays, speed, type);
  }
}

function fireWardenPattern(state, enemy, aim, pressure) {
  switch (enemy.attack) {
    case 'SPOKE RING':
      fireRing(state, enemy, aim + 0.13, 14, 116 + pressure, 'orb');
      break;
    case 'TRIDENT FAN':
      fireFan(state, enemy, aim, 2, 0.25, 169 + pressure, 'shard');
      break;
    case 'CROSS LATTICE':
      fireRing(state, enemy, aim, 8, 176 + pressure, 'rail');
      fireRing(state, enemy, aim + Math.PI / 8, 8, 109 + pressure, 'orb');
      break;
    case 'SPLIT FAN':
      fireFan(state, enemy, aim - 0.42, 2, 0.16, 146 + pressure, 'orb');
      fireFan(state, enemy, aim + 0.42, 2, 0.16, 146 + pressure, 'orb');
      break;
    case 'CROWN SPIRAL':
      fireRing(state, enemy, enemy.volley * 0.275, 15, 143 + pressure, 'shard');
      fireRing(state, enemy, enemy.volley * 0.275 + 0.15, 9, 99 + pressure, 'orb');
      break;
    case 'CLOSING FANS':
      fireFan(state, enemy, aim, 3, 0.21, 151 + pressure, 'orb');
      fireFan(state, enemy, aim + 0.11, 2, 0.33, 179 + pressure, 'shard');
      break;
  }
  enemy.activeAttack = enemy.attack;
  enemy.attackTime = 35;
  enemy.cooldown = 66 - enemy.phase * 8;
  enemy.attackIndex = 1 - enemy.attackIndex;
  enemy.attack = BOSS_ATTACKS[enemy.phase - 1][enemy.attackIndex];
}

function enemyVolley(state, enemy, aim) {
  const pressure = Math.min(48, (state.wave - 1) * 8);
  enemy.volley++;
  if (enemy.type === 'drone') {
    fireBolt(state, enemy, aim, 141 + pressure);
    enemy.cooldown = 115 - pressure / 2;
  } else if (enemy.type === 'arc') {
    fireBolt(state, enemy, aim - 0.12, 177 + pressure);
    fireBolt(state, enemy, aim + 0.12, 177 + pressure);
    enemy.cooldown = 113 - pressure / 2;
  } else if (enemy.type === 'prism') {
    fireFan(state, enemy, aim, 1, 0.25, 126 + pressure, 'orb');
    enemy.cooldown = 123 - pressure / 2;
  } else if (enemy.type === 'lancer') {
    fireBolt(state, enemy, aim, 266 + pressure, 'rail');
    if (state.wave >= 3) fireFan(state, enemy, aim, 1, 0.27, 139 + pressure, 'shard');
    enemy.cooldown = 103 - pressure / 3;
  } else if (enemy.type === 'splitter') {
    fireBolt(state, enemy, aim, 88 + pressure / 3, 'mine');
    enemy.cooldown = 128 - pressure / 3;
  } else {
    fireWardenPattern(state, enemy, aim, pressure);
  }
}

function updateEnemies(state) {
  const player = state.player;
  for (const enemy of state.enemies) {
    enemy.age++;
    enemy.flash = Math.max(0, enemy.flash - 1);
    if (enemy.attackTime > 0) enemy.attackTime--;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const range = Math.max(1, Math.hypot(dx, dy));
    enemy.angle = Math.atan2(dy, dx);
    if (enemy.age <= ENTRANCE_FRAMES) continue;
    if (enemy.phaseLock > 0) enemy.phaseLock--;
    const forwardX = dx / range;
    const forwardY = dy / range;
    const sideX = -forwardY * enemy.strafe;
    const sideY = forwardX * enemy.strafe;
    const speed = Math.min(28, (state.wave - 1) * 4);
    if (enemy.type === 'drone') {
      const weave = Math.sin(enemy.age * 0.08) * 17;
      enemy.x += (forwardX * (62 + speed) + sideX * weave) * STEP;
      enemy.y += (forwardY * (62 + speed) + sideY * weave) * STEP;
    } else if (enemy.type === 'prism') {
      const approach = clamp((range - 168) * 0.75, -48, 55 + speed);
      enemy.x += (forwardX * approach + sideX * 26) * STEP;
      enemy.y += (forwardY * approach + sideY * 26) * STEP;
    } else if (enemy.type === 'arc') {
      const approach = clamp((range - 96) * 1.1, -34, 86 + speed);
      const orbit = 73 + Math.sin(enemy.age * 0.045) * 36;
      enemy.x += (forwardX * approach + sideX * orbit) * STEP;
      enemy.y += (forwardY * approach + sideY * orbit) * STEP;
    } else if (enemy.type === 'lancer' || enemy.type === 'splitter') {
      const lancer = enemy.type === 'lancer';
      const approach = clamp((range - (lancer ? 218 : 148)) * 0.57, -42, 47);
      const orbit = lancer && enemy.cooldown <= 19 ? 6 : lancer ? 34 : 47;
      enemy.x += (forwardX * approach + sideX * orbit) * STEP;
      enemy.y += (forwardY * approach + sideY * orbit) * STEP;
    } else {
      const elapsed = enemy.age - ENTRANCE_FRAMES;
      enemy.x = enemy.originX + Math.sin(elapsed * 0.013) * 165;
      enemy.y = enemy.originY + (1 - Math.cos(elapsed * 0.019)) * 28;
    }
    enemy.x = clamp(enemy.x, enemy.radius + 4, ARENA_WIDTH - enemy.radius - 4);
    enemy.y = clamp(enemy.y, enemy.radius + 4, ARENA_HEIGHT - enemy.radius - 4);
    if (enemy.phaseLock > 0) continue;
    if (enemy.cooldown > 19 || !enemy.aimLocked) enemy.aimLock = enemy.angle;
    enemy.aimLocked = enemy.cooldown <= 19;
    if (--enemy.cooldown <= 0) {
      const locksOn = enemy.type === 'lancer' || enemy.type === 'warden';
      enemyVolley(state, enemy, locksOn ? enemy.aimLock : enemy.angle);
      enemy.aimLocked = false;
    }
  }
}

function destroyEnemy(state, enemy) {
  const template = ENEMY[enemy.type];
  state.kills++;
  state.phase = Math.min(1, state.phase + (enemy.type === 'warden' ? 0.3 : 0.026));
  addChain(state, enemy.type === 'warden' ? 4 : 1, template.value, enemy.x, enemy.y, template.color);
  effect(state, 'burst', enemy.x, enemy.y, enemy.type === 'warden' ? 45 : 27, { radius: enemy.radius, color: template.color });
  sparks(state, enemy.x, enemy.y, enemy.type === 'warden' ? 45 : 18, template.color, enemy.type === 'warden' ? 315 : 182);
  state.events.push('burst');
  if (state.kills === 3 || state.kills % 5 === 0) {
    const first = state.starterWeapon === 'SPREAD' ? 'LANCE' : 'SPREAD';
    const type = state.kills === 3 ? first : state.kills % 10 === 0 ? 'SPREAD' : 'LANCE';
    state.pickups.push({ x: enemy.x, y: enemy.y, type, age: 0 });
  }
  if (state.kills === 4 || state.kills % 8 === 0 || enemy.type === 'warden') {
    state.pickups.push({ x: clamp(enemy.x + 16, 19, ARENA_WIDTH - 19), y: enemy.y, type: 'SHIELD', age: 0 });
  }
}

function unveilBossPhase(state, enemy) {
  if (enemy.phase >= 3) return;
  const threshold = Math.ceil(enemy.maxHp * (3 - enemy.phase) / 3);
  if (enemy.hp > threshold) return;
  const color = enemy.phase === 1 ? '#ee79ff' : '#ff9c71';
  enemy.hp = threshold;
  enemy.phase++;
  enemy.phaseLock = 34;
  enemy.cooldown = 38;
  enemy.attackIndex = 0;
  enemy.attackTime = 0;
  enemy.attack = BOSS_ATTACKS[enemy.phase - 1][0];
  effect(state, 'shock', enemy.x, enemy.y, 40, { radius: 44, color });
  sparks(state, enemy.x, enemy.y, 33, color, 205);
  state.events.push('boss-phase');
}

function damageEnemy(state, enemy, damage) {
  if (enemy.hp <= 0 || enemy.age <= ENTRANCE_FRAMES || enemy.phaseLock > 0) return false;
  enemy.hp -= damage;
  enemy.flash = 6;
  if (enemy.type === 'warden') unveilBossPhase(state, enemy);
  if (enemy.hp <= 0) destroyEnemy(state, enemy);
  return true;
}

function outside(projectile) {
  return projectile.x < -21 || projectile.x > ARENA_WIDTH + 21 || projectile.y < -21 || projectile.y > ARENA_HEIGHT + 21;
}

function updateShots(state) {
  for (const shot of state.shots) {
    shot.x += shot.vx * STEP;
    shot.y += shot.vy * STEP;
    if (outside(shot)) continue;
    for (const enemy of state.enemies) {
      if (shot.hit.has(enemy) || distance(shot, enemy) > shot.radius + enemy.radius) continue;
      if (!damageEnemy(state, enemy, shot.damage)) continue;
      shot.hit.add(enemy);
      sparks(state, shot.x, shot.y, 3, '#96fff3', 79);
      if (--shot.remaining === 0) break;
    }
  }
  state.shots = state.shots.filter(shot => shot.remaining > 0 && !outside(shot));
}

function cutBolt(state, bolt) {
  const charge = (bolt.type === 'mine' ? 0.31 : 0.22) + state.upgrades.capacitor * 0.025;
  state.phase = Math.min(1, state.phase + charge);
  state.cuts++;
  state.lastDashCuts++;
  setAction(state, 'cut', state.lastDashCuts, 55);
  addChain(state, 2, bolt.type === 'mine' ? 165 : 95, bolt.x, bolt.y, '#aaffee');
  effect(state, 'cut', bolt.x, bolt.y, 27, { radius: 12, color: '#8fffe5' });
  sparks(state, bolt.x, bolt.y, 9, '#98ffec', 169);
  if (!state.events.includes('cut')) state.events.push('cut');
}

function registerNovaHit(state, nova) {
  nova.count++;
  if (nova.serial === state.novas) setAction(state, 'nova', nova.count, 57);
}

function clearBoltWithNova(state, nova, bolt) {
  state.novaClears++;
  state.score += (bolt.type === 'mine' ? 100 : 40) * state.multiplier;
  if (state.chainTime > 0) state.chainTime = CHAIN_FRAMES;
  registerNovaHit(state, nova);
  sparks(state, bolt.x, bolt.y, 3, '#aaffee', 112);
}

function burstMine(state, mine) {
  const angle = Math.atan2(mine.vy, mine.vx);
  effect(state, 'shock', mine.x, mine.y, 24, { radius: 25, color: mine.color });
  sparks(state, mine.x, mine.y, 12, mine.color, 142);
  for (let ray = 0; ray < 6; ray++) {
    const direction = angle + ray * TAU / 6;
    state.bolts.push({
      x: mine.x, y: mine.y, vx: Math.cos(direction) * 158, vy: Math.sin(direction) * 158,
      age: 0, radius: BOLT_RADII.shard, type: 'shard', source: mine.source, color: mine.color, grazed: false,
    });
  }
}

function confirmGraze(state, bolt) {
  const player = state.player;
  bolt.grazed = true;
  state.grazes++;
  state.grazeCharge = Math.min(1, state.grazeCharge + 0.25);
  state.phase = Math.min(1, state.phase + 0.065);
  state.score += 65 * state.multiplier;
  if (state.chainTime > 0) state.chainTime = CHAIN_FRAMES;
  effect(state, 'graze', player.x, player.y, 26, { radius: 11, color: '#ffe694' });
  sparks(state, player.x, player.y, 4, '#ffe6a2', 105);
  setAction(state, 'graze', state.grazes, 44);
  if (!state.events.includes('graze')) state.events.push('graze');
  if (state.grazeCharge === 1) {
    state.grazeCharge = 0;
    state.overdrive = OVERDRIVE_FRAMES;
    state.overdrives++;
    effect(state, 'overdrive', player.x, player.y, 41, { radius: 30, color: '#9cffdf' });
    sparks(state, player.x, player.y, 26, '#a8ffdf', 239);
    setAction(state, 'overdrive', state.overdrives, 75);
    state.events.push('overdrive');
  }
}

function hitPlayer(state, cause, source) {
  const player = state.player;
  if (state.mode !== 'playing' || player.invulnerable > 0 || player.dash > 0) return;
  if (state.shield > 0) {
    state.shield--;
    state.shieldHits++;
    state.phase = Math.min(1, state.phase + 0.1 + state.upgrades.guard * 0.06);
    player.invulnerable = 53;
    setAction(state, 'shield', state.shield, 60);
    effect(state, 'shield', player.x, player.y, 32, { color: '#77dfff', radius: 25 });
    sparks(state, player.x, player.y, 20, '#8fe8ff', 172);
    state.events.push('shield');
    return;
  }
  state.lives--;
  state.chain = 0;
  state.chainTime = 0;
  state.multiplier = 1;
  state.lastHit = cause;
  player.invulnerable = 111;
  if (state.lives > 0) {
    const angle = Math.atan2(player.y - source.y, player.x - source.x);
    player.x = clamp(player.x + Math.cos(angle) * 19, EDGE, ARENA_WIDTH - EDGE);
    player.y = clamp(player.y + Math.sin(angle) * 19, EDGE, ARENA_HEIGHT - EDGE);
  }
  effect(state, 'hit', player.x, player.y, 39, { color: '#ff6d91', radius: 20 });
  sparks(state, player.x, player.y, 29, '#ff8a9f', 244);
  state.events.push('hit');
  if (state.lives === 0) {
    state.mode = 'over';
    state.outcome = 'lost';
    state.events.push('over');
  }
}

function updateHazards(state) {
  const player = state.player;
  const novas = state.effects.filter(fx => fx.type === 'nova');
  const expiredMines = [];
  for (const nova of novas) {
    for (const enemy of state.enemies) {
      if (nova.hit.has(enemy) || distance(nova, enemy) > nova.radius + enemy.radius) continue;
      if (damageEnemy(state, enemy, enemy.type === 'warden' ? 23 : 8 + state.evolutionTier)) {
        nova.hit.add(enemy);
        registerNovaHit(state, nova);
      }
    }
  }
  state.bolts = state.bolts.filter(bolt => {
    bolt.age++;
    bolt.x += bolt.vx * STEP;
    bolt.y += bolt.vy * STEP;
    if (outside(bolt)) return false;
    if (state.mode !== 'playing') return true;
    const range = distance(bolt, player);
    if (player.dash > 0 && range < 23 + bolt.radius + state.upgrades.booster * 3) {
      cutBolt(state, bolt);
      return false;
    }
    const nova = novas.find(wavefront => distance(wavefront, bolt) <= wavefront.radius);
    if (nova) {
      clearBoltWithNova(state, nova, bolt);
      return false;
    }
    if (range <= PLAYER_RADIUS + bolt.radius && player.invulnerable === 0) {
      hitPlayer(state, `${bolt.source} FIRE`, bolt);
      return false;
    }
    if (!bolt.grazed) {
      if (player.invulnerable > 0 || player.dash > 0) {
        bolt.near = false;
      } else if (range <= PLAYER_RADIUS + bolt.radius + 20) {
        bolt.near = true;
      } else if (bolt.near) {
        confirmGraze(state, bolt);
      }
    }
    if (bolt.type === 'mine') {
      bolt.vx *= 0.984;
      bolt.vy *= 0.984;
      if (--bolt.fuse === 0) {
        expiredMines.push(bolt);
        return false;
      }
    }
    return true;
  });
  for (const mine of expiredMines) burstMine(state, mine);
  for (const enemy of state.enemies) {
    if (enemy.age <= ENTRANCE_FRAMES || enemy.hp <= 0 || distance(enemy, player) >= enemy.radius + PLAYER_RADIUS) continue;
    if (player.dash > 0) {
      if (player.dashHits.has(enemy)) continue;
      player.dashHits.add(enemy);
      damageEnemy(state, enemy, 2);
      sparks(state, enemy.x, enemy.y, 6, '#8cffe7', 128);
    } else {
      hitPlayer(state, `${ENEMY[enemy.type].name} IMPACT`, enemy);
    }
  }
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
}

function updatePickups(state) {
  const player = state.player;
  state.pickups = state.pickups.filter(pickup => {
    pickup.age++;
    if (pickup.age >= 580) return false;
    const range = distance(pickup, player);
    if (range <= 19) {
      const shield = pickup.type === 'SHIELD';
      let label;
      if (shield) {
        label = state.shield === MAX_SHIELD ? 'SHIELD MAX +250' : 'SHIELD ONLINE';
        if (state.shield === MAX_SHIELD) state.score += 250;
        state.shield = Math.min(MAX_SHIELD, state.shield + 1);
        setAction(state, 'shield', state.shield, 60);
      } else {
        state.weapon = pickup.type;
        state.weaponTime = WEAPON_DURATION;
        state.evolutions++;
        state.evolutionTier = Math.min(3, state.evolutions);
        label = `${pickup.type} MOD +${state.evolutionTier}`;
        setAction(state, 'upgrade', state.evolutionTier, 60);
      }
      state.phase = Math.min(1, state.phase + 0.08);
      const color = shield ? '#8fe8ff' : '#f6ed86';
      effect(state, shield ? 'shield' : 'burst', player.x, player.y, 28, { radius: 17, color });
      effect(state, 'score', player.x, player.y - 15, 54, { label, color, vy: -16 });
      sparks(state, player.x, player.y, 16, color, 135);
      state.events.push('pickup');
      return false;
    }
    if (range < 72) {
      const pull = (94 - range) * 1.5 * STEP / range;
      pickup.x += (player.x - pickup.x) * pull;
      pickup.y += (player.y - pickup.y) * pull;
    }
    return true;
  });
}

export function stepGame(state, input = {}) {
  state.events.length = 0;
  if (state.mode !== 'playing') return;
  state.frame++;
  if (state.action.frames > 0) state.action.frames--;
  if (state.overdrive > 0) state.overdrive--;
  if (state.chainTime > 0 && --state.chainTime === 0) {
    state.chain = 0;
    state.multiplier = 1;
  }
  advanceWave(state);
  if (state.mode !== 'playing') return;
  movePlayer(state, input);
  updateEnemies(state);
  updateShots(state);
  updateHazards(state);
  if (state.mode === 'playing') updatePickups(state);
  updateEffects(state);
  if (state.player.dash > 0) state.player.dash--;
}
