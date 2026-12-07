// Bricks and Rungs courses. Original layouts — clay, iron, rungs, rigging, crust, glaze, wardens.
import { laterCourses } from './later.js';
// Chars: . empty  # clay  = iron  H rung  - rope  % crust  * fire ladder
//        $ glaze  @ Nim   W warden  + rope+glaze  & rung+glaze  M warden holding glaze

export const COLS = 28;
export const ROWS = 16;

const CHAR = {
  '.': 'empty',
  '#': 'clay',
  '=': 'rock',
  H: 'ladder',
  '-': 'rope',
  '%': 'crust',
  '*': 'exit',
  $: 'coin',
  '@': 'player',
  '^': 'player-rope',
  P: 'player-ladder',
  W: 'guard',
  '+': 'rope-coin',
  '&': 'ladder-coin',
  M: 'guard-coin',
};

export function parseCourse(def) {
  if (def.rows.length !== ROWS) {
    throw new Error(`${def.name}: expected ${ROWS} rows, got ${def.rows.length}`);
  }
  const grid = [];
  const coins = [];
  const guards = [];
  let player = null;
  for (let r = 0; r < ROWS; r++) {
    const row = def.rows[r];
    if (row.length !== COLS) {
      throw new Error(`${def.name}: row ${r} is ${row.length} ("${row}")`);
    }
    grid[r] = [];
    for (let c = 0; c < COLS; c++) {
      const ch = row[c];
      const kind = CHAR[ch];
      if (!kind) throw new Error(`${def.name}: bad '${ch}' at ${c},${r}`);
      let tile = 'empty';
      if (kind === 'clay') tile = 'clay';
      else if (kind === 'rock') tile = 'rock';
      else if (kind === 'ladder' || kind === 'ladder-coin' || kind === 'player-ladder') tile = 'ladder';
      else if (kind === 'rope' || kind === 'rope-coin' || kind === 'player-rope') tile = 'rope';
      else if (kind === 'crust') tile = 'crust';
      else if (kind === 'exit') tile = 'exit';
      grid[r][c] = tile;
      if (kind === 'coin' || kind === 'rope-coin' || kind === 'ladder-coin') coins.push({ c, r });
      if (kind === 'player' || kind === 'player-rope' || kind === 'player-ladder') player = { c, r };
      if (kind === 'guard' || kind === 'guard-coin') guards.push({ c, r, pocket: kind === 'guard-coin' });
    }
  }
  if (!player) throw new Error(`${def.name}: no start`);
  if (!coins.length && !guards.some((g) => g.pocket)) throw new Error(`${def.name}: no glaze`);
  const exits = grid.flat().filter((t) => t === 'exit').length;
  if (!exits) throw new Error(`${def.name}: no fire ladder`);
  return { grid, coins, guards, player };
}

function G() {
  const g = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  return {
    g,
    h(r, c1, c2, ch = '#') {
      for (let c = c1; c <= c2; c++) g[r][c] = ch;
    },
    v(c, r1, r2, ch = 'H') {
      for (let r = r1; r <= r2; r++) g[r][c] = ch;
    },
    f(r1, c1, r2, c2, ch) {
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) g[r][c] = ch;
    },
    p(r, c, ch) {
      g[r][c] = ch;
    },
    rows() {
      return g.map((row) => row.join(''));
    },
  };
}

function course(name, tip, build) {
  return { name, tip, rows: build(G()) };
}

