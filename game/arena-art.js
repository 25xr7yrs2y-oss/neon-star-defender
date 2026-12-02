import { ARENA_WIDTH as W, ARENA_HEIGHT as H, ENTRANCE_FRAMES } from './simulation.js';

const TAU = Math.PI * 2;

export const ink = {
  white: '#f2feff',
  ice: '#86f9ff',
  teal: '#22e1d9',
  gold: '#ffc85a',
  coral: '#ff815e',
  pink: '#ff528e',
  violet: '#a896ff',
  muted: '#8195ae',
};

const enemyInk = {
  drone: ink.coral,
  prism: ink.pink,
  arc: ink.gold,
  lancer: '#ff82cc',
  splitter: '#ffd267',
  warden: ink.violet,
};

export function strokePath(ctx, points, color, width = 1, close = false) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  if (close) ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function fillPath(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function ring(ctx, x, y, radius, color, width = 1, from = 0, to = TAU) {
  ctx.beginPath();
  ctx.arc(x, y, radius, from, to);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function starField(ctx) {
  let seed = 0x134cdb73;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 115; i++) {
    const x = Math.floor(next() * W);
    const y = Math.floor(next() * H);
    const size = next() > 0.96 ? 2 : 1;
    ctx.fillStyle = ['#45466b', '#326277', '#685286', '#234a65'][i % 4];
    ctx.fillRect(x, y, size, size);
  }
}

export function makeArenaBackdrop() {
  const sheet = document.createElement('canvas');
  sheet.width = W;
  sheet.height = H;
  const ctx = sheet.getContext('2d');
  const centerX = W / 2;
  const centerY = H / 2;
  ctx.fillStyle = '#0a1024';
  ctx.fillRect(0, 0, W, H);
  const violet = ctx.createRadialGradient(W * 0.82, 0, 0, W * 0.82, 0, W * 0.68);
  violet.addColorStop(0, '#2e1950');
  violet.addColorStop(0.58, '#1d163c');
  violet.addColorStop(1, '#17112c00');
  ctx.fillStyle = violet;
  ctx.fillRect(0, 0, W, H);
  const blue = ctx.createRadialGradient(W * 0.18, H, 0, W * 0.18, H, W * 0.51);
  blue.addColorStop(0, '#103951');
  blue.addColorStop(1, '#0a2d4800');
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, W, H);
  starField(ctx);

  ctx.beginPath();
  for (let x = 0.5; x < W; x += 24) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 8.5; y < H; y += 24) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.strokeStyle = '#a9abf216';
  ctx.stroke();

  const hexagon = radius => Array.from({ length: 6 }, (_, i) => {
    const a = i * TAU / 6;
    return [centerX + Math.cos(a) * radius, centerY + Math.sin(a) * radius];
  });
  fillPath(ctx, hexagon(152), '#231e4830');
  strokePath(ctx, hexagon(153), '#a89ded4b', 1.1, true);
  strokePath(ctx, hexagon(166), '#7166a343', 1, true);
  ctx.setLineDash([2, 7]);
  ring(ctx, centerX, centerY, 116, '#998de042');
  ring(ctx, centerX, centerY, 92, '#51d7ea30');
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    const accent = i < 3 ? '#67e6ea69' : '#b198ff79';
    ring(ctx, centerX, centerY, 128, accent, 1.8, a + 0.18, a + 0.61);
    const x = centerX + Math.cos(a) * 161;
    const y = centerY + Math.sin(a) * 161;
    dot(ctx, x, y, 2.5, accent);
    const outer = [centerX + Math.cos(a) * 184, centerY + Math.sin(a) * 184];
    strokePath(ctx, [[x, y], outer], accent, 1);
  }

  ctx.save();
  ctx.translate(centerX, centerY);
  const compass = [[0, -63], [13, -13], [63, 0], [13, 13], [0, 63], [-13, 13], [-63, 0], [-13, -13]];
  fillPath(ctx, compass, '#59ebff17');
  fillPath(ctx, [[0, -63], [13, -13], [0, 0], [-13, 13], [-63, 0], [-13, -13]], '#a28bff1e');
  strokePath(ctx, compass, '#7bdff959', 1.2, true);
  strokePath(ctx, [[0, -25], [25, 0], [0, 25], [-25, 0]], '#a5edff70', 1, true);
  dot(ctx, 0, 0, 2.8, '#c4fbff96');
  ctx.restore();

  for (const [x, y, dirX, dirY] of [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]]) {
    fillPath(ctx, [[x, y], [x + 65 * dirX, y], [x + 41 * dirX, y + 9 * dirY],
      [x + 9 * dirX, y + 9 * dirY], [x + 9 * dirX, y + 29 * dirY], [x, y + 49 * dirY]], '#8f86ec30');
    strokePath(ctx, [[x + 51 * dirX, y + 6 * dirY], [x + 14 * dirX, y + 6 * dirY],
      [x + 6 * dirX, y + 14 * dirY], [x + 6 * dirX, y + 39 * dirY]], '#88d3fc92');
  }

  return sheet;
}

