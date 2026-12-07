// Bricks and Rungs simulation. Grid puzzle: dig clay, climb, rope, trap wardens, take every glaze, leave by the fire ladder.
import { COLS, ROWS, COURSES, parseCourse } from './levels.js';

export { COLS, ROWS, COURSES };

export const T = 16;
export const WORLD_W = COLS * T;
export const WORLD_H = ROWS * T;

export const HOLE_LIFE = 480;
export const CLIMB_START = 240;
export const CLIMB_DUR = 32;
export const PLAYER_SPEED = 2;
export const GUARD_SPEED = 1;

const SOLID = new Set(['clay', 'rock']);

export function createGame(levelIndex = 0, carried = {}) {
  const game = {
    levelIndex,
    score: carried.score || 0,
    lives: carried.lives ?? 5,
    deaths: carried.deaths || 0,
    runDeaths: carried.runDeaths || 0,
    status: 'intro',
    intro: 40,
    deadT: 0,
    clearT: 0,
    reason: '',
    frame: 0,
    events: [],
    particles: [],
    popups: [],
    shake: 0,
    bonus: null,
    exitOpen: false,
    exitAnnounced: false,
    traps: 0,
    buries: 0,
    timer: 0,
    holes: [],
    coins: [],
    guards: [],
    player: null,
    grid: null,
    name: '',
    tip: '',
  };
  loadLevel(game);
  return game;
}

export function loadLevel(game) {
  const def = game.custom || COURSES[game.levelIndex];
  const parsed = parseCourse(def);
  game.grid = parsed.grid.map((row) => row.slice());
  game.name = def.name;
  game.tip = def.tip || '';
  game.holes = [];
  game.exitOpen = false;
  game.exitAnnounced = false;
  game.traps = 0;
  game.buries = 0;
  game.timer = 0;
  game.bonus = null;
  game.particles = [];
  game.popups = [];
  game.shake = 0;
  game.status = 'intro';
  game.intro = 36;
  game.deadT = 0;
  game.clearT = 0;
  game.player = actor('player', parsed.player.c, parsed.player.r);
  game.player.mercy = 28;
  settleSpawn(game, game.player);
  game.guards = parsed.guards.map((g, i) => {
    const e = actor('guard', g.c, g.r);
    e.i = i;
    e.pocket = g.pocket;
    settleSpawn(game, e);
    return e;
  });
  game.coins = parsed.coins.map((c, i) => ({
    id: i,
    c: c.c,
    r: c.r,
    x: c.c * T,
    y: c.r * T,
    w: T,
    h: T,
    alive: true,
    stolen: false,
    ignore: 0,
  }));
  for (const g of game.guards) {
    if (g.pocket) g.holdCoin = true;
    else takeCoin(game, g, true);
  }
  game.events = [];
}

function settleSpawn(game, e) {
  const t = tile(game, Math.floor(e.x / T), Math.floor(e.y / T));
  if (t === 'ladder') e.mode = 'climb';
  if (t === 'rope') e.mode = 'hang';
}

function actor(kind, c, r) {
  return {
    kind,
    i: 0,
    x: c * T,
    y: r * T,
    w: T,
    h: T,
    vy: 0,
    face: kind === 'guard' ? -1 : 1,
    mode: 'ground',
    digT: 0,
    digDir: 0,
    digC: 0,
    digR: 0,
    wasDigL: false,
    wasDigR: false,
    holdCoin: false,
    pitT: 0,
    pitC: 0,
    pitR: 0,
    climbT: 0,
    mercy: 0,
    hangGrace: 0,
    anim: 0,
    stuck: 0,
    respawn: 0,
    desire: null,
  };
}

function key(c, r) {
  return r * COLS + c;
}

export function inb(c, r) {
  return c >= 0 && r >= 0 && c < COLS && r < ROWS;
}

export function isHole(game, c, r) {
  return game.holes.some((h) => h.c === c && h.r === r);
}

export function tile(game, c, r) {
  if (!inb(c, r)) return r < 0 ? 'empty' : 'rock';
  if (isHole(game, c, r)) return 'empty';
  const t = game.grid[r][c];
  if (t === 'exit') return game.exitOpen ? 'ladder' : 'empty';
  return t;
}

