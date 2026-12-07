import { COLS, ROWS, T, WORLD_W, WORLD_H, HOLE_LIFE, tile, isHole } from './sim.js';
import { courseCount } from './levels.js';

export const HUD = 28;
export const VIEW_W = WORLD_W;
export const VIEW_H = WORLD_H + HUD;

const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 0, 4],
  ',': [0, 0, 0, 0, 4, 4, 8],
  "'": [4, 4, 8, 0, 0, 0, 0],
  '-': [0, 0, 0, 14, 0, 0, 0],
  ':': [0, 4, 0, 0, 4, 0, 0],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 6, 4, 0, 4],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 2, 2, 4, 8, 8, 16],
};

const NIM = {
  '.': null,
  o: '#140c08',
  k: '#5a3422',
  d: '#2c1810',
  s: '#f3c7a6',
  e: '#1a100c',
  c: '#e23b2a',
  r: '#ff6a48',
  h: '#f6f1e6',
  w: '#d7c6ae',
  p: '#3c4a5e',
  q: '#2a3444',
  b: '#16100c',
  g: '#e08a58',
};

const NIM_IDLE = [
  '................',
  '....odkkdo......',
  '...okssssko.....',
  '...okseeskko....',
  '...oksssssko....',
  '....ocrrco......',
  '...ohhhhhhho....',
  '..ohhhhhhhhho...',
  '..ophhwwwhhpo...',
  '...oppppppqo....',
  '....ow..wo......',
  '...opp..ppo.....',
  '...ob....bo.....',
  '....b....b......',
  '................',
  '................',
];

const NIM_RUN = [
  [
    '................',
    '....odkkdo......',
    '...okssssko.....',
    '...okseeskko....',
    '...oksssssko....',
    '....ocrrco......',
    '...ohhhhhhho....',
    '..ohhhhhhhhho...',
    '..op.hwwwh.po...',
    '...o.hwwh.o.....',
    '....oh..ho......',
    '...gp....pg.....',
    '..gb......bg....',
    '.b..........b...',
    '................',
    '................',
  ],
  [
    '................',
    '....odkkdo......',
    '...okssssko.....',
    '...okseeskko....',
    '...oksssssko....',
    '....ocrrco......',
    '...ohhhhhhho....',
    '..ohhhhhhhhho...',
    '..ophhwwwhhpo...',
    '...opp..ppo.....',
    '....ow..wo......',
    '.....g..g.......',
    '....pg..gp......',
    '...b......b.....',
    '................',
    '................',
  ],
  [
    '................',
    '....odkkdo......',
    '...okssssko.....',
    '...okseeskko....',
    '...oksssssko....',
    '....ocrrco......',
    '...ohhhhhhho....',
    '..ohhhhhhhhho...',
    '..op.hwwhh.po...',
    '...oh..w.ho.....',
    '....g....pg.....',
    '...b......bg....',
    '..b........b....',
    '................',
    '................',
    '................',
  ],
  NIM_IDLE,
];

const NIM_CLIMB = [
  [
    '................',
    '...odkkdo.......',
    '..okssssko......',
    '..okseeskko.....',
    '..oksssssko.....',
    '...ocrrco.......',
    '.ggohhhhhhogg...',
    '...ohhhhhho.....',
    '...ohwwwhho.....',
    '...op..wpo......',
    '...op..po.......',
    '...ob..bo.......',
    '....b..b........',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '.....odkkdo.....',
    '....okssssko....',
    '....okseeskko...',
    '....oksssssko...',
    '.....ocrrco.....',
    '...ggohhhhhogg..',
    '.....ohhhhhho...',
    '.....ohwwwhho...',
    '.....opw..po....',
    '......op..po....',
    '......ob..bo....',
    '.......b..b.....',
    '................',
    '................',
    '................',
  ],
];

const NIM_HANG = [
  '..rr......rr....',
  '..gg......gg....',
  '...g......g.....',
  '...odkkdo.......',
  '..okssssko......',
  '..okseeskko.....',
  '...okssssko.....',
  '....ocrrco......',
  '...ohhhhhho.....',
  '...ohwwwhho.....',
  '....p..wp.......',
  '...pp..pp.......',
  '...b....b.......',
  '................',
  '................',
  '................',
];

const NIM_FALL = [
  '................',
  '..gg......gg....',
  '...godkkdog.....',
  '..okssssssko....',
  '..okseesssko....',
  '...okssssko.....',
  '....ocrrco......',
  '...ohhhhhho.....',
  '..ohhwwwwwhho...',
  '..gp.hwwh.pg....',
  '...oh..wh.o.....',
  '...pp..pp.......',
  '...b....b.......',
  '................',
  '................',
  '................',
];

const NIM_DIG = [
  '................',
  '..odkkdo........',
  '.okssssko.......',
  '.okseeskko......',
  '.oksssssko......',
  '..ocrrco........',
  '..ohhhhhggg.....',
  '.ohwwwhhhhgo....',
  '.ophhwwwhpo.....',
  '..op.hw.po......',
  '...oh..bo.......',
  '..gp..bo........',
  '..b..b..........',
  '...b............',
  '................',
  '................',
];

function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amt));
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}