export const COURSES = [
  course('Open Kiln', 'Arrows move. Climb the pale rungs. Falls never hurt.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 22, '*');
    a.v(22, 1, 12, 'H');
    a.h(13, 0, 27, '=');
    a.h(15, 0, 27, '=');
    a.p(12, 4, '@');
    a.p(12, 8, '$');
    a.p(12, 17, '$');
    a.h(9, 12, 16, '=');
    a.v(11, 8, 12, 'H');
    a.p(8, 14, '$');
    a.h(8, 0, 5, '=');
    a.v(2, 7, 12, 'H');
    a.p(7, 4, '$');
    return a.rows();
  }),

  course('Switchback', 'Step off a rung sideways. Down-ladder is a choice, not a trap.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 3, '*');
    a.h(6, 0, 12, '=');
    a.h(6, 16, 26, '=');
    a.h(11, 4, 22, '=');
    a.h(14, 0, 27, '=');
    a.v(3, 1, 5, 'H');
    a.v(6, 10, 13, 'H');
    a.v(10, 5, 10, 'H');
    a.v(20, 5, 10, 'H');
    a.p(13, 3, '@');
    a.p(10, 8, '$');
    a.p(10, 18, '$');
    a.p(5, 9, '$');
    a.p(5, 1, '$');
    a.p(13, 24, '$');
    a.f(7, 0, 13, 0, '=');
    a.f(7, 27, 13, 27, '=');
    return a.rows();
  }),

  course('Rigging', 'Green rope holds you. Press down to let go.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 24, '*');
    a.h(6, 0, 5, '=');
    a.h(6, 16, 27, '=');
    a.v(3, 3, 11, 'H');
    a.h(3, 4, 18, '-');
    a.p(5, 1, '@');
    a.p(3, 12, '$');
    a.h(12, 0, 27, '=');
    a.p(11, 9, '$');
    a.p(11, 15, '$');
    a.v(18, 5, 11, 'H');
    a.v(24, 1, 5, 'H');
    a.p(5, 21, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Soft Course', 'Z digs left. X digs right. Clay breaks. Iron does not.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 24, '*');
    a.f(1, 18, 9, 27, '=');
    a.v(24, 1, 13, 'H');
    a.h(9, 2, 16, '#');
    a.p(8, 4, '@');
    a.h(14, 0, 27, '=');
    a.p(13, 6, '$');
    a.p(13, 12, '$');
    a.f(10, 0, 13, 0, '=');
    a.p(13, 16, '$');
    a.h(11, 1, 4, '=');
    a.v(2, 10, 13, 'H');
    a.p(10, 3, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('The Bore', 'From a rung: dig, climb down, dig again.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 24, '*');
    a.v(24, 1, 13, 'H');
    a.v(3, 4, 13, 'H');
    a.v(4, 5, 12, '#');
    a.h(13, 0, 27, '=');
    a.h(15, 0, 27, '=');
    a.p(4, 3, 'P');
    a.p(12, 7, '$');
    a.p(12, 16, '$');
    a.h(8, 14, 20, '=');
    a.p(7, 17, '$');
    a.v(14, 7, 12, 'H');
    a.f(1, 0, 12, 0, '=');
    return a.rows();
  }),

  course('One Mask', 'Wardens chase. One in a pit can be walked on. They climb out.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 6, '*');
    a.v(6, 1, 11, 'H');
    a.h(12, 0, 21, '#');
    a.h(14, 0, 27, '=');
    a.p(11, 8, '@');
    a.p(11, 11, '$');
    a.p(11, 13, 'W');
    a.p(11, 18, '$');
    a.p(11, 20, '$');
    a.f(1, 22, 13, 27, '=');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Pocket', 'A warden on a coin pockets it. Trap them and take it back.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 4, '*');
    a.h(10, 0, 22, '#');
    a.h(13, 0, 27, '=');
    a.h(7, 8, 16, '=');
    a.h(9, 23, 27, '=');
    a.v(4, 1, 9, 'H');
    a.v(8, 6, 9, 'H');
    a.p(9, 6, '@');
    a.p(9, 11, 'M');
    a.p(9, 18, '$');
    a.p(9, 21, '$');
    a.p(6, 12, '$');
    a.f(1, 24, 12, 27, '=');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('The Lip', 'Lean off a brick to dig. A warden waits where you land.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 26, '*');
    a.v(26, 1, 14, 'H');
    a.h(6, 2, 10, '#');
    a.p(5, 3, '@');
    a.h(15, 0, 27, '=');
    a.h(15, 10, 24, '#');
    a.p(14, 6, '$');
    a.p(14, 9, '$');
    a.f(7, 0, 14, 0, '=');
    a.f(7, 12, 12, 13, '=');
    a.p(14, 18, '$');
    a.p(14, 22, 'W');
    return a.rows();
  }),

  course('Two Deep', 'Open a wide shaft, drop, dig again, and leave before it shuts.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 25, '*');
    a.h(6, 1, 16, '#');
    a.h(8, 1, 16, '#');
    a.h(14, 0, 27, '=');
    a.h(11, 18, 24, '=');
    a.v(25, 1, 13, 'H');
    a.v(17, 10, 13, 'H');
    a.p(5, 4, '@');
    a.p(13, 9, '$');
    a.p(10, 21, '$');
    a.f(7, 0, 13, 0, '=');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Crust', 'Cracked clay is already hollow. Wardens will not trust it.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 4, '*');
    a.h(6, 0, 8, '=');
    a.h(6, 9, 12, '%');
    a.h(6, 13, 26, '#');
    a.h(5, 27, 27, '=');
    a.h(13, 0, 27, '=');
    a.v(4, 1, 12, 'H');
    a.p(5, 16, '@');
    a.p(5, 20, 'W');
    a.p(5, 24, '$');
    a.p(12, 7, '$');
    a.p(12, 18, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Twin Masks', 'Two wardens. A pit only holds the one who falls in.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 24, '*');
    a.h(8, 0, 26, '#');
    a.h(7, 27, 27, '=');
    a.h(11, 0, 27, '=');
    a.v(24, 1, 7, 'H');
    a.p(7, 3, '@');
    a.p(7, 8, 'W');
    a.p(7, 17, 'W');
    a.p(7, 20, '$');
    a.p(7, 23, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('From the Rope', 'Dig beside a rope, then drop. You cannot dig through the rope itself.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 3, '*');
    a.h(4, 4, 12, '-');
    a.v(13, 5, 11, '#');
    a.h(13, 0, 27, '=');
    a.h(8, 16, 24, '=');
    a.v(3, 1, 12, 'H');
    a.v(16, 7, 12, 'H');
    a.p(4, 6, '^');
    a.p(12, 13, '$');
    a.p(12, 8, '$');
    a.p(7, 20, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Gallery', 'Cross above them. Drop only when the pit is yours.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 22, '*');
    a.h(5, 0, 4, '=');
    a.h(5, 16, 27, '=');
    a.h(4, 4, 16, '-');
    a.h(7, 4, 16, '#');
    a.h(11, 0, 27, '=');
    a.v(22, 1, 10, 'H');
    a.h(6, 3, 3, '=');
    a.h(6, 17, 21, '=');
    a.h(6, 23, 27, '=');
    a.p(4, 2, '@');
    a.p(4, 19, '$');
    a.p(6, 6, '$');
    a.p(6, 15, 'W');
    a.p(10, 14, '$');
    a.p(10, 4, '$');
    return a.rows();
  }),

  course('Bait', 'Lead a warden off the coin, then come back the other way.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 26, '*');
    a.h(7, 3, 25, '=');
    a.h(6, 2, 2, '=');
    a.v(26, 1, 7, 'H');
    a.v(5, 6, 12, 'H');
    a.v(21, 6, 12, 'H');
    a.h(13, 0, 27, '=');
    a.h(15, 0, 27, '=');
    a.p(6, 9, 'W');
    a.p(6, 23, '$');
    a.p(12, 12, '@');
    a.p(12, 15, '$');
    a.p(12, 18, '$');
    return a.rows();
  }),

  course('Cover', 'The pit starts when you dig. Wait, and it can close on a warden.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 4, '*');
    a.h(3, 22, 26, '=');
    a.h(9, 2, 26, '#');
    a.h(8, 0, 1, '=');
    a.h(8, 27, 27, '=');
    a.h(12, 0, 27, '=');
    a.v(4, 1, 8, 'H');
    a.p(8, 6, '@');
    a.p(8, 25, 'M');
    a.p(8, 12, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Three Glaze', 'Three pockets, one floor, no second chance to be slow.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 26, '*');
    a.h(3, 8, 12, '=');
    a.p(2, 7, '=');
    a.p(2, 13, '=');
    a.h(8, 0, 26, '#');
    a.h(7, 27, 27, '=');
    a.h(11, 0, 27, '=');
    a.v(26, 1, 7, 'H');
    a.p(7, 2, '@');
    a.p(7, 6, 'M');
    a.p(7, 14, 'M');
    a.p(7, 22, 'M');
    a.p(7, 25, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Split Level', 'Crust on the left, a bore on the right, a mask in the middle.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 3, '*');
    a.h(6, 0, 6, '=');
    a.h(6, 7, 10, '%');
    a.h(6, 11, 26, '#');
    a.h(5, 27, 27, '=');
    a.h(14, 0, 27, '=');
    a.v(3, 1, 13, 'H');
    a.v(22, 8, 13, 'H');
    a.v(23, 9, 12, '#');
    a.p(5, 14, '@');
    a.p(5, 18, 'W');
    a.p(5, 24, '$');
    a.p(13, 8, '$');
    a.p(13, 23, '$');
    a.h(15, 0, 27, '=');
    return a.rows();
  }),

  course('Kiln Mouth', 'Everything you know. The mouth opens last.', (a) => {
    a.h(0, 0, 27, '=');
    a.p(0, 2, '*');
    a.h(2, 16, 22, '=');
    a.p(1, 15, '=');
    a.p(1, 23, '=');
    a.h(4, 0, 5, '=');
    a.h(3, 5, 12, '-');
    a.h(7, 4, 26, '#');
    a.h(11, 4, 26, '#');
    a.h(15, 0, 27, '=');
    a.v(2, 1, 14, 'H');
    a.h(6, 3, 3, '=');
    a.h(6, 27, 27, '=');
    a.h(10, 3, 3, '=');
    a.h(10, 27, 27, '=');
    a.p(3, 3, '@');
    a.p(3, 9, '+');
    a.p(6, 6, '$');
    a.p(6, 24, 'W');
    a.p(10, 8, '$');
    a.p(10, 16, '$');
    a.p(10, 24, 'M');
    a.p(14, 8, '$');
    a.p(14, 16, '$');
    return a.rows();
  }),

  ...laterCourses(),
];

export function courseCount() {
  return COURSES.length;
}