function pitGuard(game, c, r) {
  return game.guards.find((g) => g.mode === 'pit' && g.pitC === c && g.pitR === r);
}

function solidAt(game, px, py) {
  if (py >= WORLD_H) return true;
  if (px < 0 || px >= WORLD_W) return true;
  if (py < 0) return false;
  const c = Math.floor(px / T);
  const r = Math.floor(py / T);
  if (isHole(game, c, r)) return !!pitGuard(game, c, r);
  const t = tile(game, c, r);
  return SOLID.has(t);
}

function blockedBox(game, x, y, w, h, exitOpen) {
  if (x < 0 || x + w > WORLD_W) return true;
  if (y + h > WORLD_H) return true;
  if (y < 0 && !exitOpen) return true;
  const xs = [x + 1, x + w - 2];
  const ys = [y + 1, y + Math.floor(h / 2), y + h - 1];
  for (const px of xs) {
    for (const py of ys) {
      if (py < 0) continue;
      if (solidAt(game, px, py)) return true;
    }
  }
  return false;
}

function isGrounded(game, e) {
  const feet = e.y + e.h;
  return solidAt(game, e.x + 2, feet + 0.01) || solidAt(game, e.x + e.w - 3, feet + 0.01);
}

function centerCell(e) {
  return {
    c: Math.max(0, Math.min(COLS - 1, Math.floor((e.x + e.w / 2) / T))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((e.y + e.h / 2) / T))),
  };
}

function moveX(game, e, dx) {
  const step = Math.sign(dx);
  let left = Math.abs(dx);
  while (left > 0) {
    const nx = e.x + step;
    if (blockedBox(game, nx, e.y, e.w, e.h, game.exitOpen)) break;
    e.x = nx;
    left--;
  }
}

function moveY(game, e, dy) {
  const step = Math.sign(dy);
  let left = Math.abs(dy);
  while (left > 0) {
    const ny = e.y + step;
    if (blockedBox(game, e.x, ny, e.w, e.h, game.exitOpen)) {
      if (step > 0) {
        e.vy = 0;
        e.landed = true;
      }
      break;
    }
    e.y = ny;
    left--;
  }
}

function countsAsFloor(game, c, r) {
  if (r >= ROWS) return true;
  if (!inb(c, r)) return false;
  if (isHole(game, c, r)) return true;
  const t = game.grid[r][c];
  return t === 'clay' || t === 'rock';
}

function occupiable(game, c, r) {
  if (!inb(c, r)) return false;
  if (isHole(game, c, r)) return false;
  const t = tile(game, c, r);
  if (t === 'clay' || t === 'rock') return false;
  if (t === 'crust') return false;
  if (t === 'ladder' || t === 'rope') return true;
  return countsAsFloor(game, c, r + 1);
}

function neighbors(game, c, r) {
  const out = [];
  const add = (c2, r2, cost) => {
    if (occupiable(game, c2, r2)) out.push({ c: c2, r: r2, cost });
  };
  add(c - 1, r, 1);
  add(c + 1, r, 1);
  const t = tile(game, c, r);
  if (t === 'ladder') {
    add(c, r - 1, 1);
    add(c, r + 1, 1);
  }
  const dropTo = (c2) => {
    if (!inb(c2, r)) return;
    if (occupiable(game, c2, r)) return;
    const side = tile(game, c2, r);
    if (side === 'clay' || side === 'rock' || side === 'crust') return;
    if (isHole(game, c2, r)) return;
    for (let rr = r + 1; rr < ROWS; rr++) {
      if (isHole(game, c2, rr)) return;
      const bt = tile(game, c2, rr);
      if (bt === 'clay' || bt === 'rock' || bt === 'crust') return;
      if (occupiable(game, c2, rr)) {
        out.push({ c: c2, r: rr, cost: rr - r });
        return;
      }
    }
  };
  dropTo(c - 1);
  dropTo(c + 1);
  if (t === 'rope') {
    for (let rr = r + 1; rr < ROWS; rr++) {
      if (isHole(game, c, rr)) return out;
      const bt = tile(game, c, rr);
      if (bt === 'clay' || bt === 'rock' || bt === 'crust') break;
      if (occupiable(game, c, rr)) {
        out.push({ c, r: rr, cost: rr - r });
        break;
      }
    }
  }
  return out;
}