export function paintShip(ctx, x, y, angle, scale = 1, drive = 0, frame = 0, hull = 'AEGIS') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const width = hull === 'AEGIS' ? 1.1 : hull === 'VECTOR' ? 0.89 : 1;
  ctx.scale(scale, scale * width);
  const plume = 29 + drive + Math.sin(frame * 0.64) * 3;
  fillPath(ctx, [[-11, -6], [-plume, 0], [-11, 6]], drive ? '#1af0ff68' : '#25dbff49');
  fillPath(ctx, [[-11, -3], [-plume + 8, 0], [-11, 3]], drive ? '#f9ffdc' : '#63f2ff');
  const silhouette = [[22, 0], [4, -6], [-8, -17], [-17, -17], [-13, -7], [-18, 0],
    [-13, 7], [-17, 17], [-8, 17], [4, 6]];
  fillPath(ctx, silhouette, '#187f9f');
  fillPath(ctx, [[21, 0], [1, -4], [-12, -13], [-9, -5], [-14, 0], [-9, 5], [-12, 13], [1, 4]], '#64fafd');
  fillPath(ctx, [[20, 0], [1, -3], [-3, -6], [-8, 0], [-3, 6], [1, 3]], '#f3ffff');
  strokePath(ctx, silhouette, '#acffff', 1.8, true);
  for (const side of [-1, 1]) {
    fillPath(ctx, [[-16, 16 * side], [-10, 16 * side], [-4, 10 * side], [-12, 12 * side]], '#fff6bb');
    strokePath(ctx, [[-14, 7 * side], [-8, 9 * side], [0, 4 * side]], '#0f577c', 1.5);
    if (hull === 'VECTOR') strokePath(ctx, [[-14, 15 * side], [-5, 12 * side], [12, 3 * side]], '#c4a9ff', 1.8);
    if (hull === 'COMET') fillPath(ctx, [[-14, 13 * side], [1, 17 * side], [-4, 9 * side]], '#ffd483');
  }
  ctx.restore();
}

function paintDrone(ctx) {
  fillPath(ctx, [[15, 0], [3, -5], [0, -13], [-11, -10], [-7, -3],
    [-9, 0], [-7, 3], [-11, 10], [0, 13], [3, 5]], '#592741');
  strokePath(ctx, [[1, -6], [0, -13], [-11, -10], [-8, -6]], ink.coral, 2);
  strokePath(ctx, [[1, 6], [0, 13], [-11, 10], [-8, 6]], ink.coral, 2);
  fillPath(ctx, [[14, 0], [0, -4], [-5, 0], [0, 4]], '#ff9e6f');
  fillPath(ctx, [[10, 0], [2, -2], [-2, 0], [2, 2]], '#fff2c2');
}

function paintPrism(ctx, frame) {
  const edge = [[0, -17], [14, -7], [12, 8], [0, 16], [-12, 8], [-14, -7]];
  fillPath(ctx, edge, '#63234f');
  strokePath(ctx, edge, '#ff74a8', 1.5, true);
  fillPath(ctx, [[0, -14], [4, -3], [11, 3], [3, 4], [0, 12], [-3, 4], [-11, 3], [-4, -3]], ink.pink);
  dot(ctx, 0, 0, 2.5 + Math.sin(frame / 6), '#ffe3f4');
  strokePath(ctx, [[-21, 6], [-21, -5], [-15, -11]], '#ff81b6', 2);
  strokePath(ctx, [[21, 6], [21, -5], [15, -11]], '#ff81b6', 2);
}