function wardenFrames(robe) {
  const map = {
    '.': null,
    o: '#140c0a',
    e: '#1a0808',
    m: '#f0d090',
    g: '#fff1c4',
    d: '#3a2418',
    r: robe,
    l: shadeHex(robe, 48),
    n: shadeHex(robe, -36),
    b: '#100c0a',
  };
  const idle = [
    '................',
    '....oddddo......',
    '...odmmmmdo.....',
    '...odmeemgdo....',
    '...odmmmmdo.....',
    '....onllno......',
    '...onrrrrno.....',
    '..onrrrrrrno....',
    '..onrlrrrlno....',
    '..on.lnnl.no....',
    '...on....no.....',
    '...ob....bo.....',
    '..obb....bbo....',
    '..ob......bo....',
    '................',
    '................',
  ];
  const run = [
    '................',
    '....oddddo......',
    '...odmmmmdo.....',
    '...odmeemgdo....',
    '...odmmmmdo.....',
    '....onllno......',
    '...onrrrrno.....',
    '..onrrrrrrno....',
    '..on.lnl.no.....',
    '...on.nl.no.....',
    '..ob......bo....',
    '.ob........bo...',
    'b............b..',
    '................',
    '................',
    '................',
  ];
  const climb = [
    [
      '................',
      '...oddddo.......',
      '..odmmmmdo......',
      '..odmeemdo......',
      '..odmmmmdo......',
      '...onllno.......',
      '.ggonrrrrnogg...',
      '...onrrrrno.....',
      '...onlnnlno.....',
      '...ob..nbo......',
      '...ob..bo.......',
      '....b..b........',
      '................',
      '................',
      '................',
      '................',
    ],
    [
      '................',
      '.....oddddo.....',
      '....odmmmmdo....',
      '....odmeemdo....',
      '....odmmmmdo....',
      '.....onllno.....',
      '...ggonrrrrnogg.',
      '.....onrrrrno...',
      '.....onlnnlno...',
      '.....obn..bo....',
      '......ob..bo....',
      '.......b..b.....',
      '................',
      '................',
      '................',
      '................',
    ],
  ];
  const pit = [
    '................',
    '..oodddddoo.....',
    '.oodmmmmmdoo....',
    '.odmeeeegmdo....',
    '.odmmmmmmmdo....',
    'oonllllllllno...',
    'onrrrrrrrrrno...',
    '.onr.lnnl.rno...',
    '..onrrrrrrno....',
    '...obbbbbbo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ];
  return { map, idle, run, climb, pit };
}

const ROBES = ['#9c342c', '#2f7a52', '#3a4e96', '#a86a28', '#7a3868'];
const WARDENS = ROBES.map(wardenFrames);

function blit(ctx, x, y, rows, map, flip) {
  const w = rows[0].length;
  for (let ry = 0; ry < rows.length; ry++) {
    for (let rx = 0; rx < w; rx++) {
      const sx = flip ? w - 1 - rx : rx;
      const col = map[rows[ry][sx]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + rx, y + ry, 1, 1);
    }
  }
}

export function drawText(ctx, text, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  let cx = x;
  for (const raw of text) {
    const ch = raw.toUpperCase();
    if (ch === ' ') {
      cx += 4 * scale;
      continue;
    }
    const rows = FONT[ch];
    if (!rows) {
      cx += 6 * scale;
      continue;
    }
    for (let ry = 0; ry < rows.length; ry++) {
      const bits = rows[ry];
      for (let rx = 0; rx < 5; rx++) {
        if (bits & (1 << (4 - rx))) ctx.fillRect(cx + rx * scale, y + ry * scale, scale, scale);
      }
    }
    cx += 6 * scale;
  }
  return cx;
}

export function textWidth(text, scale = 1) {
  let w = 0;
  for (const raw of text) w += (raw === ' ' ? 4 : 6) * scale;
  return w;
}

function sameMass(game, c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return false;
  if (isHole(game, c, r)) return false;
  const t = game.grid[r][c];
  return t === 'clay' || t === 'rock';
}

function drawClay(ctx, game, c, r) {
  const x = c * T;
  const y = r * T;
  const bake = (c * 13 + r * 7) % 6;
  ctx.fillStyle = bake === 0 ? '#a64c2c' : bake === 1 ? '#d27048' : '#c25a34';
  ctx.fillRect(x, y, T, T);
  ctx.fillStyle = '#3a1a12';
  ctx.fillRect(x, y + 7, T, 1);
  const off = (r & 1) ? 0 : 8;
  ctx.fillRect(x + off, y, 1, 7);
  ctx.fillRect(x + ((off + 8) & 15), y + 8, 1, 8);
  if (bake === 2) {
    ctx.fillStyle = '#7a3018';
    ctx.fillRect(x + 3, y + 3, 2, 1);
    ctx.fillRect(x + 4, y + 4, 1, 2);
  } else if (bake === 3) {
    ctx.fillStyle = '#6a8a48';
    ctx.fillRect(x + 5, y + 10, 2, 1);
    ctx.fillStyle = '#3a5a28';
    ctx.fillRect(x + 6, y + 11, 1, 1);
  } else if (bake === 4) {
    ctx.fillStyle = '#e08a58';
    ctx.fillRect(x + 10, y + 10, 2, 1);
  }
  if (!sameMass(game, c, r - 1)) {
    ctx.fillStyle = '#f2c2a4';
    ctx.fillRect(x, y, T, 1);
    ctx.fillStyle = '#ffd8bc';
    ctx.fillRect(x + 1, y + 1, T - 3, 1);
  }
  if (!sameMass(game, c, r + 1)) {
    ctx.fillStyle = '#4a1c12';
    ctx.fillRect(x, y + T - 2, T, 2);
  }
  if (!sameMass(game, c - 1, r)) {
    ctx.fillStyle = '#f0b090';
    ctx.fillRect(x, y, 1, T);
  }
  if (!sameMass(game, c + 1, r)) {
    ctx.fillStyle = '#3a140e';
    ctx.fillRect(x + T - 1, y, 1, T);
  }
}

function drawRock(ctx, game, c, r) {
  const x = c * T;
  const y = r * T;
  ctx.fillStyle = '#2c3844';
  ctx.fillRect(x, y, T, T);
  ctx.fillStyle = '#4a5c6c';
  ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
  ctx.fillStyle = '#24303a';
  ctx.fillRect(x + 2, y + 8, T - 4, 1);
  ctx.fillStyle = '#8aa0b4';
  ctx.fillRect(x + 2, y + 2, T - 4, 1);
  ctx.fillStyle = '#d7c4a4';
  ctx.fillRect(x + 3, y + 4, 2, 2);
  ctx.fillRect(x + 11, y + 4, 2, 2);
  ctx.fillRect(x + 3, y + 11, 2, 2);
  ctx.fillRect(x + 11, y + 11, 2, 2);
  ctx.fillStyle = '#fff1d2';
  ctx.fillRect(x + 3, y + 4, 1, 1);
  ctx.fillRect(x + 11, y + 4, 1, 1);
  if (!sameMass(game, c, r - 1)) {
    ctx.fillStyle = '#c5d4e0';
    ctx.fillRect(x, y, T, 1);
  }
  if (!sameMass(game, c - 1, r)) {
    ctx.fillStyle = '#9aafc0';
    ctx.fillRect(x, y, 1, T);
  }
  if (!sameMass(game, c, r + 1)) {
    ctx.fillStyle = '#141c22';
    ctx.fillRect(x, y + T - 2, T, 2);
  }
  if (!sameMass(game, c + 1, r)) {
    ctx.fillStyle = '#182028';
    ctx.fillRect(x + T - 1, y, 1, T);
  }
}

function drawCrust(ctx, c, r) {
  const x = c * T;
  const y = r * T;
  ctx.fillStyle = '#6a3424';
  ctx.fillRect(x, y, 6, 5);
  ctx.fillRect(x + 9, y, 7, 4);
  ctx.fillRect(x, y + 10, 5, 6);
  ctx.fillRect(x + 8, y + 9, 8, 7);
  ctx.fillStyle = '#c47a58';
  ctx.fillRect(x, y, 6, 1);
  ctx.fillRect(x + 9, y, 7, 1);
  ctx.fillStyle = '#1a0c08';
  ctx.fillRect(x + 5, y + 2, 1, 2);
  ctx.fillRect(x + 6, y + 4, 1, 3);
  ctx.fillRect(x + 7, y + 6, 1, 4);
  ctx.fillRect(x + 8, y + 8, 1, 3);
  ctx.fillRect(x + 3, y + 8, 3, 1);
  ctx.fillStyle = '#2a120c';
  ctx.fillRect(x, y + T - 2, 5, 2);
  ctx.fillRect(x + 8, y + T - 2, 8, 2);
}

function drawLadder(ctx, x, y, hot, frame) {
  const rail = hot ? '#ffe6b0' : '#f7efe2';
  const shade = hot ? '#a84828' : '#7a3828';
  const rung = hot ? '#ffb15a' : '#e7d3b2';
  ctx.fillStyle = shade;
  ctx.fillRect(x + 2, y, 4, T);
  ctx.fillRect(x + 11, y, 4, T);
  ctx.fillStyle = rail;
  ctx.fillRect(x + 3, y, 2, T);
  ctx.fillRect(x + 12, y, 2, T);
  ctx.fillStyle = hot ? '#ffd0a8' : '#c46a48';
  ctx.fillRect(x + 2, y + 1, 1, 3);
  ctx.fillRect(x + 14, y + 6, 1, 3);
  ctx.fillStyle = rung;
  for (let i = 2; i < T; i += 4) {
    ctx.fillRect(x + 3, y + i, 10, 2);
    ctx.fillStyle = hot ? '#fff1c8' : '#fff6e6';
    ctx.fillRect(x + 3, y + i, 10, 1);
    ctx.fillStyle = rung;
  }
  if (hot) {
    const flick = (frame + x) % 10;
    ctx.fillStyle = flick < 5 ? '#fff6d0' : '#ff6a32';
    ctx.fillRect(x + 6, y + 3 + (frame % 5), 2, 2);
    ctx.fillRect(x + 8, y + 11 - (frame % 4), 1, 2);
  }
}

function drawRope(ctx, game, c, r) {
  const x = c * T;
  const y = r * T;
  const sag = (c % 3 === 1) ? 1 : 0;
  ctx.fillStyle = '#1f6e52';
  ctx.fillRect(x, y + 4 + sag, T, 2);
  ctx.fillStyle = '#3aaa78';
  ctx.fillRect(x, y + 3 + sag, T, 2);
  ctx.fillStyle = '#d8ffe8';
  for (let i = 0; i < T; i += 4) ctx.fillRect(x + i, y + 3 + sag, 2, 1);
  const left = c > 0 && tile(game, c - 1, r) === 'rope';
  const right = c < COLS - 1 && tile(game, c + 1, r) === 'rope';
  ctx.fillStyle = '#eafff4';
  if (!left) {
    ctx.fillRect(x, y + 1, 3, 2);
    ctx.fillRect(x + 1, y + 3, 2, 4);
  }
  if (!right) {
    ctx.fillRect(x + T - 3, y + 1, 3, 2);
    ctx.fillRect(x + T - 3, y + 3, 2, 4);
  }
}

function drawHole(ctx, game, h) {
  const x = h.c * T;
  const y = h.r * T;
  ctx.fillStyle = '#0c0604';
  ctx.fillRect(x + 1, y + 2, T - 2, T - 2);
  ctx.fillStyle = '#2a120c';
  ctx.fillRect(x + 3, y + 5, T - 6, T - 7);
  const fill = 1 - h.t / HOLE_LIFE;
  const rise = Math.floor(fill * (T - 4));
  if (rise > 0) {
    ctx.fillStyle = h.t < 90 ? '#e07a3a' : '#7a3828';
    ctx.fillRect(x + 2, y + T - 2 - rise, T - 4, rise);
    ctx.fillStyle = h.t < 90 ? '#ffd0a0' : '#c47a58';
    ctx.fillRect(x + 2, y + T - 2 - rise, T - 4, 1);
  }
  const life = Math.max(0, Math.min(T - 4, Math.ceil((h.t / HOLE_LIFE) * (T - 4))));
  ctx.fillStyle = h.t < 90 ? '#ffd7a0' : '#e0a060';
  ctx.fillRect(x + 2, y + 2, life, 1);
  ctx.fillStyle = '#5a2418';
  ctx.fillRect(x, y, T, 2);
  ctx.fillRect(x, y, 2, T);
  ctx.fillRect(x + T - 2, y, 2, T);
  if (h.t < 90 && Math.floor(h.t / 6) % 2 === 0) {
    ctx.fillStyle = '#fff1d0';
    ctx.fillRect(x + 2, y, T - 4, 1);
  }
}

function drawExitMark(ctx, c, r, open, frame) {
  const x = c * T;
  const y = r * T;
  if (!open) {
    ctx.fillStyle = '#3a4a58';
    ctx.fillRect(x + 1, y + 2, 14, 14);
    ctx.fillStyle = '#1a100c';
    ctx.fillRect(x + 4, y + 6, 8, 10);
    ctx.fillRect(x + 5, y + 4, 6, 2);
    const hot = frame % 12 < 6;
    ctx.fillStyle = hot ? '#ffb15a' : '#e23b2a';
    ctx.fillRect(x + 6, y + 10, 4, 4);
    ctx.fillStyle = hot ? '#fff1c0' : '#ff8a40';
    ctx.fillRect(x + 7, y + 8, 2, 3);
    ctx.fillStyle = '#d7c4a4';
    ctx.fillRect(x + 2, y + 3, 2, 10);
    ctx.fillRect(x + 12, y + 3, 2, 10);
    ctx.fillRect(x + 2, y + 7, 12, 1);
    return;
  }
  drawLadder(ctx, x, y, true, frame);
}

function drawCoin(ctx, c, frame, stolen) {
  const bob = ((frame + c.c * 5) % 18) < 9 ? 0 : 1;
  const x = c.x + 3;
  const y = c.y + 3 + bob;
  ctx.fillStyle = stolen ? '#fff6c4' : '#e09820';
  ctx.fillRect(x + 2, y, 6, 1);
  ctx.fillRect(x + 1, y + 1, 8, 1);
  ctx.fillRect(x, y + 2, 10, 6);
  ctx.fillRect(x + 1, y + 8, 8, 1);
  ctx.fillRect(x + 2, y + 9, 6, 1);
  ctx.fillStyle = stolen ? '#fff' : '#fff1b4';
  ctx.fillRect(x + 3, y + 3, 4, 4);
  ctx.fillStyle = '#a86810';
  ctx.fillRect(x + 4, y + 4, 2, 2);
  ctx.fillStyle = '#7a4808';
  ctx.fillRect(x, y + 7, 10, 1);
  if (((frame + c.c * 3) % 24) < 5) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 7, y + 2, 1, 1);
    ctx.fillRect(x + 2, y + 3, 1, 1);
  }
}

