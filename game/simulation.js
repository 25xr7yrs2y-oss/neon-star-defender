export const ARENA_WIDTH = 640;
export const ARENA_HEIGHT = 352;
export const STEP = 1 / 60;
export const DASH_COOLDOWN = 75;
export const WEAPON_DURATION = 660;
export const CHAIN_FRAMES = 240;
export const ENTRANCE_FRAMES = 33;
export const WAVE_NAMES = ['BREACH SIGNAL', 'CROSSFIRE', 'RIFT STORM', 'WARDEN ARRAY'];

const SEED = 0xa012e653;
const TAU = Math.PI * 2;
const EDGE = 15;
const PLAYER_RADIUS = 8;
const DASH_FRAMES = 11;

const ENEMY = {
  drone: { hp: 2, radius: 11, value: 125, color: '#ff627d', name: 'SEEKER DRONE' },
  prism: { hp: 4, radius: 15, value: 240, color: '#f378ff', name: 'PRISM' },
  arc: { hp: 3, radius: 13, value: 190, color: '#ffbd70', name: 'ARC RUNNER' },
  warden: { hp: 68, radius: 29, value: 1500, color: '#f697ff', name: 'WARDEN' },
};

const WAVE_PATTERNS = [
  ['drone', 'drone', 'prism', 'drone', 'drone', 'prism', 'drone'],
  ['arc', 'drone', 'prism', 'arc', 'drone', 'prism', 'arc', 'drone', 'arc'],
  ['prism', 'arc', 'prism', 'drone', 'drone', 'arc', 'prism', 'arc', 'drone', 'prism', 'arc'],
  ['warden', 'arc', 'drone', 'prism', 'arc'],
];

const PERIMETER = [
  [68, 54], [202, 38], [428, 38], [575, 55], [601, 174],
  [568, 294], [438, 312], [204, 312], [69, 288], [39, 170],
];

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
    mode: 'title', frame: 0, score: 0, lives: 3, wave: 1, kills: 0,
    multiplier: 1, chain: 0, bestChain: 0, chainTime: 0, cuts: 0,
    phase: 0.24, weapon: 'PULSE', weaponTime: 0, dashCooldown: 0,
    banner: 0, lastHit: '', waveTime: 0, interval: 0, spawned: 0, nextSpawn: 0,
    player: {
      x: ARENA_WIDTH / 2, y: ARENA_HEIGHT * 0.56, angle: -Math.PI / 2,
      invulnerable: 0, dash: 0, dashX: 0, dashY: 0, dashHits: new Set(), fireCooldown: 0,
    },
    enemies: [], shots: [], bolts: [], pickups: [], effects: [], events: [],
  };
}

export function startRun(state) {
  Object.assign(state, createGame(state.seed));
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
  state.multiplier = Math.min(6, 1 + Math.floor(state.chain / 4));
  const earned = points * state.multiplier;
  state.score += earned;
  effect(state, 'score', x, y, 49, { value: earned, label: `+${earned}`, color, vy: -28 });
}

function updateEffects(state) {
  for (const fx of state.effects) {
    fx.age++;
    if (fx.vx !== undefined) fx.x += fx.vx * STEP;
    if (fx.vy !== undefined) fx.y += fx.vy * STEP;
    if (fx.type === 'nova') fx.radius = 23 + fx.age * 9.3;
  }
  state.effects = state.effects.filter(fx => fx.age < fx.life);
}

function spawnShot(state, offset) {
  const player = state.player;
  const angle = player.angle + offset;
  const lance = state.weapon === 'LANCE';
  const speed = lance ? 790 : 575;
  state.shots.push({
    x: player.x + Math.cos(angle) * 13, y: player.y + Math.sin(angle) * 13,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: lance ? 4 : 2.5, type: state.weapon, damage: lance ? 3 : 1,
    remaining: lance ? 3 : 1, hit: new Set(),
  });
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
  if (input.dash && state.dashCooldown === 0) {
    state.dashCooldown = DASH_COOLDOWN;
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
    player.x += dx / Math.max(1, magnitude) * 204 * STEP;
    player.y += dy / Math.max(1, magnitude) * 204 * STEP;
  }
  player.x = clamp(player.x, EDGE, ARENA_WIDTH - EDGE);
  player.y = clamp(player.y, EDGE, ARENA_HEIGHT - EDGE);

  if (player.fireCooldown > 0) player.fireCooldown--;
  if (state.weaponTime > 0 && --state.weaponTime === 0) state.weapon = 'PULSE';
  if (input.fire && player.fireCooldown === 0) {
    spawnShot(state, 0);
    if (state.weapon === 'SPREAD') {
      spawnShot(state, -0.19);
      spawnShot(state, 0.19);
    }
    player.fireCooldown = state.weapon === 'PULSE' ? 7 : 9;
    state.events.push('shoot');
  }

  if (input.nova && state.phase >= 1) {
    state.phase = 0;
    player.invulnerable = Math.max(player.invulnerable, 28);
    effect(state, 'nova', player.x, player.y, 40, { radius: 23, hit: new Set() });
    sparks(state, player.x, player.y, 34, '#b4fff1', 360);
    state.events.push('nova');
  }
}

