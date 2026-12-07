// Courses 19–50. Same dig, climb, rope, and bury rules as the first eighteen.
// A cracked brick keeps each mask on the right. The pit is nineteen bricks
// away, so the hole closes on them. Every index adds one glaze the mask
// cannot reach: first farther along the rope, then farther along the yard.

const COLS = 28;
const ROWS = 16;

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
    p(r, c, ch) {
      g[r][c] = ch;
    },
    rows() {
      return g.map((row) => row.join(''));
    },
  };
}

export const GEO = {
  crust: 5,
  digFrom: 6,
  hole: 7,
  guard: 26,
  escapeFrom: 5,
  escape: 4,
  drop: 4,
  ladder: 2,
};

const STANDS = [5, 8, 11];
const NEXT = [8, 11, 14];

function ropeCoins(i) {
  const end = Math.min(23, 8 + i);
  const cols = [];
  for (let c = 8; c <= end; c++) cols.push(c);
  return cols;
}

function bottomCoins(i) {
  const cols = [4];
  if (i < 16) return cols;
  const end = 8 + (i - 16);
  for (let c = 8; c <= end; c++) cols.push(c);
  return cols;
}

function tipFor(i) {
  if (i === 0) return 'Two masks. Take the rope coin, then the floors.';
  if (i === 8) return 'A third mask waits on the low floor.';
  if (i < 16) return 'The rope coin line is one brick longer.';
  if (i === 16) return 'The yard has a new coin past the crack.';
  return 'The yard coin is one brick farther.';
}

const NAMES = [
  'Brickfall', 'Long Rope', 'Glaze Line', 'Farther Rope',
  'Rope Span', 'High Line', 'Long Line', 'Far Rope',
  'Third Mask', 'Low Rope', 'Deep Rope', 'Wide Rope',
  'Longer Rope', 'Rope Reach', 'Rope Brink', 'Full Rope',
  'Yard Coin', 'Yard Line', 'Far Yard', 'Deep Yard',
  'Wide Yard', 'Yard Reach', 'Long Yard', 'Farther Yard',
  'Hot Yard', 'Yard Run', 'Last Bricks', 'Ground Line',
  'Full Yard', 'Yard End', 'Final Yard', 'The Crown',
];

export function laterSpecs() {
  return NAMES.map((name, i) => {
    const floors = STANDS.map((stand, k) => ({
      stand,
      clay: stand + 1,
      next: NEXT[k],
      guard: k === 0 || k === 1 || (k === 2 && i >= 8),
      coin: 4,
    }));
    const rope = ropeCoins(i);
    const bottom = bottomCoins(i);
    const guards = floors.filter((f) => f.guard).length;
    return {
      i,
      name,
      tip: tipFor(i),
      heat: 70 + i + guards,
      ropeCoins: rope,
      floors,
      bottom: { stand: 14, coins: bottom, guard: false },
      glaze: rope.length + floors.length + bottom.length,
    };
  });
}

function build(spec) {
  const a = G();
  a.h(0, 0, 27, '=');
  a.p(0, 2, '*');
  a.h(1, 0, 27, '=');
  a.h(2, 0, 27, '=');
  a.h(1, 16, 22, '.');
  a.v(0, 1, 14, '=');
  a.v(3, 1, 13, '=');
  a.v(27, 1, 14, '=');
  a.h(15, 0, 27, '=');
  a.h(3, 4, 23, '-');
  for (const c of spec.ropeCoins) a.p(3, c, '+');
  a.p(3, GEO.drop, '^');
  for (const floor of spec.floors) {
    a.h(floor.clay, 4, 26, '#');
    a.p(floor.stand, GEO.crust, '%');
    a.p(floor.stand, floor.coin, '$');
    if (floor.guard) a.p(floor.stand, GEO.guard, 'W');
  }
  a.p(14, GEO.crust, '%');
  for (const c of spec.bottom.coins) a.p(14, c, '$');
  a.v(2, 1, 14, 'H');
  return a.rows();
}

const TIP_OK = /^[A-Za-z0-9 .,'\-:!?+/]+$/;

export function laterCourses() {
  const specs = laterSpecs();
  for (let i = 1; i < specs.length; i++) {
    if (specs[i].glaze !== specs[i - 1].glaze + 1) {
      throw new Error(`glaze did not grow at ${i}`);
    }
  }
  return specs.map((spec) => {
    if (!TIP_OK.test(spec.tip)) throw new Error(`tip charset ${spec.name}`);
    return { name: spec.name, tip: spec.tip, rows: build(spec) };
  });
}
