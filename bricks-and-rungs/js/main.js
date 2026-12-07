import { COURSES } from './levels.js';
import { createGame, step, loadLevel, snapshot, createBench, continueRun } from './sim.js';
import { drawGame, drawTitle, drawOverlay, drawEditor, VIEW_W, VIEW_H, BRUSHES } from './draw.js';
import * as audio from './audio.js';

const SAVE_KEY = 'bricks-and-rungs-v1';
const ATTRACT = 'RRRRRRRUUUUUUUUUURRRRLLLLDDDDDDDDDDRRRRRRRRRRRUUUUUUUUUUUUUUUUUU';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const held = new Set();
const edges = new Set();
const touchHeld = new Set();
const touchEdge = new Set();

let screen = 'title';
let paused = false;
let game = null;
let editor = null;
let pick = 0;
let unlocked = 1;
let best = 0;
let board = [];
let letters = ['N', 'I', 'M'];
let letterAt = 0;
let pendingRecord = false;
let markedClearLevel = -1;
let uiFrame = 0;
let fast = 1;
let last = performance.now();
let acc = 0;
let coarseOn = false;
let padCache = null;
let padWasStart = false;

let attract = null;
let attractPhase = 'warm';
let attractWarm = 0;
let attractPos = 0;
let attractSub = 0;
let attractHold = 0;

const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down',
  z: 'digL', x: 'digR',
  r: 'restart',
  Enter: 'enter',
  Escape: 'esc',
  m: 'mute',
  e: 'edit',
  p: 'play',
  ' ': 'space',
  Tab: 'tab',
  q: 'quit',
  Backspace: 'back',
  '[': 'brushPrev',
  ']': 'brushNext',
};

function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    best = Number(raw.best) || 0;
    unlocked = Math.max(1, Math.min(COURSES.length, Number(raw.unlocked) || 1));
    board = Array.isArray(raw.board) ? raw.board.filter((row) => row && typeof row.name === 'string').slice(0, 8) : [];
    if (raw.mute) audio.setMuted(true);
  } catch {
    best = 0;
    unlocked = 1;
    board = [];
  }
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      best,
      board: board.slice(0, 8),
      unlocked,
      mute: audio.muted(),
    }));
  } catch {
    /* private mode */
  }
}

function scriptInput(ch) {
  const input = { left: false, right: false, up: false, down: false, digL: false, digR: false };
  if (ch === 'L') input.left = true;
  else if (ch === 'R') input.right = true;
  else if (ch === 'U') input.up = true;
  else if (ch === 'D') input.down = true;
  else if (ch === 'Z') input.digL = true;
  else if (ch === 'X') input.digR = true;
  return input;
}

function resetAttract() {
  attract = createGame(0);
  attractPhase = 'warm';
  attractWarm = 0;
  attractPos = 0;
  attractSub = 0;
  attractHold = 0;
}

function stepAttract() {
  if (!attract) resetAttract();
  if (attract.status === 'clear' || attract.status === 'win' || attract.status === 'dead' || attract.status === 'over') {
    attractHold += 1;
    if (attractHold > 90) resetAttract();
    return;
  }
  if (attractPhase === 'warm') {
    step(attract, {});
    attractWarm += 1;
    if (attractWarm >= 40) attractPhase = 'run';
    return;
  }
  const ch = ATTRACT[attractPos];
  if (!ch) {
    step(attract, {});
    return;
  }
  step(attract, scriptInput(ch));
  attractSub += 1;
  if (attractSub >= 8) {
    attractSub = 0;
    attractPos += 1;
  }
}

function makeEditor() {
  const rows = Array.from({ length: 16 }, () => Array(28).fill('.'));
  for (let c = 0; c < 28; c++) {
    rows[0][c] = '=';
    rows[15][c] = '=';
  }
  for (let r = 1; r < 15; r++) {
    rows[r][0] = '=';
    rows[r][27] = '=';
  }
  for (let c = 2; c <= 20; c++) rows[12][c] = '#';
  rows[11][4] = '@';
  rows[11][9] = '$';
  rows[11][14] = '$';
  for (let r = 1; r <= 11; r++) rows[r][24] = 'H';
  rows[0][24] = '*';
  return { rows, c: 4, r: 11, brush: 1, note: '' };
}