function paintArc(ctx) {
  for (const sign of [-1, 1]) {
    fillPath(ctx, [[15, 0], [-7, 5 * sign], [-14, 17 * sign],
      [-21, 11 * sign], [-17, 2 * sign], [-4, 4 * sign]], '#74432d');
    strokePath(ctx, [[15, 0], [-7, 5 * sign], [-14, 17 * sign], [-21, 11 * sign]], ink.gold, 2);
  }
  fillPath(ctx, [[9, 0], [-5, -4], [-13, 0], [-5, 4]], '#ffad59');
  fillPath(ctx, [[4, 0], [-6, -2], [-6, 2]], '#fff7bf');
}

function paintLancer(ctx, age, armed) {
  const crystal = [[24, 0], [0, -13], [-19, 0], [0, 13]];
  fillPath(ctx, crystal, armed ? '#9c3269' : '#583277');
  strokePath(ctx, crystal, '#ffb9eb', 2, true);
  fillPath(ctx, [[21, 0], [0, -5], [-8, 0], [0, 5]], armed ? '#fff0c0' : '#f581d8');
  for (const side of [-1, 1]) {
    strokePath(ctx, [[9, 8 * side], [0, 18 * side], [-13, 9 * side]], '#bc88ff', 2.5);
    dot(ctx, 0, 17 * side, 1.6 + (1 + Math.sin(age * 0.15)) * 0.5, '#ffe4fa');
  }
}

function paintSplitter(ctx, age) {
  const shell = [[16, -8], [7, -16], [-7, -16], [-16, -8], [-16, 8], [-7, 16], [7, 16], [16, 8]];
  fillPath(ctx, shell, '#6d422e');
  strokePath(ctx, shell, '#ffd77b', 2, true);
  ring(ctx, 0, 0, 9, '#ffb94f', 2.4);
  for (let i = 0; i < 3; i++) {
    const a = age * 0.035 + i * TAU / 3;
    const x = Math.cos(a) * 20;
    const y = Math.sin(a) * 20;
    dot(ctx, x, y, 3.2, '#ffda7a');
  }
  fillPath(ctx, [[0, -5], [5, 0], [0, 5], [-5, 0]], '#fff2b5');
}

const wardenPlates = [
  { plate: '#393073', wing: '#6343a3', edge: '#c2a7ff', core: '#f595ee' },
  { plate: '#642853', wing: '#952e65', edge: '#ff9fc8', core: '#ffb481' },
  { plate: '#6c3734', wing: '#a95537', edge: '#ffc779', core: '#fff0a0' },
];

function paintWarden(ctx, enemy) {
  const { age, phase = 1, phaseLock = 0 } = enemy;
  const tier = wardenPlates[Math.max(0, Math.min(2, phase - 1))];
  const armed = enemy.aimLocked;
  ring(ctx, 0, 0, 55, `${tier.edge}59`, 1.2);
  for (let i = 0; i < phase + 2; i++) {
    const angle = age * 0.019 + i * TAU / (phase + 2);
    ring(ctx, 0, 0, 55, tier.edge, 3.2, angle, angle + 0.47);
  }
  const shield = [[42, 0], [23, -30], [-22, -30], [-40, 0], [-22, 30], [23, 30]];
  fillPath(ctx, shield, tier.plate);
  strokePath(ctx, shield, tier.edge, 2.8, true);
  for (const sign of [-1, 1]) {
    const wing = [[35, 10 * sign], [27, 35 * sign], [8, 47 * sign], [-29, 38 * sign],
      [-48, 17 * sign], [-26, 11 * sign], [-9, 26 * sign]];
    fillPath(ctx, wing, tier.wing);
    strokePath(ctx, wing, tier.edge, 2, true);
    strokePath(ctx, [[29, 19 * sign], [10, 37 * sign], [-22, 30 * sign]], tier.core, 3.8);
    if (phase >= 2) {
      const vane = [[-7, 35 * sign], [8, 49 * sign], [-11, (49 + phase * 4) * sign], [-29, 43 * sign]];
      fillPath(ctx, vane, tier.wing);
      strokePath(ctx, vane, tier.edge, 2, true);
    }
  }
  fillPath(ctx, [[33, 0], [11, -17], [-10, -17], [-27, 0], [-10, 17], [11, 17]], tier.core);
  fillPath(ctx, [[25, 0], [1, -10], [-18, 0], [1, 10]], tier.plate);
  dot(ctx, 9, 0, (armed ? 8 : 5.5) + 1.3 * Math.sin(age * 0.19), '#fff5dc');
  if (phaseLock > 0) {
    const radius = 73 - phaseLock * 0.49;
    ring(ctx, 0, 0, radius + 5, tier.edge, 2.5, age * 0.1, age * 0.1 + 4.6);
    ring(ctx, 0, 0, radius, `${tier.core}aa`);
  }
}