function wavePattern(wave) {
  return WAVE_PATTERNS[(wave - 1) % WAVE_PATTERNS.length];
}

function spawnEnemy(state, type) {
  const template = ENEMY[type];
  const candidates = PERIMETER.filter(([x, y]) => (
    Math.hypot(x - state.player.x, y - state.player.y) > 138
    && !state.enemies.some(enemy => Math.hypot(x - enemy.x, y - enemy.y) < 55)
  ));
  const anchor = candidates[Math.floor(random(state) * candidates.length)] ?? PERIMETER[0];
  const x = type === 'warden' ? 320 : anchor[0];
  const y = type === 'warden' ? 65 : anchor[1];
  const hp = template.hp + Math.floor((state.wave - 1) / 4) * (type === 'warden' ? 12 : 1);
  state.enemies.push({
    x, y, originX: x, originY: y, angle: 0, type, age: 0,
    radius: template.radius, hp, maxHp: hp, flash: 0,
    volley: 0, strafe: random(state) < 0.5 ? -1 : 1,
    cooldown: (type === 'warden' ? 63 : 35) + Math.floor(random(state) * 23),
  });
  if (type === 'warden') state.events.push('boss');
}

function advanceWave(state) {
  const pattern = wavePattern(state.wave);
  const extras = Math.min(4, Math.floor((state.wave - 1) / 4));
  const count = pattern.length + extras;
  if (state.banner > 0) state.banner--;
  if (state.interval > 0) {
    if (--state.interval === 0) {
      state.wave++;
      state.waveTime = 0;
      state.spawned = 0;
      state.nextSpawn = 8;
      state.banner = 94;
      state.events.push('wave');
    }
    return;
  }
  state.waveTime++;
  if (state.spawned < count && state.waveTime >= state.nextSpawn) {
    spawnEnemy(state, pattern[state.spawned] ?? (state.spawned % 2 === 0 ? 'prism' : 'arc'));
    state.spawned++;
    const bossWave = pattern[0] === 'warden';
    const stagger = state.spawned % 3 === 1 ? 13 : 0;
    state.nextSpawn += bossWave ? (state.spawned === 1 ? 118 : 81) : Math.max(21, 56 - state.wave * 6 - stagger);
  }
  if (state.spawned === count && state.enemies.length === 0) {
    state.score += 250 * state.wave;
    state.phase = Math.min(1, state.phase + 0.12);
    state.interval = 82;
    state.bolts.length = 0;
    effect(state, 'score', 320, 118, 72, { label: `CLEAR +${250 * state.wave}`, color: '#cefff8', vy: -14 });
  }
}

function fireBolt(state, enemy, angle, speed, type = 'needle') {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  const muzzle = enemy.radius - 1;
  state.bolts.push({
    x: enemy.x + x * muzzle, y: enemy.y + y * muzzle,
    vx: x * speed, vy: y * speed, radius: type === 'orb' ? 5 : 3.4,
    type, source: ENEMY[enemy.type].name, age: 0, grazed: false,
  });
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
    for (let arm = -1; arm <= 1; arm++) {
      fireBolt(state, enemy, aim + arm * 0.25, 126 + pressure, 'orb');
    }
    enemy.cooldown = 123 - pressure / 2;
  } else {
    const storm = enemy.hp < enemy.maxHp / 2;
    if (enemy.volley % 3 === 1) {
      const count = storm ? 20 : 14;
      for (let arm = 0; arm < count; arm++) {
        fireBolt(state, enemy, aim + (arm + 0.45) * TAU / count, 116 + pressure, 'orb');
      }
    } else {
      for (let arm = -3; arm <= 3; arm++) {
        fireBolt(state, enemy, aim + arm * 0.17, 153 + pressure, arm % 2 === 0 ? 'orb' : 'needle');
      }
    }
    enemy.cooldown = storm ? 36 : 55;
  }
}