function paint() {
  const ch = BRUSHES[editor.brush % BRUSHES.length];
  if ('@^P'.includes(ch)) {
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 28; c++) {
        const t = editor.rows[r][c];
        if (t === '@') editor.rows[r][c] = '.';
        else if (t === '^') editor.rows[r][c] = '-';
        else if (t === 'P') editor.rows[r][c] = 'H';
      }
    }
  }
  editor.rows[editor.r][editor.c] = ch;
  editor.note = '';
}

function playBench() {
  const def = {
    name: 'Bench',
    tip: 'Q returns to the bench.',
    rows: editor.rows.map((row) => row.join('')),
  };
  try {
    game = createBench(def);
  } catch {
    editor.note = 'NEED NIM, GLAZE, AND A MOUTH';
    return;
  }
  screen = 'play';
  paused = false;
  markedClearLevel = -1;
  audio.unlock();
  audio.startMusic();
}

function beginRun(index) {
  const i = Math.max(0, Math.min(COURSES.length - 1, index | 0));
  game = createGame(i, { lives: 5, score: 0 });
  screen = 'play';
  paused = false;
  markedClearLevel = -1;
  pendingRecord = false;
  audio.unlock();
  audio.startMusic();
}

function commitScore() {
  if (!game || game.bench) return;
  const name = letters.join('').toUpperCase().replace(/[^A-Z]/g, 'A').padEnd(3, 'A').slice(0, 3);
  board.push({ name, score: game.score | 0 });
  board.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  board = board.slice(0, 8);
  if (game.score > best) best = game.score;
  save();
}

function enterMark(kind) {
  if (screen === kind) return;
  screen = kind;
  paused = false;
  letters = ['N', 'I', 'M'];
  letterAt = 0;
  pendingRecord = true;
  audio.stopMusic();
}

function finishMark(next) {
  if (pendingRecord) {
    commitScore();
    pendingRecord = false;
  }
  if (next === 'continue' && game && !game.bench) {
    continueRun(game);
    screen = 'play';
    paused = false;
    audio.startMusic();
    return;
  }
  screen = 'title';
  paused = false;
  audio.stopMusic();
  resetAttract();
}

function observe() {
  if (!game) return;
  if (game.bench) {
    if (game.status === 'over' || game.status === 'benchdone' || game.status === 'win') {
      editor.note = game.status === 'benchdone' ? 'CLEARED' : 'BENCH OVER';
      screen = 'edit';
      paused = false;
      audio.stopMusic();
    }
    return;
  }
  if (game.score > best) {
    best = game.score;
    save();
  }
  if (game.status === 'clear' && markedClearLevel !== game.levelIndex) {
    markedClearLevel = game.levelIndex;
    unlocked = Math.max(unlocked, Math.min(COURSES.length, game.levelIndex + 2));
    save();
  } else if ((game.status === 'play' || game.status === 'intro') && markedClearLevel !== -1 && markedClearLevel !== game.levelIndex) {
    markedClearLevel = -1;
  }
  if (game.status === 'over') enterMark('over');
  else if (game.status === 'win') enterMark('win');
}

function cycleLetter(dir) {
  const cur = letters[letterAt].charCodeAt(0) - 65;
  letters[letterAt] = String.fromCharCode(((cur + dir + 26) % 26) + 65);
}