function actorSprite(e, frame) {
  if (e.kind === 'player') {
    if (e.mode === 'dead') return { rows: NIM_FALL, map: NIM, flip: false, spin: true };
    if (e.mode === 'dig') return { rows: NIM_DIG, map: NIM, flip: e.face < 0 };
    if (e.mode === 'hang') return { rows: NIM_HANG, map: NIM, flip: false };
    if (e.mode === 'climb' || e.mode === 'out') return { rows: NIM_CLIMB[Math.floor(e.anim / 8) % 2], map: NIM, flip: false };
    if (e.mode === 'fall') return { rows: NIM_FALL, map: NIM, flip: e.face < 0 };
    if (e.mode === 'ground') return { rows: NIM_RUN[Math.floor(e.anim / 6) % 4], map: NIM, flip: e.face < 0 };
    return { rows: NIM_IDLE, map: NIM, flip: e.face < 0 };
  }
  const pack = WARDENS[e.i % WARDENS.length];
  if (e.mode === 'pit' || e.mode === 'climbout') return { rows: pack.pit, map: pack.map, flip: false, shake: true };
  if (e.mode === 'climb') return { rows: pack.climb[Math.floor(e.anim / 8) % 2], map: pack.map, flip: false };
  if (e.mode === 'fall' || e.mode === 'hang') return { rows: pack.run, map: pack.map, flip: e.face < 0 };
  return { rows: e.mode === 'ground' ? pack.run : pack.idle, map: pack.map, flip: e.face < 0 };
}

