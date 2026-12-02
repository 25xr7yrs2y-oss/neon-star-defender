import { createGame, ENTRANCE_FRAMES, startRun, stepGame, STEP } from './simulation.js';
import { createAudio } from './audio.js';
import { createCabinet, FIELD, HEIGHT, RESTART, START, WIDTH } from './cabinet.js';

const canvas = document.querySelector('#flight-deck');
const status = document.querySelector('#flight-status');
const paint = createCabinet(canvas);
const state = createGame();
const audio = createAudio();
const replayMode = new URLSearchParams(window.location.search).get('replay') === '1';
const keys = new Set();
const gameKeys = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyP', 'KeyM', 'Escape', 'Enter',
]);

const bestKey = 'neon-star-defender.best';
let best = 0;
try {
  if (!replayMode) best = Number(localStorage.getItem(bestKey)) || 0;
} catch {
  // Arcade play also works with storage disabled.
}

let aim = null;
let pointerFire = false;
let dash = false;
let nova = false;
let paused = false;
let muted = false;
let previousTime = null;
let accumulator = 0;

function render() {
  paint(state, { aim, best: Math.max(best, state.score), muted, paused });
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * density));
  const height = Math.max(1, Math.round(rect.height * density));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  render();
}

function clearInput(keepAim = false) {
  keys.clear();
  dash = false;
  nova = false;
  pointerFire = false;
  if (!keepAim) aim = null;
}

function launch() {
  clearInput();
  startRun(state);
  paused = false;
  accumulator = 0;
  status.textContent = 'Wave ' + state.wave + '. ' + state.lives + ' lives.';
  if (!replayMode) audio.play('start');
  render();
}

function togglePause(next = !paused) {
  if (state.mode !== 'playing') return;
  paused = next;
  clearInput(true);
  accumulator = 0;
  status.textContent = paused ? 'Paused.' : 'Resumed.';
  render();
}

function direction(primary, alternate) {
  return Number(keys.has(primary) || keys.has(alternate));
}

function nearestThreat() {
  let target = null;
  let distance = Infinity;
  for (const enemy of state.enemies) {
    if (enemy.age <= ENTRANCE_FRAMES) continue;
    const d = (enemy.x - state.player.x) ** 2 + (enemy.y - state.player.y) ** 2;
    if (d >= distance) continue;
    distance = d;
    target = enemy;
  }
  return target;
}

function readInput() {
  const dx = direction('KeyD', 'ArrowRight') - direction('KeyA', 'ArrowLeft');
  const dy = direction('KeyS', 'ArrowDown') - direction('KeyW', 'ArrowUp');
  const target = aim ?? nearestThreat();
  const input = {
    dx, dy, fire: pointerFire || keys.has('Space'),
    aimX: target?.x ?? state.player.x + Math.cos(state.player.angle) * 50,
    aimY: target?.y ?? state.player.y + Math.sin(state.player.angle) * 50,
    dash, nova,
  };
  dash = false;
  nova = false;
  return input;
}

function advance(input) {
  if (paused || state.mode !== 'playing') return;
  const wave = state.wave;
  const lives = state.lives;
  stepGame(state, input);
  if (!replayMode) {
    for (const event of state.events) audio.play(event);
  }
  if (state.mode === 'over') {
    if (state.score > best) {
      best = state.score;
      try {
        if (!replayMode) localStorage.setItem(bestKey, String(best));
      } catch {
        // The current cabinet keeps its best even when storage is unavailable.
      }
    }
    clearInput();
    status.textContent = 'Game over. Final score ' + state.score + '. ' + state.lastHit + '. Enter to restart.';
  } else if (lives !== state.lives) {
    status.textContent = state.lastHit + '. ' + state.lives + ' lives remaining.';
  } else if (wave !== state.wave) {
    status.textContent = 'Wave ' + state.wave + '.';
  }
}

function animate(time) {
  const elapsed = previousTime === null ? 0 : Math.min(0.1, (time - previousTime) / 1000);
  previousTime = time;
  if (!paused && state.mode === 'playing') {
    accumulator += elapsed;
    while (accumulator >= STEP && state.mode === 'playing') {
      advance(readInput());
      accumulator -= STEP;
    }
    render();
  }
  requestAnimationFrame(animate);
}

function stagePoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height,
  };
}

function inside(point, area) {
  return point.x >= area.x && point.x <= area.x + area.w &&
    point.y >= area.y && point.y <= area.y + area.h;
}

window.addEventListener('keydown', (event) => {
  if (!gameKeys.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  audio.unlock();
  if (!event.repeat) {
    if (event.code === 'KeyM') {
      muted = audio.toggleMute();
      render();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      togglePause();
    } else if (event.code === 'Enter') {
      if (paused) togglePause(false);
      else if (state.mode !== 'playing') launch();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      dash = true;
    } else if (event.code === 'KeyE') {
      nova = true;
    }
  }
  keys.add(event.code);
});

window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  if (!replayMode && state.mode === 'playing') togglePause(true);
  else clearInput();
});
document.addEventListener('visibilitychange', () => {
  if (!replayMode && document.hidden && state.mode === 'playing') togglePause(true);
});

canvas.addEventListener('pointermove', (event) => {
  const point = stagePoint(event);
  const action = state.mode === 'title' ? START : state.mode === 'over' ? RESTART : null;
  canvas.style.cursor = action && inside(point, action) ? 'pointer' :
    state.mode === 'playing' && !paused && inside(point, FIELD) ? 'none' : 'default';
  if (state.mode === 'playing' && inside(point, FIELD)) aim = { x: point.x - FIELD.x, y: point.y - FIELD.y };
});

canvas.addEventListener('pointerdown', (event) => {
  const point = stagePoint(event);
  canvas.focus({ preventScroll: true });
  audio.unlock();
  if (event.button === 0 && state.mode === 'title' && inside(point, START)) {
    launch();
  } else if (event.button === 0 && state.mode === 'over' && inside(point, RESTART)) {
    launch();
  } else if (state.mode === 'playing' && !paused && inside(point, FIELD)) {
    aim = { x: point.x - FIELD.x, y: point.y - FIELD.y };
    if (event.button === 0) pointerFire = true;
    if (event.button === 2) dash = true;
  }
});

window.addEventListener('pointerup', (event) => {
  if (event.button === 0) pointerFire = false;
});
window.addEventListener('pointercancel', () => { pointerFire = false; });
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

new ResizeObserver(resize).observe(canvas);
resize();

// Browser capture can replay normal pilot inputs one simulation tick at a time.
if (replayMode) {
  window.arcadeReplay = Object.freeze({
    start: launch,
    step(input = {}, frames = 1) {
      if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) aim = { x: input.aimX, y: input.aimY };
      for (let i = 0; i < frames; i++) {
        advance(i === 0 ? input : { ...input, dash: false, nova: false });
      }
    },
    read: () => structuredClone(state),
    draw: render,
  });
} else {
  requestAnimationFrame(animate);
}