function updateEnemies(state) {
  const player = state.player;
  for (const enemy of state.enemies) {
    enemy.age++;
    enemy.flash = Math.max(0, enemy.flash - 1);
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const range = Math.max(1, Math.hypot(dx, dy));
    enemy.angle = Math.atan2(dy, dx);
    if (enemy.age <= ENTRANCE_FRAMES) continue;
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
    } else {
      const elapsed = enemy.age - ENTRANCE_FRAMES;
      enemy.x = enemy.originX + Math.sin(elapsed * 0.013) * 165;
      enemy.y = enemy.originY + (1 - Math.cos(elapsed * 0.019)) * 28;
    }
    enemy.x = clamp(enemy.x, enemy.radius + 4, ARENA_WIDTH - enemy.radius - 4);
    enemy.y = clamp(enemy.y, enemy.radius + 4, ARENA_HEIGHT - enemy.radius - 4);
    if (--enemy.cooldown <= 0) {
      enemyVolley(state, enemy, enemy.angle);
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
    const type = state.kills === 3 || state.kills % 10 === 0 ? 'SPREAD' : 'LANCE';
    state.pickups.push({ x: enemy.x, y: enemy.y, type, age: 0 });
  }
}

function damageEnemy(state, enemy, damage) {
  if (enemy.hp <= 0 || enemy.age <= ENTRANCE_FRAMES) return false;
  enemy.hp -= damage;
  enemy.flash = 6;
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

function cutBolt(state, bolt, nova = false) {
  if (nova) {
    state.score += 25 * state.multiplier;
    sparks(state, bolt.x, bolt.y, 3, '#aaffee', 112);
  } else {
    state.phase = Math.min(1, state.phase + 0.214);
    state.cuts++;
    addChain(state, 2, 80, bolt.x, bolt.y, '#aaffee');
    effect(state, 'cut', bolt.x, bolt.y, 27, { radius: 12, color: '#8fffe5' });
    sparks(state, bolt.x, bolt.y, 9, '#98ffec', 169);
    if (!state.events.includes('cut')) state.events.push('cut');
  }
}

function hitPlayer(state, cause, source) {
  const player = state.player;
  if (state.mode !== 'playing' || player.invulnerable > 0 || player.dash > 0) return;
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
    state.events.push('over');
  }
}

function updateHazards(state) {
  const player = state.player;
  const novas = state.effects.filter(fx => fx.type === 'nova');
  for (const nova of novas) {
    for (const enemy of state.enemies) {
      if (nova.hit.has(enemy) || distance(nova, enemy) > nova.radius + enemy.radius) continue;
      if (damageEnemy(state, enemy, enemy.type === 'warden' ? 18 : 7)) nova.hit.add(enemy);
    }
  }
  state.bolts = state.bolts.filter(bolt => {
    bolt.age++;
    bolt.x += bolt.vx * STEP;
    bolt.y += bolt.vy * STEP;
    if (outside(bolt)) return false;
    if (state.mode !== 'playing') return true;
    const range = distance(bolt, player);
    if (player.dash > 0 && range < 23 + bolt.radius) {
      cutBolt(state, bolt);
      return false;
    }
    if (novas.some(nova => distance(nova, bolt) <= nova.radius)) {
      cutBolt(state, bolt, true);
      return false;
    }
    if (range <= PLAYER_RADIUS + bolt.radius && player.invulnerable === 0) {
      hitPlayer(state, `${bolt.source} FIRE`, bolt);
      return false;
    }
    if (!bolt.grazed && player.invulnerable === 0 && range <= PLAYER_RADIUS + bolt.radius + 13) {
      bolt.grazed = true;
      state.phase = Math.min(1, state.phase + 0.042);
      sparks(state, bolt.x, bolt.y, 2, '#e8ffac', 64);
    }
    return true;
  });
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
      state.weapon = pickup.type;
      state.weaponTime = WEAPON_DURATION;
      state.phase = Math.min(1, state.phase + 0.08);
      effect(state, 'burst', player.x, player.y, 28, { radius: 17, color: '#f6ed86' });
      effect(state, 'score', player.x, player.y - 15, 54, { label: `${pickup.type} EQUIPPED`, color: '#f6ed86', vy: -16 });
      sparks(state, player.x, player.y, 16, '#f6ed86', 135);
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
  if (state.chainTime > 0 && --state.chainTime === 0) {
    state.chain = 0;
    state.multiplier = 1;
  }
  advanceWave(state);
  movePlayer(state, input);
  updateEnemies(state);
  updateShots(state);
  updateHazards(state);
  if (state.mode === 'playing') updatePickups(state);
  updateEffects(state);
  if (state.player.dash > 0) state.player.dash--;
}