function drawActor(ctx, e, frame) {
  if (e.respawn > 0) return;
  const spr = actorSprite(e, frame);
  let x = Math.round(e.x);
  let y = Math.round(e.y);
  if (spr.shake) x += Math.sin(frame / 2 + e.i) > 0 ? 1 : -1;
  if (spr.spin) {
    ctx.save();
    ctx.translate(x + 8, y + 8);
    ctx.rotate(frame * 0.4);
    blit(ctx, -8, -8, spr.rows, spr.map, false);
    ctx.restore();
  } else {
    blit(ctx, x, y, spr.rows, spr.map, spr.flip);
  }
  if (e.kind === 'player' && e.mode === 'ground' && Math.floor(frame / 4) % 2 === 0) {
    ctx.fillStyle = '#6a442c';
    const dust = e.face < 0 ? x + 14 : x - 2;
    ctx.fillRect(dust, y + 13, 2, 1);
    ctx.fillRect(dust + (e.face < 0 ? 2 : -1), y + 14, 1, 1);
  }
  if (e.kind === 'guard' && e.holdCoin) {
    drawCoin(ctx, { x: x + (e.face < 0 ? -2 : 6), y: y - 2, c: e.i }, frame, true);
  }
  if (e.kind === 'player' && e.mercy > 0 && Math.floor(frame / 3) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x, y, T, T);
  }
}