function goalCell(game, e) {
  const cell = centerCell(e);
  if (occupiable(game, cell.c, cell.r)) return cell;
  for (let rad = 1; rad < 18; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
        const c = cell.c + dc;
        const r = cell.r + dr;
        if (occupiable(game, c, r)) return { c, r };
      }
    }
  }
  return cell;
}

function firstStep(game, start, goal) {
  if (start.c === goal.c && start.r === goal.r) return null;
  const dist = new Map();
  const prev = new Map();
  const sk = key(start.c, start.r);
  dist.set(sk, 0);
  const heap = [{ c: start.c, r: start.r, d: 0 }];
  const gk = key(goal.c, goal.r);
  while (heap.length) {
    heap.sort((a, b) => a.d - b.d);
    const cur = heap.shift();
    const ck = key(cur.c, cur.r);
    if (cur.d !== dist.get(ck)) continue;
    if (ck === gk) break;
    for (const nb of neighbors(game, cur.c, cur.r)) {
      const nd = cur.d + nb.cost;
      const nk = key(nb.c, nb.r);
      if (nd < (dist.get(nk) ?? 1e9)) {
        dist.set(nk, nd);
        prev.set(nk, { c: cur.c, r: cur.r });
        heap.push({ c: nb.c, r: nb.r, d: nd });
      }
    }
  }
  if (!dist.has(gk)) return null;
  let c = goal.c;
  let r = goal.r;
  for (let n = 0; n < 600; n++) {
    const p = prev.get(key(c, r));
    if (!p) return null;
    if (p.c === start.c && p.r === start.r) return { c, r };
    c = p.c;
    r = p.r;
  }
  return null;
}

function aiInput(game, g) {
  if (g.mode === 'fall') return { left: g.face < 0, right: g.face > 0 };
  if (g.mode === 'dig' || g.mode === 'pit' || g.mode === 'climbout') return {};
  const start = centerCell(g);
  if (!occupiable(game, start.c, start.r)) {
    return { left: g.face < 0, right: g.face > 0 };
  }
  const goal = goalCell(game, game.player);
  const step = firstStep(game, start, goal);
  g.desire = step;
  if (!step) {
    g.stuck++;
    if (g.holdCoin && g.stuck > 700) dropHeld(game, g);
    const pace = Math.floor(game.frame / 36 + g.i) % 2 === 0;
    return pace ? { left: true } : { right: true };
  }
  g.stuck = 0;
  if (step.c < start.c) return { left: true };
  if (step.c > start.c) return { right: true };
  if (step.r < start.r) return { up: true };
  if (step.r > start.r) return { down: true };
  return {};
}

function dropHeld(game, g) {
  if (!g.holdCoin) return;
  g.holdCoin = false;
  const cell = centerCell(g);
  spawnCoin(game, cell.c, cell.r, true);
  game.events.push('drop');
}

function spawnCoin(game, c, r, stolen) {
  let rr = r;
  let cc = c;
  if (!inb(cc, rr) || SOLID.has(tile(game, cc, rr)) || tile(game, cc, rr) === 'crust') {
    rr = Math.max(0, r - 1);
  }
  game.coins.push({
    id: game.frame + game.coins.length + 20,
    c: cc,
    r: rr,
    x: cc * T,
    y: rr * T,
    w: T,
    h: T,
    alive: true,
    stolen: !!stolen,
    ignore: 130,
  });
}