function paintTargeting(ctx, enemy) {
  if (!enemy.aimLocked || enemy.age <= ENTRANCE_FRAMES || (enemy.type !== 'lancer' && enemy.type !== 'warden')) return;
  const { x, y, aimLock: angle, cooldown } = enemy;
  const boss = enemy.type === 'warden';
  const pink = boss ? '#ffc274' : '#ff9bcf';
  const pulse = 1 - Math.max(0, Math.min(1, cooldown / 20));
  ctx.save();
  ctx.globalAlpha = 0.28 + pulse * 0.58;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.setLineDash([7, 8]);
  if (enemy.attack === 'SPOKE RING' || enemy.attack === 'CROWN SPIRAL') {
    ring(ctx, 0, 0, enemy.radius + 27 + 16 * pulse, pink, 1.8);
    if (enemy.attack === 'CROWN SPIRAL') ring(ctx, 0, 0, enemy.radius + 17 + 13 * pulse, '#ff8e95', 1.5);
  } else {
    let rays = [0];
    if (enemy.attack === 'CROSS LATTICE') rays = Array.from({ length: 8 }, (_, arm) => arm * TAU / 8);
    else if (enemy.attack === 'SPLIT FAN') rays = [-0.74, -0.42, 0.42, 0.74];
    else if (enemy.attack === 'CLOSING FANS') rays = [-0.63, -0.22, 0.22, 0.77];
    else if (boss) rays = [-0.5, 0, 0.5];
    for (const a of rays) {
      const from = enemy.radius + 8;
      const length = boss ? 175 : Math.hypot(W, H);
      strokePath(ctx, [[Math.cos(a) * from, Math.sin(a) * from], [Math.cos(a) * length, Math.sin(a) * length]], pink, boss ? 1.6 : 2.1);
    }
  }
  ctx.restore();
}

function paintEnemy(ctx, enemy) {
  const { x, y, angle, type, age } = enemy;
  const color = enemyInk[type] ?? ink.coral;
  if (age <= ENTRANCE_FRAMES) {
    const radius = enemy.radius + 17 - age * 0.28;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(age * Math.PI / 8) ** 2;
    for (let i = 0; i < 4; i++) {
      ring(ctx, x, y, radius, color, 2, i * TAU / 4 + 0.23, i * TAU / 4 + 0.85);
    }
    strokePath(ctx, [[x - 3, y], [x + 3, y]], color);
    strokePath(ctx, [[x, y - 3], [x, y + 3]], color);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  const locked = enemy.aimLocked && (type === 'lancer' || type === 'warden');
  ctx.rotate(type === 'prism' ? age * 0.015 : locked ? enemy.aimLock : angle);
  if (enemy.flash > 0) ring(ctx, 0, 0, enemy.radius + 4, '#fff4efc0', 2.4);
  if (type === 'warden') paintWarden(ctx, enemy);
  else if (type === 'lancer') paintLancer(ctx, age, enemy.aimLocked);
  else if (type === 'splitter') paintSplitter(ctx, age);
  else if (type === 'prism') paintPrism(ctx, age);
  else if (type === 'arc') paintArc(ctx);
  else paintDrone(ctx);
  ctx.restore();
}

function paintPickup(ctx, pickup) {
  const color = pickup.type === 'SHIELD' ? '#82f7f1' : pickup.type === 'LANCE' ? ink.violet : ink.gold;
  const bob = Math.sin(pickup.age * 0.08) * 3;
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);
  ring(ctx, 0, 0, 17, color, 2, pickup.age * 0.04, pickup.age * 0.04 + 2.2);
  ring(ctx, 0, 0, 17, color, 2, pickup.age * 0.04 + Math.PI, pickup.age * 0.04 + Math.PI + 2.2);
  const gem = [[0, -11], [11, 0], [0, 11], [-11, 0]];
  fillPath(ctx, gem, '#182436');
  strokePath(ctx, gem, color, 1.4, true);
  if (pickup.type === 'SHIELD') {
    strokePath(ctx, [[-5, -4], [0, -6], [5, -4], [4, 1], [0, 5], [-4, 1]], color, 2, true);
  } else if (pickup.type === 'LANCE') strokePath(ctx, [[-3, 5], [4, -5]], color, 3);
  else {
    for (const spread of [-4, 0, 4]) strokePath(ctx, [[-2, 0], [4, spread]], color, 1.8);
  }
  ctx.restore();
}