let kilnSheet = null;
const EMBERS = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 53 + 11) % WORLD_W,
  y: (i * 79) % WORLD_H,
  s: i % 4 === 0 ? 2 : 1,
  v: 0.22 + (i % 5) * 0.07,
}));

function ensureKiln() {
  if (kilnSheet) return kilnSheet;
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const g = c.getContext('2d');
  g.fillStyle = '#160e0c';
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  const bh = 8;
  const bw = 18;
  for (let y = 0; y < WORLD_H; y += bh) {
    const row = Math.floor(y / bh);
    const off = row % 2 ? Math.floor(bw / 2) : 0;
    for (let x = -bw; x < WORLD_W + bw; x += bw) {
      const shade = (row * 5 + Math.floor((x + 40) / bw)) % 4;
      g.fillStyle = ['#3d241c', '#2c1814', '#4a2e24', '#34201a'][shade];
      g.fillRect(x + off, y, bw - 1, bh - 1);
      if ((row + x) % 7 === 0) {
        g.fillStyle = '#5a3830';
        g.fillRect(x + off + 4, y + 2, 2, 1);
      }
    }
    g.fillStyle = '#120c0a';
    g.fillRect(0, y + bh - 1, WORLD_W, 1);
  }
  const arches = [[78, 214, 58, 78], [214, 232, 78, 100], [346, 206, 52, 70]];
  for (const [cx, base, w, h] of arches) {
    g.fillStyle = '#0c0808';
    for (let i = 0; i < h; i++) {
      const half = Math.max(6, Math.floor((w / 2) * Math.sin((i / h) * Math.PI * 0.5 + 0.35)));
      g.fillRect(cx - half, base - i, half * 2, 1);
    }
    g.fillStyle = '#6a4034';
    for (let i = 8; i < h - 6; i += 7) {
      const half = Math.max(6, Math.floor((w / 2) * Math.sin((i / h) * Math.PI * 0.5 + 0.35)));
      g.fillRect(cx - half, base - i, half * 2, 2);
    }
    g.fillStyle = '#c47a58';
    g.fillRect(cx - 8, base - 4, 16, 2);
    g.fillStyle = '#ffb15a';
    g.fillRect(cx - 3, base - 6, 6, 2);
    g.fillStyle = '#2a1814';
    g.fillRect(cx - Math.floor(w / 2) - 3, base - h, 3, h);
    g.fillRect(cx + Math.floor(w / 2), base - h, 3, h);
  }
  for (const x of [40, 120, 300, 400]) {
    g.fillStyle = '#4a4038';
    g.fillRect(x, 18, 1, 70);
    g.fillRect(x - 2, 18, 5, 2);
    g.fillRect(x - 1, 86, 3, 2);
  }
  const heat = g.createLinearGradient(0, WORLD_H - 48, 0, WORLD_H);
  heat.addColorStop(0, 'rgba(90, 28, 12, 0)');
  heat.addColorStop(1, 'rgba(160, 54, 18, 0.45)');
  g.fillStyle = heat;
  g.fillRect(0, WORLD_H - 48, WORLD_W, 48);
  g.fillStyle = '#ff8a40';
  for (let x = 12; x < WORLD_W; x += 22) g.fillRect(x, WORLD_H - 8, 4, 2);
  g.fillStyle = '#ffd7a0';
  for (let x = 18; x < WORLD_W; x += 34) g.fillRect(x, WORLD_H - 10, 2, 2);
  kilnSheet = c;
  return c;
}