function takeCoin(game, e, initial) {
  if (e.kind === 'guard' && e.holdCoin) return;
  for (const coin of game.coins) {
    if (!coin.alive) continue;
    if (e.kind === 'guard' && coin.ignore > 0) continue;
    if (!overlap(e, coin, 4)) continue;
    coin.alive = false;
    if (e.kind === 'player') {
      const pts = coin.stolen ? 500 : 250;
      addScore(game, pts);
      game.popups.push({ text: `+${pts}`, x: coin.x, y: coin.y, t: 42 });
      game.events.push(coin.stolen ? 'coinBig' : 'coin');
      burst(game, coin.x + 8, coin.y + 8, '#ffd56a', 8);
    } else {
      e.holdCoin = true;
      if (!initial) game.events.push('pocket');
    }
    return;
  }
}

function overlap(a, b, pad = 0) {
  return a.x + pad < b.x + b.w - pad
    && a.x + a.w - pad > b.x + pad
    && a.y + pad < b.y + b.h - pad
    && a.y + a.h - pad > b.y + pad;
}

function addScore(game, n) {
  const before = Math.floor(game.score / 20000);
  game.score += n;
  const after = Math.floor(game.score / 20000);
  if (after > before && game.lives < 9) {
    game.lives++;
    game.events.push('life');
    game.popups.push({ text: 'LIFE', x: game.player.x, y: game.player.y - 8, t: 50 });
  }
}

function burst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * (0.6 + (i % 3) * 0.35),
      vy: Math.sin(a) * (0.6 + (i % 3) * 0.25) - 0.4,
      t: 18 + (i % 5) * 2,
      color,
    });
  }
}

function tryDig(game, e, dir) {
  if (e.mode !== 'ground' && e.mode !== 'climb' && e.mode !== 'hang') return false;
  const aligned = Math.abs(e.y - Math.round(e.y / T) * T);
  if (aligned > 2) return false;
  const bodyR = Math.round(e.y / T);
  const centerC = Math.floor((e.x + e.w / 2) / T);
  const tc = centerC + dir;
  const tr = bodyR + 1;
  if (!inb(tc, tr)) return false;
  if (isHole(game, tc, tr)) return false;
  if (game.grid[tr][tc] !== 'clay') return false;
  const above = tile(game, tc, bodyR);
  if (above === 'ladder' || above === 'rope' || above === 'clay' || above === 'rock' || above === 'crust') {
    return false;
  }
  e.mode = 'dig';
  e.digT = 0;
  e.digDir = dir;
  e.digC = tc;
  e.digR = tr;
  e.face = dir;
  e.vy = 0;
  game.events.push('dig');
  return true;
}

function openHole(game, c, r) {
  if (isHole(game, c, r)) return;
  if (game.grid[r][c] !== 'clay') return;
  game.holes.push({ c, r, t: HOLE_LIFE });
  burst(game, c * T + 8, r * T + 4, '#e38a58', 7);
  game.shake = Math.max(game.shake, 4);
}

function glazeLeft(game) {
  const loose = game.coins.filter((c) => c.alive).length;
  const held = game.guards.filter((g) => g.holdCoin && g.respawn <= 0).length;
  return loose + held;
}

function checkExit(game) {
  if (game.exitOpen) return;
  if (glazeLeft(game) === 0) {
    game.exitOpen = true;
    game.exitAnnounced = true;
    game.events.push('exit');
    game.shake = Math.max(game.shake, 6);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (game.grid[r][c] === 'exit') burst(game, c * T + 8, r * T + 8, '#ffd27a', 4);
      }
    }
  }
}

function kill(game, reason) {
  const p = game.player;
  if (p.mode === 'dead' || game.status !== 'play') return;
  if (p.mercy > 0 && reason === 'caught') return;
  p.mode = 'dead';
  game.status = 'dead';
  game.deadT = 0;
  game.reason = reason;
  game.lives -= 1;
  game.deaths += 1;
  game.runDeaths += 1;
  game.events.push('die');
  game.shake = 8;
  burst(game, p.x + 8, p.y + 8, reason === 'buried' ? '#c4623a' : '#f2d2b0', 12);
}