function paintShot(ctx, shot) {
  const length = shot.type === 'LANCE' ? 23 : 10;
  const unit = Math.hypot(shot.vx, shot.vy) || 1;
  const tail = [shot.x - shot.vx / unit * length, shot.y - shot.vy / unit * length];
  const tip = [shot.x, shot.y];
  strokePath(ctx, [tail, tip], shot.type === 'LANCE' ? '#a78aff79' : '#39f3ee70', shot.type === 'LANCE' ? 8 : 5);
  strokePath(ctx, [tail, tip], '#d4ffff', 2);
}

function paintBolt(ctx, bolt) {
  if (bolt.type === 'mine') {
    const fuse = Math.max(0, (bolt.fuse ?? 0) / 78);
    const pulse = 0.6 + Math.sin(bolt.age * (fuse < 0.28 ? 0.65 : 0.21)) * 0.4;
    dot(ctx, bolt.x, bolt.y, 14, '#ff736033');
    ring(ctx, bolt.x, bolt.y, 13, '#ff834e66');
    ring(ctx, bolt.x, bolt.y, 13, '#ffae5f', 2.5, -Math.PI / 2, TAU * (1 - fuse) - Math.PI / 2);
    fillPath(ctx, [[bolt.x - 7, bolt.y - 5], [bolt.x, bolt.y - 8], [bolt.x + 7, bolt.y - 5],
      [bolt.x + 7, bolt.y + 5], [bolt.x, bolt.y + 8], [bolt.x - 7, bolt.y + 5]], '#ff7156');
    dot(ctx, bolt.x, bolt.y, 2.9 + pulse * 2.3, '#ffedac');
    return;
  }
  const unit = Math.hypot(bolt.vx, bolt.vy) || 1;
  const size = Math.max(3, bolt.radius);
  const rail = bolt.type === 'rail';
  const shard = bolt.type === 'shard';
  const streak = rail ? 23 : shard ? 12 : 10;
  const tail = [bolt.x - bolt.vx / unit * streak, bolt.y - bolt.vy / unit * streak];
  if (bolt.type === 'orb') {
    dot(ctx, bolt.x, bolt.y, size + 4, '#ff526255');
    ring(ctx, bolt.x, bolt.y, size + 1.4, '#ff9479', 1.6);
  } else {
    const tip = [bolt.x, bolt.y];
    strokePath(ctx, [tail, tip], rail ? '#ff55bf75' : '#ff655972', rail ? 7 : 5);
    if (rail || shard) strokePath(ctx, [tail, tip], rail ? '#ff9dd6' : '#ffa37b', rail ? 2.6 : 1.4);
  }
  dot(ctx, bolt.x, bolt.y, size, rail ? '#ff75c9' : '#ff745d');
  dot(ctx, bolt.x, bolt.y, size * 0.58, '#fff2c3');
}

function paintPhaseWake(ctx, fx, t) {
  const { x, y, angle = 0 } = fx;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= 0.74;
  const reach = 19 + (1 - t) * 22;
  fillPath(ctx, [[8, -5], [-reach, -1.6], [-reach - 10, 0], [-reach, 1.6], [8, 5]], '#28d6ff5a');
  for (const side of [-1, 1]) {
    const spread = side * (7 + t * 7);
    strokePath(ctx, [[-reach, spread * 0.5], [-8, spread], [8, spread * 0.5]], '#77f9ff', 1.6);
    dot(ctx, -reach + 5 + t * 3, spread, 1.5, '#c9ffff');
  }
}

