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
  for (let i = 0; i < 143; i++) {
    const x = Math.floor(next() * W);
    const y = Math.floor(next() * H);
    const size = next() > 0.94 ? 2 : 1;
    ctx.fillStyle = ['#354a69', '#365e6b', '#576487', '#326c77'][i % 4];
    ctx.fillRect(x, y, size, size);
  }
}

export function makeArenaBackdrop() {
  const sheet = document.createElement('canvas');
  sheet.width = W;
  sheet.height = H;
  const ctx = sheet.getContext('2d');
  const field = ctx.createRadialGradient(320, 165, 14, 320, 173, 360);
  field.addColorStop(0, '#162747');
  field.addColorStop(0.52, '#11172f');
  field.addColorStop(1, '#080e1d');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, W, H);
  starField(ctx);

  ctx.beginPath();
  for (let x = 0.5; x < W; x += 20) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 16.5; y < H; y += 20) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.strokeStyle = '#7795c018';
  ctx.stroke();

  ctx.setLineDash([3, 7]);
  ring(ctx, 320, 176, 143, '#79b0c940');
  ring(ctx, 320, 176, 104, '#79b0c930');
  ctx.setLineDash([]);
  ring(ctx, 320, 176, 164, '#6dacc444');
  ring(ctx, 320, 176, 159, '#567caa38');
  ring(ctx, 320, 176, 78, '#54bcb847');
  for (let i = 0; i < 48; i++) {
    const a = i * TAU / 48;
    const from = i % 6 === 0 ? 147 : 154;
    const col = i % 6 === 0 ? '#79f3f266' : '#6589ad4f';
    strokePath(ctx, [[320 + Math.cos(a) * from, 176 + Math.sin(a) * from],
      [320 + Math.cos(a) * 158, 176 + Math.sin(a) * 158]], col);
  }

  fillPath(ctx, [[320, 119], [334, 162], [377, 176], [334, 190], [320, 233],
    [306, 190], [263, 176], [306, 162]], '#2d9eaa32');
  strokePath(ctx, [[320, 125], [331, 165], [371, 176], [331, 187], [320, 227],
    [309, 187], [269, 176], [309, 165]], '#7df5f567', 1, true);
  strokePath(ctx, [[320, 152], [344, 176], [320, 200], [296, 176]], '#79f3f25c', 1, true);
  dot(ctx, 320, 176, 3, '#85f2eb77');

  for (const [x, y, dirX, dirY] of [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]]) {
    fillPath(ctx, [[x, y], [x + 65 * dirX, y], [x + 41 * dirX, y + 9 * dirY],
      [x + 9 * dirX, y + 9 * dirY], [x + 9 * dirX, y + 29 * dirY], [x, y + 49 * dirY]], '#478bb633');
    strokePath(ctx, [[x + 51 * dirX, y + 6 * dirY], [x + 14 * dirX, y + 6 * dirY],
      [x + 6 * dirX, y + 14 * dirY], [x + 6 * dirX, y + 39 * dirY]], '#6aafcd77');
  }

  return sheet;
}

