import { ARENA_HEIGHT, ARENA_WIDTH, chooseUpgrade, createGame, ENTRANCE_FRAMES, LOADOUTS, startRun, stepGame, STEP } from './simulation.js';
import { createAudio } from './audio.js';
import { createCabinet, FIELD } from './cabinet.js';
import { HEIGHT, WIDTH } from './display.js';
import { HANGAR, LOADOUT_CARDS, RESTART, START } from './screens.js';
import { DRAFT_CARDS } from './draft.js';

const canvas = document.querySelector('#flight-deck');
const status = document.querySelector('#flight-status');
const paint = createCabinet(canvas);
const state = createGame();
const audio = createAudio();
const replayMode = new URLSearchParams(window.location.search).get('replay') === '1';
const keys = new Set();
const gameKeys = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyQ', 'KeyP', 'KeyM', 'KeyL', 'Escape', 'Enter',
  'Digit1', 'Digit2', 'Digit3',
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
let secondary = false;
let paused = false;
let muted = false;
let selected = 0;
let draftSelected = 0;
let previousTime = null;
let accumulator = 0;

function render() {
  paint(state, { aim, best: Math.max(best, state.score), muted, paused, selected, draftSelected });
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
  secondary = false;
  pointerFire = false;
  if (!keepAim) aim = null;
}

function selectLoadout(index) {
  selected = (index + LOADOUTS.length) % LOADOUTS.length;
  const loadout = LOADOUTS[selected];
  status.textContent = loadout.hull + ' with ' + loadout.name + ' selected. ' + loadout.passive + '. ' + loadout.secondary;
  if (!replayMode) audio.play('select');
  render();
}

function showHangar() {
  state.mode = 'title';
  selectLoadout(selected);
}

function launch(loadoutId = LOADOUTS[selected].id) {
  clearInput();
  const index = LOADOUTS.findIndex((item) => item.id === loadoutId);
  if (index !== -1) selected = index;
  startRun(state, LOADOUTS[selected].id);
  paused = false;
  accumulator = 0;
  status.textContent = 'Wave ' + state.wave + '. ' + state.lives + ' lives.';
  if (!replayMode) audio.play('start');
  render();
}

function selectDraftCard(index) {
  const count = state.draft.options.length;
  draftSelected = (index + count) % count;
  const card = state.draft.options[draftSelected];
  status.textContent = card.name + '. ' + card.description + ' Press Enter to confirm.';
  if (!replayMode) audio.play('select');
  render();
}

function chooseDraft(id = state.draft?.options[draftSelected]?.id) {
  if (state.mode !== 'draft' || !chooseUpgrade(state, id)) return false;
  clearInput(true);
  accumulator = 0;
  status.textContent = 'Upgrade equipped.';
  if (!replayMode) audio.play('upgrade');
  render();
  return true;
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
    dash, nova, secondary,
  };
  dash = false;
  nova = false;
  secondary = false;
  return input;
}

function advance(input) {
  if (paused || state.mode !== 'playing') return;
  const wave = state.wave;
  const lives = state.lives;
  stepGame(state, input);
  if (!replayMode) {
    for (const event of new Set(state.events)) audio.play(event);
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
    const result = state.outcome === 'clear' ? 'Mission clear.' : 'Game over. ' + state.lastHit + '.';
    status.textContent = result + ' Final score ' + state.score + '. Enter to restart.';
  } else if (state.mode === 'draft') {
    clearInput(true);
    draftSelected = 0;
    status.textContent = 'Wave ' + wave + ' cleared. Upgrade draft. ' +
      state.draft.options.map((card, index) => (index + 1) + ', ' + card.name + '. ' + card.description).join(' ');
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

function worldPoint(point) {
  return {
    x: (point.x - FIELD.x) * ARENA_WIDTH / FIELD.w,
    y: (point.y - FIELD.y) * ARENA_HEIGHT / FIELD.h,
  };
}

function handleHangarKey(code) {
  if (code === 'ArrowUp' || code === 'KeyW') selectLoadout(selected - 1);
  else if (code === 'ArrowDown' || code === 'KeyS') selectLoadout(selected + 1);
  else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') selectLoadout(Number(code.at(-1)) - 1);
}

function handleDraftKey(code) {
  if (code === 'ArrowLeft' || code === 'KeyA') selectDraftCard(draftSelected - 1);
  else if (code === 'ArrowRight' || code === 'KeyD') selectDraftCard(draftSelected + 1);
  else if (code === 'Enter') chooseDraft();
  else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    chooseDraft(state.draft.options[Number(code.at(-1)) - 1]?.id);
  }
}

window.addEventListener('keydown', (event) => {
  if (!gameKeys.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  audio.unlock();
  if (!event.repeat) {
    if (event.code === 'KeyM') {
      muted = audio.toggleMute();
      render();
    } else if (state.mode === 'draft') {
      handleDraftKey(event.code);
    } else if (state.mode === 'over' && (event.code === 'KeyL' || event.code === 'Escape')) {
      showHangar();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      togglePause();
    } else if (event.code === 'Enter') {
      if (paused) togglePause(false);
      else if (state.mode !== 'playing') launch();
    } else if (state.mode === 'title') {
      handleHangarKey(event.code);
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      dash = true;
    } else if (event.code === 'KeyE') {
      nova = true;
    } else if (event.code === 'KeyQ') {
      secondary = true;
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
  const actions = state.mode === 'title' ? [START, ...LOADOUT_CARDS] :
    state.mode === 'over' ? [RESTART, HANGAR] : state.mode === 'draft' ? DRAFT_CARDS : [];
  canvas.style.cursor = actions.some((action) => inside(point, action)) ? 'pointer' :
    state.mode === 'playing' && !paused && inside(point, FIELD) ? 'none' : 'default';
  if (state.mode === 'playing' && inside(point, FIELD)) aim = worldPoint(point);
});

canvas.addEventListener('pointerdown', (event) => {
  const point = stagePoint(event);
  canvas.focus({ preventScroll: true });
  audio.unlock();
  if (event.button === 0 && state.mode === 'title') {
    if (inside(point, START)) launch();
    const index = LOADOUT_CARDS.findIndex((area) => inside(point, area));
    if (index !== -1) selectLoadout(index);
  } else if (event.button === 0 && state.mode === 'over') {
    if (inside(point, RESTART)) launch();
    else if (inside(point, HANGAR)) showHangar();
  } else if (event.button === 0 && state.mode === 'draft') {
    const index = DRAFT_CARDS.findIndex((area) => inside(point, area));
    if (index !== -1) chooseDraft(state.draft.options[index].id);
  } else if (state.mode === 'playing' && !paused && inside(point, FIELD)) {
    aim = worldPoint(point);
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
    select(loadoutId) {
      if (state.mode !== 'title') return;
      const index = LOADOUTS.findIndex((item) => item.id === loadoutId);
      if (index !== -1) selectLoadout(index);
    },
    choose: chooseDraft,
    step(input = {}, frames = 1) {
      if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) aim = { x: input.aimX, y: input.aimY };
      for (let i = 0; i < frames; i++) {
        advance(i === 0 ? input : { ...input, dash: false, nova: false, secondary: false });
      }
    },
    read: () => structuredClone(state),
    draw: render,
  });
} else {
  requestAnimationFrame(animate);
}