function enterPit(game, g, c, r) {
  if (g.mode === 'pit') return;
  g.mode = 'pit';
  g.pitC = c;
  g.pitR = r;
  g.pitT = 0;
  g.x = c * T;
  g.y = r * T;
  g.vy = 0;
  game.traps += 1;
  addScore(game, 100);
  game.popups.push({ text: '+100', x: g.x, y: g.y - 6, t: 36 });
  game.events.push('trap');
  game.shake = Math.max(game.shake, 3);
  if (g.holdCoin) {
    g.holdCoin = false;
    const aboveR = r - 1;
    const placeR = inb(c, aboveR) && !SOLID.has(tile(game, c, aboveR)) ? aboveR : r;
    spawnCoin(game, c, placeR, true);
    game.events.push('drop');
  }
}

function bury(game, g) {
  if (g.respawn > 0) return;
  if (g.holdCoin) {
    g.holdCoin = false;
    const cell = centerCell(g);
    spawnCoin(game, cell.c, Math.max(0, cell.r - 1), true);
    game.events.push('drop');
  }
  addScore(game, 150);
  game.buries += 1;
  game.popups.push({ text: '+150', x: g.x, y: g.y, t: 40 });
  game.events.push('bury');
  burst(game, g.x + 8, g.y + 8, '#7a3422', 10);
  g.mode = 'wait';
  g.respawn = 100;
  g.holdCoin = false;
  g.x = -999;
}

function closeHole(game, h) {
  const cx = h.c * T + 8;
  const cy = h.r * T + 8;
  const inside = (e) => {
    const mx = e.x + e.w / 2;
    const my = e.y + e.h / 2;
    return Math.floor(mx / T) === h.c && Math.floor(my / T) === h.r;
  };
  if (game.player.mode !== 'dead' && inside(game.player)) kill(game, 'buried');
  for (const g of game.guards) {
    if (g.respawn > 0) continue;
    if ((g.mode === 'pit' || g.mode === 'climbout') && g.pitC === h.c && g.pitR === h.r) bury(game, g);
    else if (inside(g) && g.mode !== 'wait') bury(game, g);
  }
  burst(game, cx, cy, '#c4623a', 6);
  game.events.push('close');
}

function updateHoles(game) {
  for (const h of game.holes) h.t -= 1;
  const due = game.holes.filter((h) => h.t <= 0);
  game.holes = game.holes.filter((h) => h.t > 0);
  for (const h of due) closeHole(game, h);
}

function checkHoleTrap(game, g) {
  if (g.kind !== 'guard') return;
  if (g.mode === 'pit' || g.mode === 'climbout' || g.mode === 'wait' || g.mode === 'dig') return;
  if (g.vy <= 0 && g.mode !== 'fall') return;
  const c = Math.floor((g.x + g.w / 2) / T);
  const feetR = Math.floor((g.y + g.h - 1) / T);
  const bodyR = Math.floor((g.y + g.h / 2) / T);
  const r = [bodyR, feetR].find((rr) => isHole(game, c, rr) && !pitGuard(game, c, rr));
  if (r === undefined) return;
  enterPit(game, g, c, r);
}

function snapLadder(e) {
  const c = Math.floor((e.x + e.w / 2) / T);
  const tx = c * T;
  if (e.x < tx) e.x += 1;
  else if (e.x > tx) e.x -= 1;
}