function paintRadialSpark(ctx, x, y, radius, angle, color) {
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  strokePath(ctx, [[x + dirX * radius * 0.64, y + dirY * radius * 0.64],
    [x + dirX * radius, y + dirY * radius]], color, 1.8);
}

function paintOverdrive(ctx, ship, frame, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  const pulse = (1 + Math.sin(frame * 0.24)) * 0.5;
  ctx.globalAlpha = time < 48 ? 0.55 + pulse * 0.45 : 0.86;
  for (const side of [-1, 1]) {
    fillPath(ctx, [[14, 18 * side], [2, 26 * side], [-17, 24 * side], [-5, 20 * side]], '#8affd578');
    strokePath(ctx, [[13, 18 * side], [2, 25 * side], [-12, 24 * side]], '#d0ffe6', 2.4);
    strokePath(ctx, [[-18, (24 + pulse * 3) * side], [-27, (23 + pulse * 4) * side]], '#ffd581', 2);
  }
  ctx.restore();
}

function paintEffect(ctx, fx) {
  const t = fx.age / fx.life;
  if (t >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t);
  const color = fx.color ?? (fx.type === 'burst' ? ink.coral : ink.gold);
  switch (fx.type) {
    case 'spark':
      ctx.fillStyle = color;
      ctx.fillRect(fx.x, fx.y, fx.radius ?? 2, fx.radius ?? 2);
      break;
    case 'burst':
    case 'hit': {
      const rad = 7 + t * ((fx.radius ?? 37) + 26);
      dot(ctx, fx.x, fx.y, rad, fx.type === 'hit' ? '#ff547226' : '#ffd46118');
      ring(ctx, fx.x, fx.y, rad, color, fx.type === 'hit' ? 3.5 : 2.5);
      ring(ctx, fx.x, fx.y, rad + 8, '#ff698b66', 1);
      for (let arm = 0; arm < 7; arm++) paintRadialSpark(ctx, fx.x, fx.y, rad + 13, arm * TAU / 7 + 0.25, color);
      if (t < 0.4) {
        fillPath(ctx, [[fx.x, fx.y - 19], [fx.x + 4, fx.y - 4], [fx.x + 19, fx.y],
          [fx.x + 4, fx.y + 4], [fx.x, fx.y + 19], [fx.x - 4, fx.y + 4],
          [fx.x - 19, fx.y], [fx.x - 4, fx.y - 4]], '#fff2c3');
      }
      break;
    }
    case 'cut': {
      const size = 11 + t * 15;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(-Math.PI / 5);
      ring(ctx, 0, 0, size, '#50ffdf94', 2);
      fillPath(ctx, [[-size * 1.65, 0], [-3, -3.5], [size * 1.65, 0], [3, 3.5]], '#92fff2');
      fillPath(ctx, [[0, -size * 0.85], [2.5, -2], [0, size * 0.85], [-2.5, 2]], '#f5fff2');
      break;
    }
    case 'dash':
      paintPhaseWake(ctx, fx, t);
      break;
    case 'graze': {
      const radius = 3 + (fx.radius ?? 11) * t;
      strokePath(ctx, [[fx.x, fx.y - radius], [fx.x + radius, fx.y],
        [fx.x, fx.y + radius], [fx.x - radius, fx.y]], '#ffe89a', 1.5, true);
      for (let i = 0; i < 3; i++) paintRadialSpark(ctx, fx.x, fx.y, radius + 6, i * TAU / 3 + t, color);
      break;
    }
    case 'overdrive': {
      const radius = 19 + t * ((fx.radius ?? 30) + 27);
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 - t * 0.35;
        ring(ctx, fx.x, fx.y, radius, i % 2 === 0 ? '#bbffe3' : '#ffe09a', 2.8, a + 0.09, a + 0.82);
        paintRadialSpark(ctx, fx.x, fx.y, radius + 13, a + 0.46, '#b7fff0');
      }
      break;
    }
    case 'nova': {
      const radius = Math.max(1, fx.radius);
      const disc = ctx.createRadialGradient(fx.x, fx.y, 0, fx.x, fx.y, radius);
      disc.addColorStop(0, '#6fe8ff26');
      disc.addColorStop(0.75, '#5e92fd08');
      disc.addColorStop(1, '#7dfdf447');
      dot(ctx, fx.x, fx.y, radius, disc);
      ring(ctx, fx.x, fx.y, radius + 8, '#52e6ff83', 1.3);
      ring(ctx, fx.x, fx.y, radius, '#36e5fc74', 11);
      ring(ctx, fx.x, fx.y, radius, '#d3fff5', 2.7);
      for (let i = 0; i < 8; i++) {
        const a = fx.age * 0.025 + i * TAU / 8;
        ring(ctx, fx.x, fx.y, Math.max(1, radius - 11), '#a2f7ffcc', 2.5, a, a + 0.2);
        paintRadialSpark(ctx, fx.x, fx.y, radius + 13, a + 0.36, '#76f0ff');
      }
      break;
    }
    case 'shield':
    case 'secondary':
    case 'shock': {
      const rad = 14 + t * ((fx.radius ?? 28) + 29);
      ring(ctx, fx.x, fx.y, rad, color, fx.type === 'shield' ? 3 : 2.2);
      for (let arm = 0; arm < 6; arm++) paintRadialSpark(ctx, fx.x, fx.y, rad + 8, arm * TAU / 6 + t, color);
      break;
    }
    case 'score':
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#101222b5';
      ctx.lineWidth = 3;
      ctx.fillStyle = color;
      ctx.strokeText(fx.label ?? '+' + fx.value, fx.x, fx.y - t * 13);
      ctx.fillText(fx.label ?? '+' + fx.value, fx.x, fx.y - t * 13);
      break;
  }
  ctx.restore();
}