function handleEdges() {
  const tap = (name) => edges.has(name) || touchEdge.has(name);
  if (tap('mute')) {
    audio.setMuted(!audio.muted());
    save();
  }
  if (screen === 'title') {
    if (tap('left')) pick = Math.max(0, pick - 1);
    if (tap('right')) pick = Math.min(unlocked - 1, pick + 1);
    if (tap('enter') || tap('space') || tap('act')) beginRun(pick);
    if (tap('edit')) {
      if (!editor) editor = makeEditor();
      screen = 'edit';
      audio.stopMusic();
    }
  } else if (screen === 'edit') {
    if (tap('left')) editor.c = Math.max(0, editor.c - 1);
    if (tap('right')) editor.c = Math.min(27, editor.c + 1);
    if (tap('up')) editor.r = Math.max(0, editor.r - 1);
    if (tap('down')) editor.r = Math.min(15, editor.r + 1);
    if (tap('space') || tap('enter')) paint();
    if (tap('tab') || tap('brushNext')) editor.brush = (editor.brush + 1) % BRUSHES.length;
    if (tap('brushPrev')) editor.brush = (editor.brush + BRUSHES.length - 1) % BRUSHES.length;
    if (tap('digR')) editor.brush = (editor.brush + 1) % BRUSHES.length;
    if (tap('digL')) editor.brush = (editor.brush + BRUSHES.length - 1) % BRUSHES.length;
    if (tap('play') || tap('act')) playBench();
    if (tap('esc')) {
      screen = 'title';
      resetAttract();
    }
  } else if (screen === 'over' || screen === 'win') {
    if (tap('left')) letterAt = Math.max(0, letterAt - 1);
    if (tap('right')) letterAt = Math.min(2, letterAt + 1);
    if (tap('up')) cycleLetter(1);
    if (tap('down')) cycleLetter(-1);
    if (tap('back')) letterAt = Math.max(0, letterAt - 1);
    if (tap('enter') || tap('space') || tap('act')) finishMark(screen === 'over' ? 'continue' : 'title');
    if (tap('esc')) finishMark('title');
  } else if (screen === 'play') {
    if (tap('esc') || tap('act')) paused = !paused;
    if (tap('quit') && game?.bench) {
      screen = 'edit';
      paused = false;
      audio.stopMusic();
    }
  }
  edges.clear();
  touchEdge.clear();
}

function readPad() {
  if (padCache) return padCache;
  const out = {
    left: false, right: false, up: false, down: false,
    digL: false, digR: false, restart: false, start: false,
  };
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of pads) {
    if (!gp) continue;
    const ax = gp.axes[0] || 0;
    const ay = gp.axes[1] || 0;
    if (ax < -0.45 || gp.buttons[14]?.pressed) out.left = true;
    if (ax > 0.45 || gp.buttons[15]?.pressed) out.right = true;
    if (ay < -0.45 || gp.buttons[12]?.pressed) out.up = true;
    if (ay > 0.45 || gp.buttons[13]?.pressed) out.down = true;
    if (gp.buttons[2]?.pressed || gp.buttons[3]?.pressed) out.digL = true;
    if (gp.buttons[0]?.pressed || gp.buttons[1]?.pressed) out.digR = true;
    if (gp.buttons[4]?.pressed) out.restart = true;
    if (gp.buttons[9]?.pressed) out.start = true;
  }
  if (out.start && !padWasStart) edges.add('esc');
  padWasStart = out.start;
  padCache = out;
  return out;
}

function movement() {
  const pad = readPad();
  return {
    left: held.has('left') || touchHeld.has('left') || pad.left,
    right: held.has('right') || touchHeld.has('right') || pad.right,
    up: held.has('up') || touchHeld.has('up') || pad.up,
    down: held.has('down') || touchHeld.has('down') || pad.down,
    digL: held.has('digL') || touchHeld.has('digL') || pad.digL,
    digR: held.has('digR') || touchHeld.has('digR') || pad.digR,
    restart: held.has('restart') || touchHeld.has('retry') || pad.restart,
  };
}

function advance() {
  if (screen === 'title') stepAttract();
  else if (screen === 'play' && !paused && game) {
    const times = Math.max(1, fast | 0);
    for (let i = 0; i < times; i++) {
      if (screen !== 'play' || paused) break;
      step(game, movement());
      for (const ev of game.events) audio.play(ev);
      observe();
    }
  }
}