function motor(game, e, input, speed, canDig) {
  if (e.hangGrace > 0) e.hangGrace -= 1;
  if (e.mode === 'dig') {
    e.digT += 1;
    e.anim += 1;
    if (e.digT === 8) openHole(game, e.digC, e.digR);
    if (e.digT > 14) {
      const back = tile(game, centerCell(e).c, centerCell(e).r);
      if (back === 'ladder') {
        e.mode = 'climb';
        e.vy = 0;
      } else if (back === 'rope') {
        e.mode = 'hang';
        e.vy = 0;
      } else {
        e.mode = isGrounded(game, e) ? 'ground' : 'fall';
        if (e.mode === 'fall') e.vy = 1;
      }
    }
    return;
  }
  if (e.mode === 'pit') {
    e.pitT += 1;
    e.anim += 1;
    e.x = e.pitC * T;
    e.y = e.pitR * T;
    const hole = game.holes.find((h) => h.c === e.pitC && h.r === e.pitR);
    if (!hole) return;
    const above = e.pitR - 1;
    const ceiling = above < 0 || SOLID.has(tile(game, e.pitC, above)) || tile(game, e.pitC, above) === 'crust';
    if (e.pitT >= CLIMB_START && !ceiling) {
      e.mode = 'climbout';
      e.climbT = 0;
    }
    return;
  }
  if (e.mode === 'climbout') {
    e.climbT += 1;
    e.anim += 1;
    e.x = e.pitC * T;
    e.y = e.pitR * T - Math.round((e.climbT / CLIMB_DUR) * T);
    if (e.climbT >= CLIMB_DUR) {
      e.mode = 'ground';
      e.y = (e.pitR - 1) * T;
      e.vy = 0;
    }
    return;
  }

  const digL = !!input.digL;
  const digR = !!input.digR;
  if (canDig) {
    if (digL && !e.wasDigL) tryDig(game, e, -1);
    else if (digR && !e.wasDigR) tryDig(game, e, 1);
  }
  e.wasDigL = digL;
  e.wasDigR = digR;
  if (e.mode === 'dig') return;

  const cell = centerCell(e);
  const here = tile(game, cell.c, cell.r);

  if (e.mode === 'hang') {
    if (input.down) {
      e.mode = 'fall';
      e.vy = 2;
      e.hangGrace = 8;
      return;
    }
    if (input.up && here === 'ladder') {
      e.mode = 'climb';
      return;
    }
    let mx = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (mx) {
      e.face = mx;
      moveX(game, e, mx * speed);
    }
    const now = tile(game, centerCell(e).c, centerCell(e).r);
    if (now !== 'rope') {
      e.mode = isGrounded(game, e) ? 'ground' : 'fall';
      if (e.mode === 'fall') e.vy = 1;
    }
    e.anim += 1;
    return;
  }

  if (e.mode === 'climb') {
    if (input.up) {
      const ny = e.y - speed;
      const destC = Math.floor((e.x + e.w / 2) / T);
      const nextR = Math.floor((ny + e.h / 2) / T);
      const nextT = nextR < 0 ? 'sky' : tile(game, destC, nextR);
      const curR = Math.floor((e.y + e.h / 2) / T);
      const curT = curR < 0 ? 'sky' : tile(game, destC, curR);
      const staying = nextR === curR && curT === 'ladder';
      const entering = nextT === 'ladder' || (nextR < 0 && game.exitOpen);
      if (staying || entering) moveY(game, e, -speed);
    }
    if (input.down && e.mode === 'climb') moveY(game, e, speed);
    let mx = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (mx && e.mode === 'climb') {
      e.face = mx;
      moveX(game, e, mx * speed);
    }
    const now = tile(game, centerCell(e).c, centerCell(e).r);
    const grounded = isGrounded(game, e);
    if (now !== 'ladder') {
      e.mode = grounded ? 'ground' : 'fall';
      if (e.mode === 'fall') e.vy = 1;
    } else if (!input.left && !input.right) {
      snapLadder(e);
    }
    e.anim += 1;
    return;
  }

  // ground or fall
  let mx = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (mx) {
    e.face = mx;
    moveX(game, e, mx * speed);
  }

  const mid = centerCell(e);
  const midT = tile(game, mid.c, mid.r);
  const wantLadder = (input.up || input.down) || (e.mode !== 'fall' && midT === 'ladder' && !isGrounded(game, e));
  if (wantLadder && midT === 'ladder' && e.hangGrace <= 0) {
    const droppingThrough = input.down && !input.up && isGrounded(game, e) && tile(game, mid.c, mid.r + 1) !== 'ladder';
    if (!droppingThrough) {
      e.mode = 'climb';
      snapLadder(e);
      e.vy = 0;
      e.anim += 1;
      return;
    }
  }
  if (!input.down && e.hangGrace <= 0 && midT === 'rope') {
    e.mode = 'hang';
    e.y = mid.r * T;
    e.vy = 0;
    e.anim += 1;
    return;
  }

  if (!isGrounded(game, e)) {
    e.mode = 'fall';
    e.vy = Math.min(3, (e.vy || 0) + 1);
    e.landed = false;
    moveY(game, e, e.vy);
    const after = centerCell(e);
    const at = tile(game, after.c, after.r);
    if (!input.down && e.hangGrace <= 0 && at === 'rope') {
      e.mode = 'hang';
      e.y = after.r * T;
      e.vy = 0;
    } else if ((input.up || input.down) && at === 'ladder') {
      e.mode = 'climb';
      e.vy = 0;
      snapLadder(e);
    } else if (e.landed || isGrounded(game, e)) {
      e.mode = 'ground';
      e.vy = 0;
    }
  } else {
    e.mode = 'ground';
    e.vy = 0;
  }
  e.anim += 1;
}