export function paintShip(ctx, x, y, angle, scale = 1, drive = 0, frame = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const plume = 22 + drive + Math.sin(frame * 0.64) * 3;
  fillPath(ctx, [[-9, -5], [-plume, 0], [-9, 5]], drive ? '#ff9b5066' : '#38e9fd55');
  fillPath(ctx, [[-10, -3], [-plume + 4, 0], [-10, 3]], drive ? '#ffd670' : '#78faff');
  fillPath(ctx, [[-12, -8], [-22, -6], [-26, 0], [-22, 6], [-12, 8]], '#146780');
  const silhouette = [[18, 0], [7, -5], [-7, -15], [-14, -15], [-10, -6], [-15, 0],
    [-10, 6], [-14, 15], [-7, 15], [7, 5]];
  fillPath(ctx, silhouette, '#167c92');
  fillPath(ctx, [[18, 0], [2, -4], [-9, -11], [-6, -4], [-11, 0], [-6, 4], [-9, 11], [2, 4]], '#62faf6');
  fillPath(ctx, [[16, 0], [2, -2], [-3, -5], [-6, 0], [-3, 5], [2, 2]], '#e9ffff');
  strokePath(ctx, silhouette, '#9bfaff', 1, true);
  fillPath(ctx, [[-12, -13], [-8, -13], [-2, -8], [-7, -10]], '#fff6c1');
  fillPath(ctx, [[-12, 13], [-8, 13], [-2, 8], [-7, 10]], '#fff6c1');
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

function paintWarden(ctx, age) {
  ring(ctx, 0, 0, 53, '#b3a0ff70', 1.3);
  for (let i = 0; i < 3; i++) {
    const angle = age * 0.013 + i * TAU / 3;
    ring(ctx, 0, 0, 55, '#ab83ff', 3, angle, angle + 0.42);
  }
  const shield = [[38, 0], [19, -28], [-19, -28], [-38, 0], [-19, 28], [19, 28]];
  fillPath(ctx, shield, '#332459');
  strokePath(ctx, shield, '#cab6ff', 2, true);
  for (const sign of [-1, 1]) {
    fillPath(ctx, [[31, 10 * sign], [25, 32 * sign], [9, 45 * sign], [-28, 34 * sign],
      [-43, 15 * sign], [-25, 11 * sign], [-9, 27 * sign]], '#5e3286');
    strokePath(ctx, [[31, 10 * sign], [25, 32 * sign], [9, 45 * sign], [-28, 34 * sign],
      [-43, 15 * sign]], '#db9dff', 2, false);
    strokePath(ctx, [[23, 19 * sign], [10, 35 * sign], [-19, 28 * sign]], '#ff6cb1', 3);
  }
  fillPath(ctx, [[29, 0], [10, -15], [-8, -16], [-23, 0], [-8, 16], [10, 15]], '#ea71cb');
  fillPath(ctx, [[25, 0], [0, -9], [-16, 0], [0, 9]], '#611d61');
  dot(ctx, 9, 0, 5.3 + 1.6 * Math.sin(age * 0.1), '#fff0fb');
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
  ctx.rotate(type === 'prism' ? age * 0.015 : angle);
  if (enemy.flash > 0) ctx.filter = 'brightness(1.65)';
  if (type === 'warden') paintWarden(ctx, age);
  else if (type === 'prism') paintPrism(ctx, age);
  else if (type === 'arc') paintArc(ctx);
  else paintDrone(ctx);
  ctx.restore();
}

function paintPickup(ctx, pickup) {
  const color = pickup.type === 'LANCE' ? ink.violet : ink.gold;
  const bob = Math.sin(pickup.age * 0.08) * 3;
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);
  ring(ctx, 0, 0, 17, color, 2, pickup.age * 0.04, pickup.age * 0.04 + 2.2);
  ring(ctx, 0, 0, 17, color, 2, pickup.age * 0.04 + Math.PI, pickup.age * 0.04 + Math.PI + 2.2);
  const gem = [[0, -11], [11, 0], [0, 11], [-11, 0]];
  fillPath(ctx, gem, '#182436');
  strokePath(ctx, gem, color, 1.4, true);
  if (pickup.type === 'LANCE') strokePath(ctx, [[-3, 5], [4, -5]], color, 3);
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
  const unit = Math.hypot(bolt.vx, bolt.vy) || 1;
  const size = Math.max(3, bolt.radius);
  const tail = [bolt.x - bolt.vx / unit * 10, bolt.y - bolt.vy / unit * 10];
  if (bolt.type === 'orb') {
    dot(ctx, bolt.x, bolt.y, size + 3, '#ff527b44');
    ring(ctx, bolt.x, bolt.y, size + 1, '#ff7596', 1.5);
  } else strokePath(ctx, [tail, [bolt.x, bolt.y]], '#f956735f', 5);
  dot(ctx, bolt.x, bolt.y, size, '#ff715d');
  dot(ctx, bolt.x, bolt.y, size * 0.52, '#fff2c3');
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
    case 'cut':
    case 'hit': {
      const rad = 4 + t * (fx.radius ?? 37);
      ring(ctx, fx.x, fx.y, rad, color, fx.type === 'hit' ? 3 : 2);
      if (fx.type !== 'cut') ring(ctx, fx.x, fx.y, rad + 8, '#ff698b66', 1);
      if (t < 0.4) {
        fillPath(ctx, [[fx.x, fx.y - 14], [fx.x + 3, fx.y - 3], [fx.x + 14, fx.y],
          [fx.x + 3, fx.y + 3], [fx.x, fx.y + 14], [fx.x - 3, fx.y + 3],
          [fx.x - 14, fx.y], [fx.x - 3, fx.y - 3]], '#fff2c3');
      }
      break;
    }
    case 'dash':
      paintShip(ctx, fx.x, fx.y, fx.angle ?? 0, 0.78, 13, fx.age);
      break;
    case 'nova':
      ring(ctx, fx.x, fx.y, fx.radius + 9, '#55eacc77', 1);
      ring(ctx, fx.x, fx.y, fx.radius, '#64f6e5', 8);
      ring(ctx, fx.x, fx.y, fx.radius, '#f3fff1', 2);
      for (let i = 0; i < 6; i++) {
        const a = fx.age * 0.03 + i * TAU / 6;
        ring(ctx, fx.x, fx.y, Math.max(1, fx.radius - 12), '#affeefbb', 2, a, a + 0.16);
      }
      break;
    case 'score':
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(fx.label ?? '+' + fx.value, fx.x, fx.y - t * 13);
      break;
  }
  ctx.restore();
}

export function paintArena(ctx, backdrop, state, aim) {
  ctx.drawImage(backdrop, 0, 0);
  for (const enemy of state.enemies) paintEnemy(ctx, enemy);
  for (const pickup of state.pickups) paintPickup(ctx, pickup);
  for (const shot of state.shots) paintShot(ctx, shot);
  for (const bolt of state.bolts) paintBolt(ctx, bolt);
  for (const fx of state.effects) paintEffect(ctx, fx);
  const ship = state.player;
  if (state.mode !== 'over') {
    if (ship.invulnerable && !ship.dash) {
      ring(ctx, ship.x, ship.y, 20, '#75ebee88', 2, state.frame / 18, state.frame / 18 + 4.8);
    }
    paintShip(ctx, ship.x, ship.y, ship.angle, 1, ship.dash ? 17 : 0, state.frame);
    if (ship.dash) ring(ctx, ship.x, ship.y, 24, '#ffcc65cc', 2, ship.angle - 1.05, ship.angle + 1.05);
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