function drawFrame() {
  uiFrame += 1;
  ctx.imageSmoothingEnabled = false;
  if (screen === 'title') {
    drawTitle(ctx, attract, {
      course: pick,
      courseName: COURSES[pick] ? COURSES[pick].name : 'OPEN KILN',
      unlocked,
      best,
      frame: uiFrame,
      coarse: coarseOn,
      muted: audio.muted(),
    });
  } else if (screen === 'edit' && editor) {
    drawEditor(ctx, editor, uiFrame);
  } else if (game) {
    drawGame(ctx, game, { best, paused, muted: audio.muted() });
    if (screen === 'over' || screen === 'win') {
      drawOverlay(ctx, screen, {
        score: game.score,
        letters,
        letterAt,
        frame: uiFrame,
        board,
      });
    }
  }
  const act = document.getElementById('act');
  if (act) {
    if (screen === 'title') act.textContent = 'START';
    else if (screen === 'edit') act.textContent = 'PLAY';
    else if (screen === 'over' || screen === 'win') act.textContent = 'OK';
    else act.textContent = paused ? 'RESUME' : 'PAUSE';
  }
}

function pump(now) {
  const dt = Math.min(80, now - last);
  last = now;
  acc += dt;
  if (acc > 200) acc = 200;
  padCache = null;
  readPad();
  handleEdges();
  let guard = 0;
  while (acc >= 1000 / 60 && guard < 5) {
    acc -= 1000 / 60;
    guard += 1;
    advance();
  }
  drawFrame();
  requestAnimationFrame(pump);
}

function layout() {
  coarseOn = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 800;
  document.body.classList.toggle('coarse', coarseOn);
  const touch = document.getElementById('touch');
  const touchH = coarseOn && touch ? touch.offsetHeight + 12 : 0;
  const availW = Math.max(160, window.innerWidth - 12);
  const availH = Math.max(160, window.innerHeight - touchH - 12);
  let scale = Math.min(availW / VIEW_W, availH / VIEW_H);
  if (scale >= 1) scale = Math.floor(scale);
  scale = Math.max(0.45, scale);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

function cellFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  const c = Math.floor(x / 16);
  const r = Math.floor(y / 16);
  if (c < 0 || r < 0 || c >= 28 || r >= 16) return null;
  return { c, r };
}

function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    audio.unlock();
    const raw = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((screen === 'over' || screen === 'win') && /^[a-z]$/.test(raw)) {
      letters[letterAt] = raw.toUpperCase();
      if (letterAt < 2) letterAt += 1;
      e.preventDefault();
      return;
    }
    const k = KEYS[raw];
    if (!k) return;
    held.add(k);
    edges.add(k);
    if (k === 'left' || k === 'right' || k === 'up' || k === 'down' || k === 'space' || k === 'tab' || k === 'enter') {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    const raw = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const k = KEYS[raw];
    if (k) held.delete(k);
  });
  window.addEventListener('blur', () => {
    held.clear();
    touchHeld.clear();
  });
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    canvas.focus();
    if (screen !== 'edit' || !editor) return;
    const cell = cellFromEvent(e);
    if (!cell) return;
    editor.c = cell.c;
    editor.r = cell.r;
    paint();
  });
  for (const btn of document.querySelectorAll('#touch button')) {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch { /* already gone */ }
      touchHeld.add(k);
      touchEdge.add(k);
      audio.unlock();
    });
    const release = () => touchHeld.delete(k);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  }
  window.addEventListener('resize', layout);
}

window.__kiln = {
  start(i = 0) { beginRun(i); },
  goto(i = 0) {
    const n = Math.max(0, Math.min(COURSES.length - 1, i | 0));
    if (!game || screen === 'title' || screen === 'edit' || screen === 'over' || screen === 'win') beginRun(n);
    game.bench = false;
    game.custom = null;
    game.levelIndex = n;
    loadLevel(game);
    while (game.status === 'intro') step(game, {});
    screen = 'play';
    paused = false;
  },
  dump() { return game ? snapshot(game) : null; },
  mode() {
    return { screen, paused, course: pick, muted: audio.muted(), unlocked, best, level: game ? game.levelIndex : pick };
  },
  tap(input, n = 1) {
    if (!game) return null;
    for (let i = 0; i < n; i++) {
      step(game, input || {});
      observe();
      if (screen !== 'play') break;
    }
    return snapshot(game);
  },
  get fast() { return fast; },
  set fast(v) { fast = Math.max(1, v | 0); },
};
window.__ready = true;

loadSave();
resetAttract();
bindInput();
layout();
requestAnimationFrame(pump);