function drawEmbers(ctx, frame) {
  for (const e of EMBERS) {
    const y = (e.y - frame * e.v) % WORLD_H;
    const yy = y < 0 ? y + WORLD_H : y;
    ctx.globalAlpha = 0.28 + 0.22 * (0.5 + 0.5 * Math.sin(frame / 18 + e.x));
    ctx.fillStyle = (frame + e.x) % 30 < 15 ? '#ffb15a' : '#ff6a32';
    ctx.fillRect(Math.round(e.x), Math.round(yy), e.s, e.s);
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, game) {
  ctx.drawImage(ensureKiln(), 0, 0);
  drawEmbers(ctx, game.frame);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isHole(game, c, r)) continue;
      const t = game.grid[r][c];
      if (t === 'clay') drawClay(ctx, game, c, r);
      else if (t === 'rock') drawRock(ctx, game, c, r);
      else if (t === 'crust') drawCrust(ctx, c, r);
    }
  }
  for (const h of game.holes) drawHole(ctx, game, h);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isHole(game, c, r)) continue;
      const shown = tile(game, c, r);
      const base = game.grid[r][c];
      if (base === 'exit') drawExitMark(ctx, c, r, game.exitOpen, game.frame);
      else if (shown === 'ladder') drawLadder(ctx, c * T, r * T, false, game.frame);
      else if (shown === 'rope') drawRope(ctx, game, c, r);
    }
  }
  for (const coin of game.coins) if (coin.alive) drawCoin(ctx, coin, game.frame, coin.stolen);
  for (const guard of game.guards) {
    if (guard.mode === 'pit' || guard.mode === 'climbout') drawActor(ctx, guard, game.frame);
  }
  if (game.player) drawActor(ctx, game.player, game.frame);
  for (const guard of game.guards) {
    if (guard.mode !== 'pit' && guard.mode !== 'climbout') drawActor(ctx, guard, game.frame);
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.t / 18);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 2, 2);
  }
  ctx.globalAlpha = 1;
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.min(1, pop.t / 12);
    drawText(ctx, pop.text, pop.x, pop.y, '#ffe7b0', 1);
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(WORLD_W / 2, WORLD_H * 0.42, 70, WORLD_W / 2, WORLD_H / 2, 280);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

function drawHudPlate(ctx) {
  const y = WORLD_H;
  ctx.fillStyle = '#100c0a';
  ctx.fillRect(0, y, WORLD_W, HUD);
  ctx.fillStyle = '#3a4a58';
  ctx.fillRect(0, y, WORLD_W, 3);
  ctx.fillStyle = '#d7c4a4';
  for (let x = 6; x < WORLD_W; x += 28) ctx.fillRect(x, y + 1, 2, 2);
  ctx.fillStyle = '#e07a3a';
  ctx.fillRect(0, y + 3, WORLD_W, 1);
}

function drawHud(ctx, game, meta) {
  const y = WORLD_H;
  drawHudPlate(ctx);
  const score = String(game.score).padStart(6, '0');
  const glaze = game.exitOpen ? 'CLIMB' : String(glazeCount(game)).padStart(2, '0');
  const course = String(game.levelIndex + 1).padStart(2, '0');
  const best = String(meta.best || 0).padStart(6, '0');
  drawText(ctx, `SCORE ${score}`, 4, y + 6, '#f3e6d0', 1);
  drawText(ctx, `GLAZE ${glaze}`, 108, y + 6, game.exitOpen ? '#ffd27a' : '#ffb15a', 1);
  drawText(ctx, `MEN ${game.lives}`, 196, y + 6, '#f3e6d0', 1);
  drawText(ctx, `COURSE ${course}`, 252, y + 6, '#f3e6d0', 1);
  drawText(ctx, `BEST ${best}`, 352, y + 6, '#c8b49a', 1);
  ctx.fillStyle = '#e23b2a';
  const men = Math.min(game.lives, 6);
  for (let i = 0; i < men; i++) ctx.fillRect(228 + i * 4, y + 18, 3, 3);
  if (meta.muted) drawText(ctx, 'MUTE', 392, y + 16, '#a89078', 1);
}

function glazeCount(game) {
  const loose = game.coins.filter((c) => c.alive).length;
  const held = game.guards.filter((g) => g.holdCoin && g.respawn <= 0).length;
  return loose + held;
}

function banner(ctx, title, sub, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const tw = textWidth(title, 2);
  const sw = sub ? textWidth(sub, 1) : 0;
  const plateW = Math.min(WORLD_W - 24, Math.max(tw, sw) + 20);
  ctx.fillStyle = 'rgba(8,5,4,0.82)';
  ctx.fillRect(Math.floor((WORLD_W - plateW) / 2), 4, plateW, sub ? 36 : 20);
  drawText(ctx, title, Math.floor((WORLD_W - tw) / 2), 8, '#fff1d6', 2);
  if (sub) {
    const sw = textWidth(sub, 1);
    drawText(ctx, sub, Math.floor((WORLD_W - sw) / 2), 26, '#ffb15a', 1);
  }
  ctx.restore();
}