function hurts(a, b) {
  return overlap(a, b, 5);
}

function exitColumns(game) {
  const cols = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (game.grid[r][c] === 'exit') cols.add(c);
    }
  }
  return cols;
}

function standingCell(game, c, r) {
  if (!inb(c, r) || isHole(game, c, r)) return false;
  const t = tile(game, c, r);
  if (t === 'clay' || t === 'rock' || t === 'crust' || t === 'rope' || t === 'ladder') return false;
  return countsAsFloor(game, c, r + 1);
}

function findRespawn(game, g) {
  const p = game.player;
  const banned = exitColumns(game);
  const taken = (c, r) => game.guards.some((o) => o !== g && o.respawn <= 0 && Math.floor(o.x / T) === c && Math.floor(o.y / T) === r);
  const farthest = (ok) => {
    let best = null;
    let bestD = -1;
    for (let r = 1; r <= 4; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (banned.has(c) || taken(c, r) || !ok(c, r)) continue;
        const dx = c * T - p.x;
        const dy = r * T - p.y;
        const d = dx * dx + dy * dy;
        if (d > bestD) {
          bestD = d;
          best = { c, r };
        }
      }
    }
    return best;
  };
  return farthest((c, r) => standingCell(game, c, r))
    || farthest((c, r) => occupiable(game, c, r));
}

function updateGuardRespawn(game, g) {
  if (g.respawn <= 0) return;
  g.respawn -= 1;
  if (g.respawn > 0) return;
  const spot = findRespawn(game, g);
  if (!spot) {
    g.respawn = 30;
    return;
  }
  g.x = spot.c * T;
  g.y = spot.r * T;
  g.mode = 'fall';
  g.vy = 1;
  g.mercy = 20;
  g.holdCoin = false;
  game.events.push('respawn');
  burst(game, g.x + 8, g.y + 8, '#e0a060', 6);
}

export function glazeRemaining(game) {
  return glazeLeft(game);
}