export function paintArena(ctx, backdrop, state, aim) {
  ctx.drawImage(backdrop, 0, 0);
  for (const enemy of state.enemies) paintTargeting(ctx, enemy);
  for (const fx of state.effects) if (fx.type === 'dash' || fx.type === 'nova') paintEffect(ctx, fx);
  for (const enemy of state.enemies) paintEnemy(ctx, enemy);
  for (const pickup of state.pickups) paintPickup(ctx, pickup);
  for (const shot of state.shots) paintShot(ctx, shot);
  for (const bolt of state.bolts) paintBolt(ctx, bolt);
  for (const fx of state.effects) {
    if (fx.type === 'dash' || fx.type === 'nova' || (state.mode === 'draft' && fx.type === 'score')) continue;
    paintEffect(ctx, fx);
  }
  const ship = state.player;
  if (state.mode !== 'over') {
    if (state.overdrive > 0) paintOverdrive(ctx, ship, state.frame, state.overdrive);
    if (ship.invulnerable && !ship.dash) {
      ring(ctx, ship.x, ship.y, 20, '#75ebee88', 2, state.frame / 18, state.frame / 18 + 4.8);
    }
    if (state.shield > 0) {
      ring(ctx, ship.x, ship.y, 25, '#69dfed83', 1.2);
      for (let arc = 0; arc < state.shield; arc++) {
        const angle = state.frame / 26 + arc * Math.PI;
        ring(ctx, ship.x, ship.y, 25, '#91f9ff', 2.7, angle, angle + 1.25);
      }
    }
    paintShip(ctx, ship.x, ship.y, ship.angle, 1, ship.dash ? 17 : 0, state.frame, state.hull);
    if (ship.dash) {
      const direction = Math.atan2(ship.dashY, ship.dashX);
      ring(ctx, ship.x, ship.y, 25, '#abffff', 2.4, direction - 1.1, direction + 1.1);
      ring(ctx, ship.x, ship.y, 29, '#58f4f6a8', 1.1, direction - 0.9, direction + 0.9);
    }
  }
  if (aim && state.mode === 'playing') {
    const x = Math.max(8, Math.min(W - 8, aim.x));
    const y = Math.max(8, Math.min(H - 8, aim.y));
    ring(ctx, x, y, 7, '#90f9e8bb');
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      strokePath(ctx, [[x + Math.cos(a) * 5, y + Math.sin(a) * 5], [x + Math.cos(a) * 11, y + Math.sin(a) * 11]], '#90f9e8bb');
    }
  }
}