export function drawGame(ctx, game, meta = {}) {
  ctx.save();
  if (game.shake) ctx.translate(game.frame % 2 ? 1 : -1, 0);
  drawWorld(ctx, game);
  ctx.restore();
  drawHud(ctx, game, meta);

  if (game.status === 'play' && game.timer < 200 && game.tip) {
    const alpha = game.timer < 140 ? 1 : (200 - game.timer) / 60;
    banner(ctx, `${game.levelIndex + 1}  ${game.name}`, game.tip, alpha);
  } else if (game.status === 'intro') {
    banner(ctx, `${game.levelIndex + 1}  ${game.name}`, game.tip || '', 1);
  }

  if (game.status === 'dead') {
    ctx.fillStyle = 'rgba(12,6,4,0.45)';
    ctx.fillRect(0, 80, WORLD_W, 70);
    const word = game.reason === 'buried' ? 'BURIED' : game.reason === 'gave up' ? 'RETRY' : 'CAUGHT';
    const tw = textWidth(word, 3);
    drawText(ctx, word, Math.floor((WORLD_W - tw) / 2), 100, '#ffd0c0', 3);
  }

  if (game.status === 'clear' && game.bonus) {
    ctx.fillStyle = 'rgba(12,8,6,0.72)';
    ctx.fillRect(70, 48, WORLD_W - 140, 150);
    const head = game.levelIndex + 1 >= courseCount() ? 'ALL CLEAR' : 'COURSE CLEAR';
    drawText(ctx, head, 96, 58, '#fff1d6', 2);
    const lines = [
      `BASE ${game.bonus.base}`,
      `TIME ${game.bonus.time}`,
      `NO BURY ${game.bonus.clean}`,
      `NO TRAP ${game.bonus.ghost}`,
    ];
    lines.forEach((line, i) => drawText(ctx, line, 110, 84 + i * 14, '#ffb15a', 1));
    drawText(ctx, `SCORE ${game.score}`, 110, 148, '#fff6d2', 1);
  }

  if (meta.paused) {
    ctx.fillStyle = 'rgba(8,6,5,0.55)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    const tw = textWidth('PAUSED', 3);
    drawText(ctx, 'PAUSED', Math.floor((WORLD_W - tw) / 2), 110, '#fff1d6', 3);
    const sw = textWidth('ESC CONTINUES', 1);
    drawText(ctx, 'ESC CONTINUES', Math.floor((WORLD_W - sw) / 2), 142, '#ffb15a', 1);
  }
}

export function drawTitle(ctx, attract, meta) {
  if (attract) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawWorld(ctx, attract);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(8,5,4,0.84)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(14,8,6,0.94)';
  ctx.fillRect(36, 22, WORLD_W - 72, 220);
  const k = textWidth('BRICKS', 5);
  drawText(ctx, 'BRICKS', Math.floor((WORLD_W - k) / 2), 30, '#f6d7b0', 5);
  const r = textWidth('AND RUNGS', 4);
  drawText(ctx, 'AND RUNGS', Math.floor((WORLD_W - r) / 2), 70, '#e23b2a', 4);
  const sub = 'TAKE THE GLAZE. LEAVE BY THE FIRE LADDER.';
  drawText(ctx, sub, Math.floor((WORLD_W - textWidth(sub, 1)) / 2), 106, '#ffb15a', 1);
  const lines = meta.coarse
    ? ['THE PAD MOVES', 'DIG L AND DIG R OPEN CLAY', 'RETRY COSTS A LIFE']
    : ['ARROWS OR WASD MOVE', 'Z DIGS LEFT    X DIGS RIGHT', 'R RETRIES      ESC PAUSES      M MUTES'];
  lines.forEach((line, i) => {
    drawText(ctx, line, Math.floor((WORLD_W - textWidth(line, 1)) / 2), 122 + i * 12, '#f3e6d0', 1);
  });
  const course = meta.courseName || 'OPEN KILN';
  const pick = `COURSE ${String(meta.course + 1).padStart(2, '0')}  ${course}`;
  drawText(ctx, pick, Math.floor((WORLD_W - textWidth(pick, 1)) / 2), 164, '#fff1d6', 1);
  if (meta.unlocked > 1) {
    const hint = 'LEFT AND RIGHT PICK A COURSE';
    drawText(ctx, hint, Math.floor((WORLD_W - textWidth(hint, 1)) / 2), 176, '#c8b49a', 1);
  }
  const go = 'ENTER STARTS';
  const goColor = Math.floor(meta.frame / 30) % 2 === 0 ? '#fff6d2' : '#8a6340';
  drawText(ctx, go, Math.floor((WORLD_W - textWidth(go, 2)) / 2), 190, goColor, 2);
  drawHudPlate(ctx);
  drawText(ctx, `BEST ${String(meta.best || 0).padStart(6, '0')}`, 4, WORLD_H + 8, '#f3e6d0', 1);
  drawText(ctx, 'E  LAYOUT BENCH', 250, WORLD_H + 6, '#ffb15a', 1);
  if (meta.muted) drawText(ctx, 'MUTE', 392, WORLD_H + 16, '#a89078', 1);
}