export function step(game, input = {}) {
  game.events = [];
  game.frame += 1;
  if (game.shake > 0) game.shake -= 1;
  for (const p of game.particles) {
    p.t -= 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
  }
  game.particles = game.particles.filter((p) => p.t > 0);
  for (const p of game.popups) p.t -= 1;
  game.popups = game.popups.filter((p) => p.t > 0);
  for (const c of game.coins) if (c.ignore > 0) c.ignore -= 1;

  if (game.status === 'intro') {
    game.intro -= 1;
    if (game.intro <= 0) game.status = 'play';
    return;
  }
  if (game.status === 'dead') {
    game.deadT += 1;
    game.player.anim += 1;
    if (game.deadT === 52) {
      if (game.lives > 0) loadLevel(game);
      else game.status = 'over';
    }
    return;
  }
  if (game.status === 'clear') {
    game.clearT += 1;
    game.player.anim += 1;
    if (game.clearT === 100) {
      if (game.bench) {
        game.status = 'benchdone';
      } else if (game.levelIndex + 1 < COURSES.length) {
        game.levelIndex += 1;
        loadLevel(game);
      } else {
        game.status = 'win';
      }
    }
    return;
  }
  if (game.status !== 'play') return;

  game.timer += 1;
  if (game.player.mercy > 0) game.player.mercy -= 1;

  const restart = !!input.restart;
  if (restart && !game.wasRestart) {
    game.wasRestart = true;
    game.lives -= 1;
    game.deaths += 1;
    game.runDeaths += 1;
    game.reason = 'gave up';
    game.events.push('die');
    if (game.lives > 0) loadLevel(game);
    else game.status = 'over';
    return;
  }
  game.wasRestart = restart;

  updateHoles(game);
  if (game.status !== 'play') return;

  motor(game, game.player, input, PLAYER_SPEED, true);
  if (game.player.y < 0 && game.exitOpen) {
    beginClear(game);
    return;
  }

  for (const g of game.guards) {
    if (g.respawn > 0) {
      updateGuardRespawn(game, g);
      continue;
    }
    if (g.mercy > 0) g.mercy -= 1;
    const ai = aiInput(game, g);
    motor(game, g, ai, GUARD_SPEED, false);
    checkHoleTrap(game, g);
    updateGuardRespawn(game, g);
  }

  takeCoin(game, game.player, false);
  for (const g of game.guards) {
    if (g.respawn > 0 || g.mode === 'pit' || g.mode === 'climbout') continue;
    takeCoin(game, g, false);
  }
  checkExit(game);

  if (game.player.mode !== 'dead' && game.player.mercy <= 0) {
    for (const g of game.guards) {
      if (g.respawn > 0 || g.mode === 'pit' || g.mode === 'wait') continue;
      if (g.mercy > 0) continue;
      if (hurts(game.player, g)) {
        kill(game, 'caught');
        break;
      }
    }
  }

  // hole ticks
  if (game.frame % 14 === 0) {
    if (game.holes.some((h) => h.t > 0 && h.t < 84)) game.events.push('tick');
  }
}

function beginClear(game) {
  if (game.status !== 'play') return;
  const timeBonus = Math.max(0, 2000 - Math.floor(game.timer / 60) * 40);
  const clean = game.buries === 0 ? 1000 : 0;
  const ghost = game.traps === 0 ? 2000 : 0;
  const base = 1000;
  game.bonus = { base, time: timeBonus, clean, ghost };
  addScore(game, base + timeBonus + clean + ghost);
  if (game.lives < 9) game.lives += 1;
  game.status = 'clear';
  game.clearT = 0;
  game.player.mode = 'out';
  game.events.push('clear');
}

export function createBench(def) {
  const game = createGame(0, { lives: 9, score: 0 });
  game.custom = def;
  game.bench = true;
  loadLevel(game);
  return game;
}

export function continueRun(game) {
  game.lives = 5;
  game.status = 'intro';
  loadLevel(game);
}

export function runScript(game, script, framesPer = 8) {
  const map = { L: 'left', R: 'right', U: 'up', D: 'down', Z: 'digL', X: 'digR', '.': 'wait' };
  for (const ch of script) {
    const input = { left: false, right: false, up: false, down: false, digL: false, digR: false };
    const k = map[ch];
    if (k && k !== 'wait') input[k] = true;
    for (let i = 0; i < framesPer; i++) step(game, input);
  }
}

export function snapshot(game) {
  const p = game.player;
  return {
    status: game.status,
    level: game.levelIndex,
    name: game.name,
    score: game.score,
    lives: game.lives,
    glaze: glazeLeft(game),
    exitOpen: game.exitOpen,
    timer: game.timer,
    player: { x: p.x, y: p.y, mode: p.mode, face: p.face },
    guards: game.guards.map((g) => ({
      x: Math.round(g.x), y: Math.round(g.y), mode: g.mode, hold: g.holdCoin, respawn: g.respawn,
    })),
    holes: game.holes.map((h) => ({ c: h.c, r: h.r, t: h.t })),
    coins: game.coins.filter((c) => c.alive).map((c) => ({ c: c.c, r: c.r, stolen: c.stolen })),
  };
}

export function supportedStart(grid, c, r) {
  const t = grid[r][c];
  if (t === 'ladder' || t === 'rope') return true;
  if (r + 1 >= ROWS) return true;
  const b = grid[r + 1][c];
  return b === 'clay' || b === 'rock' || b === 'ladder';
}