export function drawOverlay(ctx, kind, meta) {
  ctx.fillStyle = 'rgba(8,5,4,0.78)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  if (kind === 'over') {
    const t = 'GAME OVER';
    drawText(ctx, t, Math.floor((WORLD_W - textWidth(t, 3)) / 2), 70, '#ffd0c0', 3);
    const s = `SCORE ${meta.score}`;
    drawText(ctx, s, Math.floor((WORLD_W - textWidth(s, 2)) / 2), 108, '#fff1d6', 2);
    const mark = `MARK ${meta.letters.join('')}`;
    drawText(ctx, mark, Math.floor((WORLD_W - textWidth(mark, 2)) / 2), 140, '#ffb15a', 2);
    drawText(ctx, 'TYPE THREE LETTERS', Math.floor((WORLD_W - textWidth('TYPE THREE LETTERS', 1)) / 2), 168, '#f3e6d0', 1);
    drawText(ctx, 'ENTER CONTINUES    ESC TITLE', Math.floor((WORLD_W - textWidth('ENTER CONTINUES    ESC TITLE', 1)) / 2), 186, '#c8b49a', 1);
    drawCaret(ctx, meta, 'over');
    if (meta.board) {
      meta.board.slice(0, 4).forEach((row, i) => {
        const line = `${row.name}  ${String(row.score).padStart(6, '0')}`;
        drawText(ctx, line, Math.floor((WORLD_W - textWidth(line, 1)) / 2), 206 + i * 12, '#a89078', 1);
      });
    }
  } else if (kind === 'win') {
    const t = 'THE GLAZE IS YOURS';
    drawText(ctx, t, Math.floor((WORLD_W - textWidth(t, 2)) / 2), 78, '#fff1d6', 2);
    const a = 'THE WARDENS CAN KEEP THE BRICKS.';
    drawText(ctx, a, Math.floor((WORLD_W - textWidth(a, 1)) / 2), 112, '#ffb15a', 1);
    const s = `SCORE ${meta.score}`;
    drawText(ctx, s, Math.floor((WORLD_W - textWidth(s, 2)) / 2), 140, '#fff6d2', 2);
    const mark = `MARK ${meta.letters.join('')}`;
    drawText(ctx, mark, Math.floor((WORLD_W - textWidth(mark, 1)) / 2), 170, '#f3e6d0', 1);
    drawText(ctx, 'ENTER RETURNS', Math.floor((WORLD_W - textWidth('ENTER RETURNS', 1)) / 2), 196, '#c8b49a', 1);
    drawCaret(ctx, meta, 'win');
  }
}

function drawCaret(ctx, meta, kind) {
  if (!Number.isInteger(meta.letterAt)) return;
  if (Math.floor((meta.frame || 0) / 16) % 2) return;
  const scale = kind === 'over' ? 2 : 1;
  const y = kind === 'over' ? 140 : 170;
  const shown = `MARK ${meta.letters.join('')}`;
  const start = Math.floor((WORLD_W - textWidth(shown, scale)) / 2);
  const x = start + textWidth('MARK ', scale) + meta.letterAt * 6 * scale;
  ctx.fillStyle = '#fff1d6';
  ctx.fillRect(x, y + 7 * scale, 5 * scale, Math.max(1, scale));
}

const BRUSHES = ['.', '#', '=', 'H', '-', '%', '*', '$', '@', 'W', 'M', '^'];

function editorView(rows) {
  const grid = rows.map((row) => [...row].map((ch) => {
    if (ch === '#') return 'clay';
    if (ch === '=') return 'rock';
    if (ch === 'H' || ch === 'P' || ch === '&') return 'ladder';
    if (ch === '-' || ch === '^' || ch === '+') return 'rope';
    if (ch === '%') return 'crust';
    if (ch === '*') return 'exit';
    return 'empty';
  }));
  return { grid, holes: [], exitOpen: false };
}

export function drawEditor(ctx, ed, frame) {
  const view = editorView(ed.rows);
  ctx.fillStyle = '#120e0c';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(ensureKiln(), 0, 0);
  drawEmbers(ctx, frame || 0);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = ed.rows[r][c];
      const x = c * T;
      const y = r * T;
      if (ch === '#') drawClay(ctx, view, c, r);
      else if (ch === '=') drawRock(ctx, view, c, r);
      else if (ch === '%') drawCrust(ctx, c, r);
      else if (ch === 'H' || ch === 'P' || ch === '&') drawLadder(ctx, x, y, false, frame);
      else if (ch === '-' || ch === '^' || ch === '+') drawRope(ctx, view, c, r);
      else if (ch === '*') drawExitMark(ctx, c, r, false, frame);
      if (ch === '$' || ch === 'M' || ch === '+' || ch === '&') drawCoin(ctx, { x, y, c }, frame, ch === 'M');
      if (ch === '@' || ch === '^' || ch === 'P') blit(ctx, x, y, NIM_IDLE, NIM, false);
      if (ch === 'W' || ch === 'M') blit(ctx, x, y, WARDENS[0].idle, WARDENS[0].map, false);
      if (c === ed.c && r === ed.r) {
        ctx.strokeStyle = '#fff1d6';
        ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
      }
    }
  }
  if (ed.note) drawText(ctx, ed.note, 8, 8, '#fff1d6', 1);
  drawHudPlate(ctx);
  const brush = BRUSHES[ed.brush % BRUSHES.length];
  drawText(ctx, `BRUSH ${brushName(brush)}`, 4, WORLD_H + 6, '#f3e6d0', 1);
  drawText(ctx, 'P PLAYS   ESC TITLE', 250, WORLD_H + 6, '#ffb15a', 1);
  drawText(ctx, 'SPACE PAINTS   Z X BRUSH', 4, WORLD_H + 16, '#c8b49a', 1);
}

function brushName(ch) {
  return ({
    '.': 'AIR', '#': 'CLAY', '=': 'IRON', H: 'RUNG', '-': 'ROPE', '%': 'CRUST',
    '*': 'MOUTH', $: 'GLAZE', '@': 'NIM', W: 'WARDEN', M: 'POCKET', '^': 'NIM ROPE',
  })[ch] || ch;
}

export { BRUSHES };
