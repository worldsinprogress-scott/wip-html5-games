/* Cinder Line — a color-vector rail shooter. Original ships and story. */
(() => {
  const { canvas, ctx, view, resize, clear, stroke, seg, text } = Draw;

  const KEY = "cinder-line-scores-v1";
  const GRID_Y = -2.45;
  const LIMIT_X = 18;
  const LIMIT_Y = 12;
  const THROAT_R = 9.2;
  const THROAT_CAP = THROAT_R - 0.85;
  const RIB_CORE = 5.5;
  const RIB_GAP_MAX = 8.6;
  const RIB_BAR_IN = 2.55;
  const RIB_BAR_OUT = 8.15;
  const RIB_AIM = 5.0;

  const DIFFS = {
    hold: { id: "hold", label: "HOLD", vanes: 8, speed: 0.84, count: 0.8, window: 0.28, score: 1, iris: 4.0 },
    burn: { id: "burn", label: "BURN", vanes: 6, speed: 1, count: 1, window: 0, score: 1, iris: 3.1 },
    ash: { id: "ash", label: "ASH", vanes: 4, speed: 1.16, count: 1.2, window: -0.16, score: 2, iris: 2.1 },
  };
  const DIFF_ORDER = ["hold", "burn", "ash"];

  const PHASES = [
    { id: "halo", title: "THE HALO", sub: "SHOOT THEIR CINDERS", radio: "ASH THREE. THE HEARTH IS ON THE LANE." },
    { id: "rake", title: "THE RAKE", sub: "THREAD THE COMB", radio: "RAKE AHEAD. SLIDE THE GAP." },
    { id: "plate", title: "THE PLATE", sub: "TAKE THE CROWNS", radio: "PLATE FACE. KNOCK THE CROWNS OFF." },
    { id: "cork", title: "THE CORK", sub: "RIDE THE EYE", radio: "CORKSCREW. STAY IN THE EYE." },
    { id: "split", title: "THE SPLIT", sub: "PICK A CHUTE", radio: "LANE SPLITS. COMMIT." },
    { id: "drift", title: "THE DRIFT", sub: "CUT THE EIGHTS", radio: "DRIFT FIELD. THEY LOOP." },
    { id: "throat", title: "THE THROAT", sub: "WEAVE, THEN SNUFF THE KILN", radio: "THROAT'S OPEN. WEAVE THE RIBS." },
  ];

  const state = {
    mode: "attract",
    phase: "halo",
    wave: 1,
    diff: DIFFS.burn,
    score: 0,
    vanes: 6,
    maxVanes: 6,
    hurts: 0,
    clock: 0,
    run: 0,
    demo: false,
    demoT: 0,
    attractT: 0,
    attractPage: 0,
    announceT: 0,
    announceTitle: "",
    announceSub: "",
    tallyT: 0,
    tallyLines: [],
    deadT: 0,
    boomT: 0,
    slamT: 0,
    invuln: 0,
    shake: 0,
    flash: 0,
    flashColor: "#fff",
    fireCd: 0,
    radio: "",
    radioT: 0,
    chain: 0,
    lastKill: -10,
    crownsGot: 0,
    crownsTotal: 0,
    throatShots: 0,
    silent: true,
    irisHot: false,
    irisT: 0,
    irisTol: 3.1,
    spawnI: 0,
    script: [],
    scriptEnd: 20,
    throatLen: 80,
    holding: false,
    aimLive: false,
    muted: false,
    paused: false,
    letters: ["A", "A", "A"],
    letterI: 0,
    overRank: 0,
    yoke: { x: 0, y: 0 },
    want: { x: 0, y: 0 },
    pointer: { x: 0, y: 0 },
    keys: {},
    bolts: [],
    popups: [],
    ents: [],
    stars: [],
    forceAI: false,
    fast: 1,
  };

  const player = { x: 0, y: 0 };
  const cam = { x: 0, y: 0 };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hypot(x, y) { return Math.hypot(x, y); }
  function damp(a, b, rate, dt) { return b + (a - b) * Math.exp(-rate * dt); }
  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function hexA(i) { return -Math.PI / 6 + i * (Math.PI / 3); }
  function choice(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function loadScores() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(s) && s.length) return s.slice(0, 8);
    } catch (err) { /* empty board */ }
    return [
      { name: "ASH", score: 85000 },
      { name: "NIL", score: 62000 },
      { name: "VES", score: 41000 },
      { name: "MOTE", score: 28000 },
      { name: "QUILL", score: 15000 },
    ];
  }
  function saveScores(rows) {
    try { localStorage.setItem(KEY, JSON.stringify(rows.slice(0, 8))); } catch (err) { /* private mode */ }
  }

  for (let i = 0; i < 260; i++) {
    state.stars.push({
      x: (Math.random() - 0.5) * 180,
      y: (Math.random() - 0.5) * 110,
      z: 2 + Math.random() * 90,
      c: Math.random() < 0.14 ? "#ffb14a" : Math.random() < 0.5 ? "#9eefff" : "#f4f7ff",
      v: 0.35 + Math.random() * 0.9,
    });
  }

  function focal() { return view.focal; }
  function project(x, y, z) {
    const dz = Math.max(0.55, z);
    const f = focal();
    return {
      x: view.cx + (x - cam.x) * f / dz,
      y: view.cy - (y - cam.y) * f / dz,
      s: f / dz,
    };
  }
  function aimPoint() {
    return project(player.x, player.y, 22);
  }
  function syncCam(dt) {
    const menu = state.mode === "attract" || state.mode === "initials" || state.mode === "over";
    const tx = menu ? 0 : player.x;
    const ty = menu ? 0 : player.y;
    const err = Math.hypot(tx - cam.x, ty - cam.y);
    const rate = err < 1.8 ? 14 : 5;
    cam.x = damp(cam.x, tx, rate, dt);
    cam.y = damp(cam.y, ty, rate, dt);
  }
  function line3(a, b, color, width) {
    const NEAR = 0.55;
    let a0 = a, b0 = b;
    if (a0[2] < NEAR && b0[2] < NEAR) return;
    if (a0[2] < NEAR || b0[2] < NEAR) {
      const t = (NEAR - a0[2]) / (b0[2] - a0[2]);
      const p = [
        a0[0] + (b0[0] - a0[0]) * t,
        a0[1] + (b0[1] - a0[1]) * t,
        NEAR,
      ];
      if (a0[2] < NEAR) a0 = p;
      else b0 = p;
    }
    const pa = project(a0[0], a0[1], a0[2]);
    const pb = project(b0[0], b0[1], b0[2]);
    const clipped = a0[2] <= NEAR + 0.02 || b0[2] <= NEAR + 0.02;
    if (clipped) {
      const dx = pa.x - pb.x;
      const dy = pa.y - pb.y;
      const limit = Math.min(view.w, view.h) * 0.72;
      if (dx * dx + dy * dy > limit * limit) return;
    }
    const zmid = (a0[2] + b0[2]) * 0.5;
    const fade = clamp(1.08 - zmid / 260, 0.78, 1);
    const w = (width || 1.25) * (0.9 + 0.12 * fade);
    seg(pa.x, pa.y, pb.x, pb.y, color, w, fade);
  }

  function say(msg, t) {
    state.radio = msg;
    state.radioT = t || 2.8;
  }
  function addScore(n, ent, label) {
    const v = Math.round(n * state.diff.score);
    state.score += v;
    if (ent) {
      const p = project(ent.x, ent.y, Math.max(ent.z, 2));
      popup(p.x, p.y, label || String(v));
    }
    return v;
  }
  function popup(x, y, label) {
    state.popups.push({ x, y, label, life: 0.85 });
    if (state.popups.length > 10) state.popups.shift();
  }
  function noteChain() {
    if (state.clock - state.lastKill < 1.15) state.chain += 1;
    else state.chain = 1;
    state.lastKill = state.clock;
    if (state.chain >= 2) {
      const bonus = 200 * state.chain;
      state.score += Math.round(bonus * state.diff.score);
      popup(view.cx, view.cy - 46, "CHAIN " + state.chain);
    }
  }

  const BURST_COLS = ["#ff4ad8", "#ffb020", "#49f0ff", "#7cff6b", "#ff3355", "#fff6c8"];

  function burst(x, y, z, color, n, power) {
    const count = Math.max(14, n);
    const scale = 0.55 + (power || 6) / 10;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const len = (0.85 + Math.random() * 1.7) * scale;
      const sp = (0.35 + Math.random() * 0.7) * (power || 6);
      state.ents.push({
        type: "frag",
        x, y, z,
        x2: Math.cos(ang) * len,
        y2: Math.sin(ang) * len * 0.7,
        z2: (Math.random() - 0.5) * len * 0.4,
        vx: Math.cos(ang) * sp * 0.28,
        vy: Math.sin(ang) * sp * 0.18,
        vz: (Math.random() - 0.45) * sp * 0.2,
        life: 0.32 + Math.random() * 0.28,
        color: i % 4 === 0 ? color : BURST_COLS[i % BURST_COLS.length],
      });
    }
    state.ents.push({ type: "bloom", x, y, z, life: 0.22, life0: 0.22, color: "#fff", sides: 6 });
    state.ents.push({ type: "bloom", x, y, z, life: 0.4, life0: 0.4, color, sides: 10 });
  }

  function hurt() {
    if (state.invuln > 0 || state.mode !== "play") return;
    state.hurts += 1;
    state.shake = 1;
    state.flash = 1;
    state.flashColor = "#fff";
    if (state.vanes > 0) {
      state.vanes -= 1;
      state.invuln = 0.62;
      AudioBus.hit();
      if (state.vanes === 1) say("LAST VANE.");
      if (state.vanes === 0) say("VANES GONE.");
    } else {
      die();
    }
  }

  function die() {
    if (state.mode === "dead" || state.mode === "initials" || state.mode === "over") return;
    state.mode = "dead";
    state.deadT = 1.7;
    state.shake = 1.4;
    state.flash = 1;
    AudioBus.explode();
    burst(player.x, player.y, 1.4, "#ffd27a", 22, 9);
    burst(player.x, player.y, 1.6, "#fff", 8, 4);
  }

  

  function loop3(pts, color, width) {
    for (let i = 0; i < pts.length; i++) line3(pts[i], pts[(i + 1) % pts.length], color, width);
  }
  function loft(a, b, color, width) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) line3(a[i], b[i], color, width);
  }
  function station(P, z, rx, ry, n, rot) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + i * Math.PI * 2 / n;
      pts.push(P(Math.cos(a) * rx, Math.sin(a) * ry, z));
    }
    return pts;
  }

  function drawSpark(e) {
    if (e.z < 3.6) return;
    const s = e.scale || 1;
    const bob = Math.sin(e.age * 2.2) * 0.08 * s;
    const P = (px, py, pz) => [e.x + px * s, e.y + bob + py * s, e.z + pz * s];
    const col = e.flash > 0 ? "#fff" : (e.color || "#46ff78");
    const hot = e.flash > 0 ? "#fff" : "#d8ffc8";
    const edge = e.flash > 0 ? "#fff" : (e.accent || "#e4ff6a");
    const nose = P(0, 0, -0.62);
    const bow = station(P, -0.34, 0.2, 0.26, 5, 0.4);
    const mid = station(P, 0.05, 0.36, 0.4, 5, 0.4);
    const stern = station(P, 0.42, 0.16, 0.18, 5, 0.4);
    const tail = P(0, 0.02, 0.68);
    loop3(bow, col, 1.35);
    loop3(mid, col, 1.5);
    loop3(stern, hot, 1.25);
    loft(bow, mid, col, 1.15);
    loft(mid, stern, hot, 1.05);
    bow.forEach((p) => line3(nose, p, col, 1.15));
    stern.forEach((p) => line3(p, tail, hot, 1.05));
    line3(P(0, 0.55, 0.02), mid[0], edge, 1.3);
    line3(P(0, 0.55, 0.02), P(-0.16, 0.28, -0.12), hot, 1.15);
    line3(P(0, 0.55, 0.02), P(0.16, 0.28, -0.12), hot, 1.15);
    line3(P(-0.16, 0.28, -0.12), P(0.16, 0.28, -0.12), hot, 1.05);
    const top = [P(-0.36, 0.2, -0.1), P(-2.75, 0.34, -0.02), P(-2.35, 0.02, 0.22), P(-0.34, -0.02, 0.2)];
    const bot = [P(-0.36, 0.02, -0.06), P(-2.55, 0.08, 0.02), P(-2.2, -0.16, 0.26), P(-0.34, -0.18, 0.22)];
    loop3(top, col, 1.55);
    loop3(bot, edge, 1.3);
    loft(top, bot, hot, 1.15);
    line3(top[0], top[2], edge, 1.1);
    line3(top[1], bot[3], hot, 1.05);
    line3(top[1], tail, edge, 1.05);
    const hookA = [P(0.32, 0.12, 0), P(1.15, 0.48, 0.06), P(1.7, 0.16, 0.22), P(0.95, -0.02, 0.36)];
    const hookB = [P(0.32, -0.02, 0.06), P(1.05, 0.28, 0.12), P(1.55, 0.02, 0.28), P(0.85, -0.16, 0.4)];
    for (let i = 0; i < 3; i++) {
      line3(hookA[i], hookA[i + 1], col, 1.4);
      line3(hookB[i], hookB[i + 1], edge, 1.25);
      line3(hookA[i], hookB[i], hot, 1.1);
    }
    line3(hookA[3], hookB[3], hot, 1.1);
    line3(hookA[3], tail, col, 1.15);
    line3(hookB[3], tail, edge, 1.1);
    const jet = [P(-0.14, 0.1, 0.52), P(0, 0.22, 0.86), P(0.14, 0.1, 0.52)];
    line3(jet[0], jet[1], edge, 1.3);
    line3(jet[2], jet[1], edge, 1.3);
    line3(jet[0], jet[2], hot, 1.05);
  }

  function drawWarden(e) {
    if (e.z < 3.6) return;
    const s = e.scale || 1;
    const P = (px, py, pz) => [e.x + px * s, e.y + py * s, e.z + pz * s];
    const col = e.flash > 0 ? "#fff" : "#ff4ae0";
    const hot = e.flash > 0 ? "#fff" : "#ffd4f6";
    const nose = P(0, 0.04, -0.92);
    const tail = P(0, 0.04, 0.78);
    const front = [P(0, 0.62, -0.38), P(0.72, -0.02, -0.22), P(0, -0.46, -0.16), P(-0.72, -0.02, -0.22)];
    const back = [P(0, 0.48, 0.42), P(0.55, 0, 0.5), P(0, -0.34, 0.48), P(-0.55, 0, 0.5)];
    loop3(front, col, 1.5);
    loop3(back, col, 1.35);
    loft(front, back, hot, 1.2);
    front.forEach((p) => line3(nose, p, hot, 1.2));
    back.forEach((p) => line3(p, tail, col, 1.1));
    line3(front[0], front[2], hot, 1.05);
    line3(back[1], back[3], hot, 1.05);
    const spin = e.age * 1.2;
    const bandF = [];
    const bandB = [];
    const core = [];
    for (let i = 0; i < 8; i++) {
      const a = spin + i * Math.PI / 4;
      bandF.push(P(Math.cos(a) * 1.35, Math.sin(a) * 0.86, -0.08));
      bandB.push(P(Math.cos(a) * 1.35, Math.sin(a) * 0.86, 0.22));
      if (i % 2 === 0) core.push(P(Math.cos(a) * 0.48, Math.sin(a) * 0.3, 0.06));
    }
    loop3(bandF, col, 1.55);
    loop3(bandB, col, 1.4);
    loft(bandF, bandB, hot, 1.15);
    for (let i = 0; i < 8; i += 2) line3(bandF[i], P(Math.cos(spin + i * Math.PI / 4) * 0.42, Math.sin(spin + i * Math.PI / 4) * 0.26, 0.06), "#fff", 1.05);
    loop3(core, "#fff", 1.2);
    line3(P(-0.22, 0.06, 0.58), P(0, 0.2, 0.98), hot, 1.25);
    line3(P(0.22, 0.06, 0.58), P(0, 0.2, 0.98), hot, 1.25);
  }

  function drawBarge(e) {
    if (e.z < 3.6) return;
    const s = e.scale || 1.5;
    const col = e.flash > 0 ? "#fff" : "#ffb43a";
    const z0 = e.z - 0.55 * s;
    const z1 = e.z + 0.62 * s;
    const x0 = e.x - 1.15 * s;
    const x1 = e.x + 1.15 * s;
    const y0 = e.y - 0.45 * s;
    const y1 = e.y + 0.55 * s;
    const corners = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => {
      line3(corners[a], corners[b], col, 1.5);
    });
    const inset = 0.62;
    const inner = corners.map((p) => [
      e.x + (p[0] - e.x) * inset,
      e.y + (p[1] - e.y) * inset,
      e.z + (p[2] - e.z) * inset,
    ]);
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => {
      line3(inner[a], inner[b], "#ffe7b0", 1.05);
    });
    for (let i = 0; i < 8; i++) line3(corners[i], inner[i], "#ffd27a", 1);
    line3(corners[0], corners[2], "#ffe7b0", 1.05);
    line3(corners[1], corners[3], "#ffe7b0", 1.05);
    const keel = [e.x, y1 + 0.15 * s, e.z];
    line3([e.x, y1, z0], keel, "#ffe14a", 1.45);
    line3(keel, [e.x, y1, z1], "#ffe14a", 1.45);
    line3([e.x - 0.35 * s, y1, e.z], keel, "#ffd27a", 1.1);
    line3([e.x + 0.35 * s, y1, e.z], keel, "#ffd27a", 1.1);
    line3([e.x - 0.42 * s, y0, z1], [e.x, y0 - 0.28 * s, z1 + 0.28 * s], "#ffb020", 1.25);
    line3([e.x + 0.42 * s, y0, z1], [e.x, y0 - 0.28 * s, z1 + 0.28 * s], "#ffb020", 1.25);
  }

  function drawMarrow(x, y, z, rot, scale, color) {
    const v = [
      [0, 0, 2.5],
      [0, 0.26, 0.2],
      [-0.22, 0, 0.45],
      [0.22, 0, 0.45],
      [0, -0.18, 0.15],
      [0, 0.08, -1.85],
      [-0.7, 0.02, -1.3],
      [0.7, 0.02, -1.3],
      [-1.15, -0.08, 1.05],
      [1.15, -0.08, 1.05],
      [0, 0.7, -0.2],
    ].map((p) => {
      let px = p[0] * scale, py = p[1] * scale, pz = p[2] * scale;
      const cy = Math.cos(rot), sy = Math.sin(rot);
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      return [x1 + x, py + y, z1 + z];
    });
    const edges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [3, 5], [4, 5], [2, 8], [8, 0], [3, 9], [9, 0], [6, 5], [7, 5], [6, 2], [7, 3], [1, 10], [10, 5], [8, 5], [9, 5], [6, 8], [7, 9], [4, 10], [2, 4], [3, 4], [1, 4], [2, 3], [6, 7], [8, 9], [1, 2], [1, 3]];
    edges.forEach(([a, b]) => line3(v[a], v[b], color, 1.4));
    line3(v[8], [v[8][0], v[8][1] - 0.12 * scale, v[8][2] - 0.35 * scale], "#ffb020", 1.15);
    line3(v[9], [v[9][0], v[9][1] - 0.12 * scale, v[9][2] - 0.35 * scale], "#ffb020", 1.15);
  }

  function spawnFire(e, spread, err) {
    if (state.ents.filter((n) => n.type === "fireball").length >= 9) return;
    const dx = player.x - e.x + (Math.random() - 0.5) * err + (spread || 0);
    const dy = player.y - e.y + (Math.random() - 0.5) * err * 0.65;
    const dz = -e.z;
    const mag = Math.hypot(dx, dy, dz) || 1;
    const sp = (30 + state.wave * 1.6) * state.diff.speed;
    state.ents.push({
      type: "fireball",
      hittable: true,
      x: e.x, y: e.y, z: Math.max(2, e.z - 1.2),
      vx: dx / mag * sp,
      vy: dy / mag * sp,
      vz: dz / mag * sp,
      hp: 1,
      hit: 0.45,
      score: 100,
      age: 0,
      color: "#ffb020",
    });
    AudioBus.chip();
  }

  function makeSpark(x, y, amp) {
    return {
      type: "spark", ship: true, hittable: true,
      x, y, z: 26 + Math.random() * 6,
      x0: x, y0: y,
      amp: amp || 2.4,
      freq: 0.85 + Math.random() * 0.5,
      phase: Math.random() * 6,
      vz: -(15 + state.wave * 1.35) * state.diff.speed,
      hp: 1, hit: 2.6, score: 1000,
      color: "#46ff78", accent: "#e4ff6a",
      scale: 2.7,
      path: "weave",
      age: 0, fireCd: 1.1 + Math.random() * 0.8, windup: 0, flash: 0,
    };
  }
  function makeWarden() {
    return {
      type: "warden", ship: true, hittable: true,
      x: 0, y: 0.6, z: 86,
      x0: 0, y0: 0.8,
      amp: 2.4, freq: 0.45, phase: 0,
      vz: -(8.5 + state.wave * 0.45) * state.diff.speed,
      hp: 3 + Math.min(3, state.wave - 1),
      hit: 3.1, score: 8000, chip: 2000,
      scale: 1.85,
      age: 0, fireCd: 1.5, windup: 0, flash: 0, leaving: false,
    };
  }
  function makeBarge(x, y) {
    return {
      type: "barge", ship: true, hittable: true,
      x, y, z: 90,
      x0: x, y0: y, amp: 1.3, freq: 0.3, phase: 1,
      vz: -(10 + state.wave) * state.diff.speed,
      hp: 3, hit: 2.9, score: 2500, chip: 400,
      scale: 1.75,
      path: "weave",
      age: 0, fireCd: 1.8, windup: 0, flash: 0,
    };
  }
  function makeSpool(ev) {
    return {
      type: "spool", ship: true, hittable: true,
      path: "helix",
      x: 0, y: 0, z: 28 + Math.random() * 4,
      x0: ev.x || 0, y0: ev.y || 0,
      amp: ev.amp || 5.6,
      freq: ev.freq || 1.35,
      phase: Math.random() * 6,
      dir: ev.dir || 1,
      vz: -(13 + state.wave * 0.8) * state.diff.speed,
      hp: 1, hit: 2.3, score: 1200,
      scale: 1.45,
      age: 0, fireCd: 1.45, windup: 0, flash: 0,
      color: "#d27bff",
    };
  }
  function makeSieve(ev) {
    return {
      type: "sieve", ship: true, hittable: true,
      path: "eight",
      x: ev.x, y: ev.y, z: 30 + Math.random() * 5,
      x0: ev.x, y0: ev.y,
      amp: ev.amp || 3.4,
      freq: 0.95 + Math.random() * 0.25,
      phase: Math.random() * 6,
      vz: -(11 + state.wave * 0.7) * state.diff.speed,
      hp: 1, hit: 2.2, score: 1000,
      scale: 1.5,
      age: 0, fireCd: 1.7, windup: 0, flash: 0,
      color: "#e4ff6a",
    };
  }
  function makeMote(ev) {
    return {
      type: "mote", ship: true, hittable: true,
      path: "bob",
      gun: false,
      x: ev.x, y: ev.y, z: 24 + Math.random() * 6,
      x0: ev.x, y0: ev.y,
      amp: ev.amp || 2.6,
      freq: 1.4,
      phase: Math.random() * 4,
      vz: -(9 + state.wave * 0.5) * state.diff.speed,
      hp: 1, hit: 1.5, score: 600,
      age: 0, fireCd: 9, windup: 0, flash: 0,
      color: "#ffb43a",
    };
  }

  function buildScript() {
    const ev = [];
    const n = Math.max(4, Math.round((5 + state.wave * 2) * state.diff.count));
    const gap = Math.max(0.62, 1.45 - state.wave * 0.08);
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const kind = state.wave > 1 && i % 6 === 5 ? "barge" : "spark";
      ev.push({
        t: 0.45 + i * gap,
        kind,
        x: side * (4 + (i % 4) * 2.8),
        y: ((i % 5) - 2) * 1.8,
        amp: 2.4 + (i % 3) * 1.05,
      });
    }
    ev.push({ t: Math.min(ev[ev.length - 1].t, 3.2) + 1.4, kind: "warden" });
    state.script = ev;
    state.scriptEnd = ev[ev.length - 1].t + 7.5;
    state.spawnI = 0;
  }

  function buildPlate() {
    const count = Math.max(6, Math.round((7 + state.wave * 2) * state.diff.count));
    const spacing = Math.max(10, 15.5 - state.wave * 0.7);
    state.crownsTotal = count;
    state.crownsGot = 0;
    for (let i = 0; i < count; i++) {
      const lane = (i % 2 === 0 ? -1 : 1) * (6 + (i % 4) * 3.2);
      const centerish = state.wave >= 3 && i % 5 === 4;
      state.ents.push({
        type: "spire",
        anchored: true,
        z0: 26 + i * spacing,
        x: centerish ? (i % 2 === 0 ? -3.2 : 3.2) : lane,
        y: GRID_Y,
        z: 26 + i * spacing,
        h: 0.15,
        hMax: 5.6,
        hittable: false,
        deadCrown: false,
        hp: 1,
        hit: 1.15,
        fireCd: 0.8 + Math.random(),
        windup: 0,
        flash: 0,
        didHit: false,
        spin: Math.random() * 6,
      });
    }
    const bunkers = state.wave === 1 ? 3 : Math.round((3 + state.wave) * state.diff.count);
    for (let i = 0; i < bunkers; i++) {
      state.ents.push({
        type: "bunker",
        anchored: true,
        z0: 34 + i * (spacing * 1.35),
        x: (i % 2 === 0 ? 1 : -1) * (8 + (i % 3) * 3.5),
        y: GRID_Y + 0.35,
        z: 40,
        hittable: false,
        hp: 1,
        hit: 1.3,
        score: 200,
        fireCd: 1.2,
        windup: 0,
        flash: 0,
        didHit: false,
        removeAt: 0,
      });
    }
    const last = 26 + (count - 1) * spacing;
    state.scriptEnd = last + 26;
  }

  function buildThroat() {
    const n = Math.max(4, Math.round((4 + state.wave) * state.diff.count));
    const spacing = Math.max(12, 18 - state.wave * 0.8);
    for (let i = 0; i < n; i++) {
      const centerBlock = state.wave >= 2 && i % 3 === 2;
      state.ents.push({
        type: "rib",
        anchored: true,
        z0: 28 + i * spacing,
        z: 30,
        gap: (i * 1.35 + state.wave) % (Math.PI * 2),
        width: Math.max(1.05, 2.15 - state.wave * 0.12),
        centerBlock,
        passed: false,
        x: 0, y: 0,
      });
    }
    if (state.wave >= 2) {
      const tn = Math.round((2 + state.wave) * state.diff.count);
      for (let i = 0; i < tn; i++) {
        const ang = hexA(i % 6);
        state.ents.push({
          type: "turret",
          anchored: true,
          z0: 32 + i * spacing * 0.92,
          ang,
          x: Math.cos(ang) * THROAT_R * 0.94,
          y: Math.sin(ang) * THROAT_R * 0.94,
          z: 40,
          hittable: false,
          hp: 1,
          hit: 0.7,
          score: 150,
          fireCd: 1.4,
          windup: 0,
          flash: 0,
          dead: false,
        });
      }
    }
    state.throatLen = 28 + (n - 1) * spacing + 34;
    state.irisHot = false;
    state.irisT = 0;
    state.throatShots = 0;
    state.silent = true;
    state.irisTol = state.diff.iris;
  }

  function buildRake() {
    const n = Math.max(4, Math.round((4 + state.wave) * state.diff.count));
    const spacing = Math.max(14, 20 - state.wave * 0.55);
    for (let i = 0; i < n; i++) {
      state.ents.push({
        type: "comb",
        anchored: true,
        z0: 24 + i * spacing,
        z: 30,
        y: ((i % 3) - 1) * 3.2,
        gapW: Math.max(5.4, 7.6 - state.wave * 0.32),
        slide: 0.85 + (i % 2) * 0.28,
        phase: i * 1.7,
        passed: false,
        x: 0,
      });
    }
    const tn = Math.max(3, Math.round((3 + state.wave) * state.diff.count));
    for (let i = 0; i < tn; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      state.ents.push({
        type: "tine", ship: true, hittable: true,
        path: "rake",
        x: side * 14, y: ((i % 4) - 1.5) * 2.2, z: 32 + i * spacing * 0.8,
        x0: side * 14, y0: ((i % 4) - 1.5) * 2.2,
        amp: 2.1, freq: 0.85 + (i % 3) * 0.2, phase: i * 0.8,
        vz: -(12 + state.wave) * state.diff.speed,
        hp: 1, hit: 1.35, score: 800,
        age: 0, fireCd: 1.8 + i * 0.15, windup: 0, flash: 0,
        color: "#ff5a48",
      });
    }
    state.scriptEnd = 24 + (n - 1) * spacing + 24;
  }

  function buildCork() {
    const ev = [];
    const n = Math.max(4, Math.round((5 + state.wave) * state.diff.count));
    const gap = Math.max(0.7, 1.5 - state.wave * 0.08);
    for (let i = 0; i < n; i++) {
      ev.push({
        t: 0.4 + i * gap,
        kind: "spool",
        x: 0,
        y: 0,
        amp: 5.4 + (i % 3) * 1.15,
        freq: 1.25 + (i % 2) * 0.35,
        dir: i % 2 === 0 ? 1 : -1,
      });
    }
    state.script = ev;
    state.scriptEnd = ev[ev.length - 1].t + 8;
    state.spawnI = 0;
  }

  function buildSplit() {
    const n = Math.max(4, Math.round((4 + state.wave) * state.diff.count));
    const spacing = Math.max(12, 17 - state.wave * 0.45);
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      const y0 = ((i % 3) - 1) * 2.6;
      state.ents.push({
        type: "courier", ship: true, hittable: true, anchored: true,
        path: "slash",
        z0: 34 + i * spacing,
        z: 40,
        zSpan: 46,
        x0: fromLeft ? -11 : 11,
        y0,
        x1: fromLeft ? 10 : -10,
        y1: -y0 * 0.65,
        x: fromLeft ? -11 : 11,
        y: y0,
        hp: 1, hit: 2.2, score: 1200,
        age: 0, fireCd: 1.5, windup: 0, flash: 0,
        color: "#49f0ff",
      });
    }
    state.scriptEnd = 34 + (n - 1) * spacing + 28;
  }

  function buildDrift() {
    const ev = [];
    const n = Math.max(4, Math.round((5 + state.wave) * state.diff.count));
    const gap = Math.max(0.68, 1.35 - state.wave * 0.07);
    for (let i = 0; i < n; i++) {
      const mote = i % 4 === 3;
      ev.push({
        t: 0.35 + i * gap,
        kind: mote ? "mote" : "sieve",
        x: ((i % 5) - 2) * 3.1,
        y: ((i % 3) - 1) * 2.3,
        amp: mote ? 2.4 + (i % 2) : 3.2 + (i % 3) * 0.7,
      });
    }
    state.script = ev;
    state.scriptEnd = ev[ev.length - 1].t + 8.5;
    state.spawnI = 0;
  }

  function phaseInfo(name) {
    return PHASES.find((p) => p.id === name) || PHASES[0];
  }

  function pushScripted(ev) {
    if (ev.kind === "warden") {
      state.ents.push(makeWarden());
      say("WARDEN ON THE WIRE.");
    } else if (ev.kind === "barge") {
      state.ents.push(makeBarge(ev.x, ev.y));
    } else if (ev.kind === "spool") {
      state.ents.push(makeSpool(ev));
    } else if (ev.kind === "sieve") {
      state.ents.push(makeSieve(ev));
    } else if (ev.kind === "mote") {
      state.ents.push(makeMote(ev));
    } else {
      state.ents.push(makeSpark(ev.x, ev.y, ev.amp));
    }
  }

  function beginPhase(name, immediate) {
    const info = phaseInfo(name);
    const id = info.id;
    state.phase = id;
    state.clock = 0;
    state.run = 0;
    state.spawnI = 0;
    state.irisHot = false;
    state.script = [];
    state.bolts.length = 0;
    state.ents = state.ents.filter((e) => e.type === "frag" || e.type === "bloom");
    if (id === "halo") buildScript();
    else if (id === "rake") buildRake();
    else if (id === "plate") buildPlate();
    else if (id === "cork") buildCork();
    else if (id === "split") buildSplit();
    else if (id === "drift") buildDrift();
    else buildThroat();
    state.announceTitle = info.title;
    state.announceSub = id === "halo" && state.wave > 1 ? "THEY COME BACK HOTTER" : info.sub;
    if (id === "halo" && state.wave > 1) say("HALO AGAIN. HOLD STEADY.");
    else say(info.radio);
    state.mode = immediate ? "play" : "announce";
    state.announceT = immediate ? 0 : 2.15;
    state.invuln = Math.max(state.invuln, 0.7);
    if (id === "throat") {
      state.yoke.x = 0;
      state.yoke.y = 0;
      state.want.x = 0;
      state.want.y = 0;
      player.x = 0;
      player.y = 0;
      cam.x = 0;
      cam.y = 0;
    }
    if (!immediate) AudioBus.motif();
  }

  function newGame(asDemo) {
    state.demo = !!asDemo;
    state.demoT = 0;
    state.score = 0;
    state.wave = 1;
    state.hurts = 0;
    state.crownsGot = 0;
    state.crownsTotal = 0;
    state.chain = 0;
    state.paused = false;
    state.maxVanes = state.diff.vanes;
    state.vanes = state.diff.vanes;
    state.invuln = 1.1;
    player.x = 0;
    player.y = 0;
    cam.x = 0;
    cam.y = 0;
    state.yoke.x = 0;
    state.yoke.y = 0;
    state.want.x = 0;
    state.want.y = 0;
    beginPhase("halo", false);
  }

  function advance() {
    const i = PHASES.findIndex((p) => p.id === state.phase);
    const next = PHASES[i + 1];
    if (next) beginPhase(next.id, false);
  }

  function resolveIris(hit) {
    if (state.irisHot === "done") return;
    state.irisHot = "done";
    if (hit) {
      AudioBus.boom();
      state.flash = 1;
      state.flashColor = "#fff";
      for (let i = 0; i < 26; i++) {
        burst((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5, 4 + Math.random() * 18, i % 2 ? "#49f0ff" : "#ffb020", 3, 7);
      }
      state.mode = "boom";
      state.boomT = 1.35;
    } else {
      state.mode = "slam";
      state.slamT = 0.48;
      state.shake = 1.3;
      state.flash = 1;
      state.flashColor = "#ff3355";
      AudioBus.hit();
    }
  }

  function openTally() {
    const lines = [];
    const irisPts = addScore(25000, null);
    lines.push(["KILN SNUFFED", irisPts]);
    if (state.silent) {
      const s = addScore(50000, null);
      lines.push(["SILENT RUN", s]);
    }
    const vanePts = addScore(3000 * state.vanes, null);
    lines.push(["VANES LEFT  x" + state.vanes, vanePts]);
    const wavePts = addScore(10000 * state.wave, null);
    lines.push(["WAVE " + state.wave, wavePts]);
    if (state.crownsTotal > 0 && state.crownsGot >= state.crownsTotal) {
      const crowns = addScore(50000, null);
      lines.push(["ALL CROWNS", crowns]);
    }
    state.tallyLines = lines;
    if (state.vanes < state.maxVanes) state.vanes += 1;
    state.mode = "tally";
    state.tallyT = 5.2;
    say("HEARTH DOWN. THE LANE HOLDS.");
  }

  function finishTally() {
    if (state.demo) {
      toAttract();
      return;
    }
    state.wave += 1;
    beginPhase("halo", false);
  }

  function afterSlam() {
    state.mode = "play";
    state.invuln = 0;
    hurt();
    if (state.mode === "dead") return;
    state.silent = false;
    state.throatShots = 99;
    say("IRIS SEALED. TAKE IT AGAIN.");
    state.run = 0;
    state.irisHot = false;
    state.clock = 0;
    for (const e of state.ents) {
      if (e.type === "rib") e.passed = false;
      if (e.type === "fireball" || e.type === "frag" || e.type === "bloom") e.remove = true;
    }
    state.mode = "play";
    state.invuln = Math.max(state.invuln, 0.8);
  }

  function toAttract() {
    state.mode = "attract";
    state.demo = false;
    state.paused = false;
    state.ents = [];
    state.attractT = 0;
    state.holding = false;
  }

  function qualifies() {
    if (state.score <= 0) return false;
    const rows = loadScores();
    return rows.length < 8 || state.score > rows[rows.length - 1].score;
  }

  function commitInitials() {
    const name = state.letters.join("");
    const rows = loadScores();
    rows.push({ name, score: state.score });
    rows.sort((a, b) => b.score - a.score);
    saveScores(rows);
    state.overRank = rows.findIndex((r) => r.name === name && r.score === state.score) + 1;
    state.mode = "over";
  }

  function strike(e) {
    if (!e || e.remove) return;
    if (e.type === "spire") {
      if (e.deadCrown) return;
      e.deadCrown = true;
      e.hittable = false;
      e.flash = 0.16;
      state.crownsGot += 1;
      const pts = 200 * state.crownsGot;
      addScore(pts, e);
      AudioBus.crown();
      burst(e.x, GRID_Y + e.h, e.z, "#ffe14a", 10, 5);
      noteChain();
      return;
    }
    e.hp -= 1;
    e.flash = 0.12;
    if (e.hp > 0) {
      addScore(e.chip || 500, e);
      AudioBus.chip();
      burst(e.x, e.y, e.z, "#fff", 4, 3);
      return;
    }
    addScore(e.score || 100, e);
    AudioBus.explode();
    const col = e.type === "warden" ? "#ff4ad8" : e.type === "barge" ? "#ff8a2a" : e.type === "fireball" ? "#ffb020" : "#ff3a32";
    burst(e.x, e.y, e.z, col, e.type === "warden" ? 16 : 9, e.type === "warden" ? 8 : 5);
    noteChain();
    if (e.type === "turret" || e.type === "bunker") {
      e.dead = true;
      e.hittable = false;
    } else {
      e.remove = true;
    }
  }

  function pickTarget() {
    let best = null;
    let bestKey = 1e9;
    const f = focal();
    for (const e of state.ents) {
      if (!e.hittable || e.z < 1.3 || e.z > 82) continue;
      const dist = hypot(e.x - player.x, e.y - player.y);
      const pad = (e.type === "fireball" ? 46 : 30) * e.z / f;
      if (dist > (e.hit || 1) + pad) continue;
      const key = (e.type === "fireball" ? 0 : 1000) + e.z + dist * 0.02;
      if (key < bestKey) { bestKey = key; best = e; }
    }
    return best;
  }

  function fire() {
    if (state.fireCd > 0 || state.mode !== "play" || state.paused) return;
    state.fireCd = 0.14;
    state.bolts.push({ t: 0, life: 0.2 });
    AudioBus.shot();
    if (state.phase === "throat" && state.irisHot === true) {
      if (hypot(player.x, player.y) <= state.irisTol) {
        resolveIris(true);
        return;
      }
      state.throatShots += 1;
      state.silent = false;
    } else if (state.phase === "throat") {
      state.throatShots += 1;
      state.silent = false;
    }
    const hit = pickTarget();
    if (hit) strike(hit);
  }

  function nextRib() {
    let best = null;
    for (const e of state.ents) {
      if (e.type !== "rib" || e.passed) continue;
      if (e.z > 2 && e.z < 42 && (!best || e.z < best.z)) best = e;
    }
    return best;
  }

  function autoAim() {
    let tx = 0;
    let ty = 0.15;
    let shooting = false;
    if (state.phase === "throat") {
      if (state.irisHot === true) {
        tx = 0; ty = 0;
        if (hypot(player.x, player.y) < state.irisTol) shooting = true;
      } else {
        const threat = state.ents.find((e) => e.type === "fireball" && e.z > 1 && e.z < 36);
        const rib = nextRib();
        if (threat) {
          tx = threat.x; ty = threat.y; shooting = true;
        } else if (rib && rib.centerBlock) {
          tx = Math.cos(rib.gap) * RIB_AIM;
          ty = Math.sin(rib.gap) * RIB_AIM;
        } else {
          tx = 0; ty = 0.1;
        }
      }
    } else if (state.phase === "rake") {
      const threat = state.ents.find((e) => e.type === "fireball" && e.z > 1 && e.z < 28);
      let comb = null;
      for (const e of state.ents) {
        if (e.type !== "comb" || e.passed) continue;
        if (e.z > 2 && e.z < 40 && (!comb || e.z < comb.z)) comb = e;
      }
      if (threat) {
        tx = threat.x; ty = threat.y; shooting = true;
      } else if (comb) {
        tx = comb.x; ty = comb.y;
      } else {
        let best = null;
        for (const e of state.ents) {
          if (e.type === "tine" && e.hittable && e.z > 1.4 && e.z < 60 && (!best || e.z < best.z)) best = e;
        }
        if (best) { tx = best.x; ty = best.y; shooting = true; }
      }
    } else {
      let best = null;
      let bestKey = 1e9;
      for (const e of state.ents) {
        if (!e.hittable || e.z < 1.4 || e.z > 68) continue;
        const key = (e.type === "fireball" ? 0 : 800) + e.z;
        if (key < bestKey) { bestKey = key; best = e; }
      }
      if (best) {
        tx = best.x;
        ty = best.y;
        shooting = true;
      }
    }
    state.want.x = clamp(tx / LIMIT_X, -1, 1);
    state.want.y = clamp(-ty / LIMIT_Y, -1, 1);
    state._shoot = shooting;
  }

  function updateShip(e, dt) {
    if (e.remove) return;
    e.age += dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.anchored) {
      e.z = e.z0 - state.run;
    } else if (!e.leaving) {
      e.z += e.vz * dt;
    } else {
      e.x += 7 * dt;
      e.z += e.vz * dt;
    }
    if (!e.leaving) {
      const freq = e.freq || 1;
      const ph = e.phase || 0;
      const t = e.age * freq + ph;
      if (e.path === "helix") {
        const dir = e.dir || 1;
        e.x = e.x0 + Math.cos(t * dir) * e.amp;
        e.y = e.y0 + Math.sin(t * dir) * e.amp * 0.72;
      } else if (e.path === "eight") {
        e.x = e.x0 + Math.sin(t) * e.amp;
        e.y = e.y0 + Math.sin(t * 2) * e.amp * 0.62;
      } else if (e.path === "bob") {
        e.x = e.x0;
        e.y = e.y0 + Math.sin(t) * e.amp;
      } else if (e.path === "rake") {
        e.x = e.x0 + Math.sin(t) * e.amp;
        e.y = e.y0;
      } else if (e.path === "slash") {
        const u = clamp(1 - e.z / (e.zSpan || 46), 0, 1);
        e.x = e.x0 + (e.x1 - e.x0) * u;
        e.y = e.y0 + (e.y1 - e.y0) * u;
      } else {
        const weave = e.type === "warden" ? 0.55 : 1;
        e.x = e.x0 + Math.sin(e.age * freq + ph) * e.amp * weave;
        e.y = e.y0 + Math.cos(e.age * freq * 0.72 + ph) * e.amp * 0.48;
      }
    }
    if (e.type === "warden" && !e.leaving && e.z < 16 && e.hp > 0 && state.clock > state.scriptEnd - 2) {
      e.leaving = true;
    }
    if (e.gun !== false && e.z < 78 && e.z > 10 && !e.leaving) {
      e.fireCd -= dt;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          const err = Math.max(0.4, 1.55 - state.wave * 0.18) / state.diff.speed;
          if (e.type === "warden") {
            spawnFire(e, -1.3, err);
            spawnFire(e, 0, err * 0.45);
            spawnFire(e, 1.3, err);
          } else {
            spawnFire(e, 0, err);
          }
        }
      } else if (e.fireCd <= 0) {
        e.windup = e.type === "warden" ? 0.38 : 0.28;
        e.fireCd = Math.max(0.48, (e.type === "barge" ? 2.1 : e.type === "warden" ? 1.55 : 1.65) - state.wave * 0.1);
      }
    }
    if (e.z < 1.15) {
      const d = hypot(e.x - player.x, e.y - player.y);
      const graze = e.type === "warden" ? 2.7 : e.type === "barge" ? 2.45 : 1.6;
      if (d < graze) hurt();
      else if (d < graze + 1.1) {
        popup(view.cx, view.cy + 36, "CLOSE");
        state.score += Math.round(50 * state.diff.score);
        AudioBus.pass();
      }
      e.remove = true;
    }
  }

  function updateFireball(e, dt) {
    e.age += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.z += e.vz * dt;
    if (e.z < 1.05) {
      if (hypot(e.x - player.x, e.y - player.y) < 1.05) hurt();
      e.remove = true;
    }
    if (e.z > 130) e.remove = true;
  }

  function updateSpire(e, dt) {
    e.z = e.z0 - state.run;
    e.y = GRID_Y + e.h;
    e.flash = Math.max(0, e.flash - dt);
    const targetH = e.z < 46 ? e.hMax : 0.2;
    e.h += (targetH - e.h) * Math.min(1, dt * 2.4);
    e.hittable = !e.deadCrown && e.z < 58 && e.z > 2 && e.h > 1.2;
    if (!e.deadCrown && e.z < 34 && e.z > 8) {
      e.fireCd -= dt;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) spawnFire({ x: e.x, y: GRID_Y + e.h, z: e.z }, 0, Math.max(0.7, 2.1 - state.wave * 0.2));
      } else if (e.fireCd <= 0) {
        e.windup = 0.3;
        e.fireCd = Math.max(0.7, 2.0 - state.wave * 0.12);
      }
    }
    if (e.z < 1.7 && e.z > -0.6 && !e.didHit) {
      const top = GRID_Y + e.h;
      if (Math.abs(player.x - e.x) < 1.12 && player.y < top + 0.15 && player.y > GRID_Y - 0.4) {
        hurt();
        e.didHit = true;
      }
    }
    if (e.z < -2) e.remove = true;
  }

  function updateBunker(e, dt) {
    e.z = e.z0 - state.run;
    e.y = GRID_Y + 0.45;
    e.flash = Math.max(0, e.flash - dt);
    e.hittable = !e.dead && e.z < 60 && e.z > 2;
    if (!e.dead && e.z < 32 && e.z > 7) {
      e.fireCd -= dt;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) spawnFire(e, 0, 1.4);
      } else if (e.fireCd <= 0) {
        e.windup = 0.26;
        e.fireCd = Math.max(0.85, 2.3 - state.wave * 0.1);
      }
    }
    if (!e.didHit && e.z < 1.5 && e.z > -0.4) {
      if (Math.abs(player.x - e.x) < 1.3 && player.y < GRID_Y + 1.5) {
        hurt();
        e.didHit = true;
      }
    }
    if (e.z < -2) e.remove = true;
  }

  function updateTurret(e, dt) {
    e.z = e.z0 - state.run;
    e.x = Math.cos(e.ang) * THROAT_R * 0.94;
    e.y = Math.sin(e.ang) * THROAT_R * 0.94;
    e.flash = Math.max(0, e.flash - dt);
    const endZ = state.throatLen - state.run;
    e.hittable = !e.dead && e.z < 55 && e.z > 2 && endZ > 16;
    if (!e.dead && e.hittable && e.z < 30) {
      e.fireCd -= dt;
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) spawnFire(e, 0, Math.max(0.5, 1.6 - state.wave * 0.12));
      } else if (e.fireCd <= 0) {
        e.windup = 0.24;
        e.fireCd = Math.max(0.7, 1.8 - state.wave * 0.1);
      }
    }
    if (e.z < -2) e.remove = true;
  }

  function updateRib(e) {
    e.z = e.z0 - state.run;
    if (!e.passed && e.z < 1.15) {
      e.passed = true;
      const r = hypot(player.x, player.y);
      const ang = Math.atan2(player.y, player.x);
      const inGap = Math.abs(angleDiff(ang, e.gap)) < e.width * 0.5;
      let safe;
      if (e.centerBlock) safe = r > RIB_BAR_IN && r < RIB_BAR_OUT && inGap;
      else safe = r < RIB_CORE || (inGap && r < RIB_GAP_MAX);
      if (!safe) hurt();
    }
    if (e.z < -3) e.remove = true;
  }

  function updateComb(e) {
    e.z = e.z0 - state.run;
    e.x = Math.sin(state.clock * e.slide + e.phase) * 7.2;
    if (!e.passed && e.z < 1.15) {
      e.passed = true;
      const inGap = Math.abs(player.x - e.x) < e.gapW * 0.5;
      const clearY = Math.abs(player.y - e.y) > 1.85;
      if (!inGap && !clearY) hurt();
    }
    if (e.z < -3) e.remove = true;
  }

  function aimCurve(v) {
    const a = Math.abs(v);
    if (a < 0.045) return 0;
    const u = Math.min(1, (a - 0.045) / 0.955);
    return Math.sign(v) * Math.pow(u, 1.65);
  }

  function steer(dt) {
    const rate = state.demo || state.forceAI ? 18 : 9;
    state.yoke.x = damp(state.yoke.x, state.want.x, rate, dt);
    state.yoke.y = damp(state.yoke.y, state.want.y, rate, dt);
    player.x = state.yoke.x * LIMIT_X;
    player.y = -state.yoke.y * LIMIT_Y;
    if (state.phase === "throat") {
      const r = hypot(player.x, player.y);
      if (r > THROAT_CAP) {
        player.x *= THROAT_CAP / r;
        player.y *= THROAT_CAP / r;
        state.yoke.x = player.x / LIMIT_X;
        state.yoke.y = -player.y / LIMIT_Y;
      }
    }
  }

  function updatePlay(dt) {
    state.clock += dt;
    state.fireCd = Math.max(0, state.fireCd - dt);
    state.invuln = Math.max(0, state.invuln - dt);
    state.radioT = Math.max(0, state.radioT - dt);
    state._shoot = false;
    if (state.demo || state.forceAI) autoAim();
    steer(dt);
    if (state._shoot || state.holding) fire();

    const scroll = { plate: 17, throat: 21, rake: 16, split: 18 };
    const speed = (scroll[state.phase] || 0) * state.diff.speed * (1 + (state.wave - 1) * 0.06);
    let spd = speed;
    if (state.phase === "throat") {
      const endZ = state.throatLen - state.run;
      if (endZ < 14) spd *= 0.7;
    }
    if (scroll[state.phase]) state.run += spd * dt;

    if (state.phase === "halo" || state.phase === "cork" || state.phase === "drift") {
      while (state.spawnI < state.script.length && state.script[state.spawnI].t <= state.clock) {
        pushScripted(state.script[state.spawnI++]);
      }
      const ships = state.ents.some((e) => e.ship);
      if (state.clock > state.scriptEnd && !ships) advance();
      else if (state.clock > state.scriptEnd + 8) advance();
    }

    for (const e of state.ents) {
      if (e.type === "spark" || e.type === "warden" || e.type === "barge" || e.type === "tine" || e.type === "spool" || e.type === "sieve" || e.type === "mote" || e.type === "courier") updateShip(e, dt);
      else if (e.type === "comb") updateComb(e);
      else if (e.type === "fireball") updateFireball(e, dt);
      else if (e.type === "spire") updateSpire(e, dt);
      else if (e.type === "bunker") updateBunker(e, dt);
      else if (e.type === "turret") updateTurret(e, dt);
      else if (e.type === "rib") updateRib(e);
      else if (e.type === "frag" || e.type === "bloom") {
        e.life -= dt;
        e.x += (e.vx || 0) * dt;
        e.y += (e.vy || 0) * dt;
        e.z += (e.vz || 0) * dt;
        if (e.life <= 0) e.remove = true;
      }
    }

    if ((state.phase === "rake" || state.phase === "plate" || state.phase === "split") && state.run > state.scriptEnd) advance();

    if (state.phase === "throat") {
      const wallR = hypot(player.x, player.y);
      if (wallR > THROAT_R - 0.15) {
        hurt();
        const ang = Math.atan2(player.y, player.x);
        player.x = Math.cos(ang) * THROAT_CAP;
        player.y = Math.sin(ang) * THROAT_CAP;
        state.yoke.x = player.x / LIMIT_X;
        state.yoke.y = -player.y / LIMIT_Y;
      }
      const endZ = state.throatLen - state.run;
      if (state.irisHot === false && endZ < 7.5) {
        state.irisHot = true;
        state.irisT = Math.max(0.55, 1.28 + state.diff.window - (state.wave - 1) * 0.08);
        AudioBus.charge();
        say("SNUFF THE KILN.");
      }
      if (state.irisHot === true) {
        state.irisT -= dt;
        if (state.irisT <= 0) resolveIris(false);
      }
    }

    state.ents = state.ents.filter((e) => !e.remove);
    for (const b of state.bolts) b.t += dt;
    state.bolts = state.bolts.filter((b) => b.t < b.life);
    for (const p of state.popups) {
      p.life -= dt;
      p.y -= 28 * dt;
    }
    state.popups = state.popups.filter((p) => p.life > 0);

    const starV = state.phase === "halo" || state.phase === "drift" ? 12 : spd;
    for (const s of state.stars) {
      s.z -= dt * starV * s.v;
      if (s.z < 0.8) {
        s.z = 70 + Math.random() * 20;
        s.x = (Math.random() - 0.5) * 180;
        s.y = (Math.random() - 0.5) * 110;
      }
    }

    if (state.demo) {
      state.demoT += dt;
      if (state.demoT > 48) toAttract();
    }
    }

  function update(dt) {
    state.shake = Math.max(0, state.shake - dt * 2.4);
    state.flash = Math.max(0, state.flash - dt * 2.8);
    if (state.paused) return;

    if (state.mode === "attract") {
      state.attractT += dt;
      if (!state.demo && state.attractT > 9) {
        state.attractPage = (state.attractPage + 1) % 3;
        state.attractT = 0;
        if (state.attractPage === 0) {
          state.forceAI = false;
          state.diff = DIFFS[state._attractDiff || "burn"] || DIFFS.burn;
          newGame(true);
        }
      }
      return;
    }
    if (state.mode === "announce") {
      state.announceT -= dt;
      driftStars(dt, 8);
      if (state.announceT <= 0) state.mode = "play";
      return;
    }
    if (state.mode === "play") {
      updatePlay(dt);
      return;
    }
    if (state.mode === "boom") {
      state.boomT -= dt;
      driftStars(dt, 4);
      for (const e of state.ents) {
        if (e.type === "frag" || e.type === "bloom") {
          e.life -= dt;
          e.x += (e.vx || 0) * dt;
          e.y += (e.vy || 0) * dt;
          e.z += (e.vz || 0) * dt;
        }
      }
      state.ents = state.ents.filter((e) => e.life === undefined || e.life > 0);
      if (state.boomT <= 0) openTally();
      return;
    }
    if (state.mode === "slam") {
      state.slamT -= dt;
      if (state.slamT <= 0) afterSlam();
      return;
    }
    if (state.mode === "tally") {
      state.tallyT -= dt;
      driftStars(dt, 6);
      if (state.tallyT <= 0) finishTally();
      return;
    }
    if (state.mode === "dead") {
      state.deadT -= dt;
      for (const e of state.ents) {
        if (e.type === "frag" || e.type === "bloom") {
          e.life -= dt;
          e.x += (e.vx || 0) * dt;
          e.y += (e.vy || 0) * dt;
          e.z += (e.vz || 0) * dt;
        }
      }
      if (state.deadT <= 0) {
        if (state.demo) toAttract();
        else if (qualifies()) {
          state.mode = "initials";
          state.letters = ["A", "A", "A"];
          state.letterI = 0;
        } else {
          state.mode = "over";
          state.overRank = 0;
        }
      }
    }
  }

  function driftStars(dt, v) {
    for (const s of state.stars) {
      s.z -= dt * v * s.v;
      if (s.z < 0.8) s.z = 80;
    }
  }

  function drawStars(streak) {
    for (const s of state.stars) {
      const p = project(s.x, s.y, s.z);
      if (streak) {
        const p2 = project(s.x, s.y, s.z + 1.6);
        seg(p.x, p.y, p2.x, p2.y, s.c, 1.1);
      } else {
        seg(p.x, p.y, p.x + 1.4, p.y, s.c, 1.4);
      }
    }
  }

  function drawHearth(z, rad, y0) {
    const cy0 = y0 || 0;
    const spin = (state.clock + state.attractT) * 0.15;
    function ring(scale, color, width, turn, pull) {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = hexA(i) + spin * turn;
        pts.push([Math.cos(a) * rad * scale, cy0 + Math.sin(a) * rad * scale, z - pull]);
      }
      loop3(pts, color, width);
      return pts;
    }
    const mouth = ring(1, "#49f0ff", 1.7, 1, 0);
    const throat = ring(0.86, "#8ff6ff", 1.25, 1, rad * 0.16);
    const belly = ring(0.62, "#49f0ff", 1.15, 1, rad * 0.3);
    loft(mouth, throat, "#7ef6ff", 1.15);
    loft(throat, belly, "#1a6cff", 1.05);
    ring(0.4, "#ffb020", 1.4, 1.7, rad * 0.3);
    ring(0.16, "#fff6c8", 1.55, -2.2, rad * 0.3);
    for (let i = 0; i < 6; i += 2) {
      const a = hexA(i) + spin;
      line3(
        [Math.cos(a) * rad, cy0 + Math.sin(a) * rad, z],
        [Math.cos(a) * rad * 1.18, cy0 + Math.sin(a) * rad * 1.18, z],
        "#49f0ff",
        1.15
      );
    }
  }

  function drawGrid() {
    const span = 48;
    for (let x = -span; x <= span; x += 3) {
      const near = Math.abs(x - player.x) < 9;
      line3([x, GRID_Y, 1.1], [x, GRID_Y, 90], near ? "#5dffd0" : "#147a62", Math.abs(x) < 0.1 ? 1.7 : 1.2);
    }
    for (let x = -24; x <= 24; x += 3) {
      line3([x + 1.5, GRID_Y, 1.1], [x + 1.5, GRID_Y, 42], "#0a3044", 0.9);
    }
    const step = 4;
    const start = Math.floor(state.run / step) * step;
    for (let z0 = start; z0 < start + 86; z0 += step) {
      const z = z0 - state.run;
      if (z < 1.1 || z > 84) continue;
      line3([-span, GRID_Y, z], [span, GRID_Y, z], z < 14 ? "#b8fff0" : "#1a8a72", z < 12 ? 1.45 : 1.05);
    }
    line3([-span, GRID_Y, 78], [span, GRID_Y, 78], "#7eefff", 1.6);
    line3([-span, 7, 78], [span, 7, 78], "#14586a", 1.1);
    line3([-span, GRID_Y, 78], [-span, 7, 78], "#14586a", 1);
    line3([span, GRID_Y, 78], [span, 7, 78], "#14586a", 1);
  }

  function towerRing(x, y, z, hx, hz) {
    return [
      [x - hx, y, z - hz],
      [x + hx, y, z - hz],
      [x + hx, y, z + hz],
      [x - hx, y, z + hz],
    ];
  }

  function drawSpire(e) {
    if (e.z < 2.8) return;
    const top = GRID_Y + e.h;
    const col = e.deadCrown ? "#1c6d86" : e.flash > 0 || e.windup > 0 ? "#fff" : "#6ad4ff";
    const base = towerRing(e.x, GRID_Y, e.z, 0.78, 0.55);
    const waist = towerRing(e.x, GRID_Y + e.h * 0.46, e.z, 0.46, 0.32);
    const neck = towerRing(e.x, top - 0.15, e.z, 0.22, 0.16);
    loop3(base, col, 1.35);
    loop3(waist, col, 1.25);
    loop3(neck, "#b9f4ff", 1.2);
    loft(base, waist, col, 1.2);
    loft(waist, neck, col, 1.1);
    line3(base[0], base[2], "#14586a", 1);
    line3(base[1], base[3], "#14586a", 1);
    line3(waist[0], waist[2], col, 1);
    line3(waist[1], waist[3], col, 1);
    if (!e.deadCrown && e.h > 0.8) {
      const s = 0.72;
      const ang = state.clock * 3 + e.spin;
      for (let i = 0; i < 4; i++) {
        const a1 = ang + i * Math.PI / 2;
        const a2 = a1 + Math.PI / 2;
        line3(
          [e.x + Math.cos(a1) * s, top + 0.05, e.z + Math.sin(a1) * s],
          [e.x + Math.cos(a2) * s, top + 0.05, e.z + Math.sin(a2) * s],
          "#ffe14a", 1.7
        );
      }
      line3([e.x, top + 0.85, e.z], [e.x + Math.cos(ang) * s, top, e.z + Math.sin(ang) * s], "#fff6c8", 1.3);
    }
    if (e.z < 62) {
      const ring = 1.15;
      line3([e.x - ring, GRID_Y, e.z], [e.x + ring, GRID_Y, e.z], e.deadCrown ? "#14506a" : "#ffb020", 1.2);
    }
  }

  function drawBunker(e) {
    if (e.z < 2.8) return;
    if (e.dead && e.flash <= 0) return;
    const col = e.dead ? "#14506a" : e.windup > 0 ? "#fff" : "#ff6a3d";
    const hot = e.dead ? "#14506a" : "#ffb020";
    const foot = [];
    const lip = [];
    for (let i = 0; i < 6; i++) {
      const a = hexA(i);
      foot.push([e.x + Math.cos(a) * 0.95, GRID_Y, e.z + Math.sin(a) * 0.95]);
      lip.push([e.x + Math.cos(a) * 0.48, GRID_Y + 0.42, e.z + Math.sin(a) * 0.48]);
    }
    const cap = [e.x, GRID_Y + 0.95, e.z];
    loop3(foot, col, 1.4);
    loop3(lip, hot, 1.25);
    loft(foot, lip, col, 1.15);
    lip.forEach((p) => line3(p, cap, hot, 1.1));
  }

  function drawTurret(e) {
    if (e.dead && e.flash <= 0) return;
    const col = e.dead ? "#14506a" : e.windup > 0 ? "#fff" : "#ff5a48";
    const q = 0.46;
    const o = [
      [e.x, e.y + q, e.z],
      [e.x + q, e.y, e.z],
      [e.x, e.y - q, e.z],
      [e.x - q, e.y, e.z],
      [e.x, e.y, e.z + q],
      [e.x, e.y, e.z - q * 0.55],
    ];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [5, 0], [5, 1], [5, 2], [5, 3]].forEach(([a, b]) => {
      line3(o[a], o[b], col, 1.3);
    });
    line3([e.x, e.y, e.z], [e.x * 0.78, e.y * 0.78, e.z], "#ffb0a0", 1.4);
  }

  function drawThroat() {
    const R = THROAT_R;
    const Ri = R * 0.58;
    for (let i = 0; i < 6; i++) {
      const a = hexA(i);
      line3([Math.cos(a) * R, Math.sin(a) * R, 0.8], [Math.cos(a) * R, Math.sin(a) * R, 78], "#3ee0ff", 1.45);
      line3([Math.cos(a) * Ri, Math.sin(a) * Ri, 1.2], [Math.cos(a) * Ri, Math.sin(a) * Ri, 64], "#123e52", 1);
    }
    const step = 3.4;
    const base = state.run % step;
    for (let i = 0; i < 18; i++) {
      const z = i * step + (step - base);
      if (z < 0.7) continue;
      for (let k = 0; k < 6; k++) {
        const a = hexA(k);
        const b = hexA(k + 1);
        line3([Math.cos(a) * R, Math.sin(a) * R, z], [Math.cos(b) * R, Math.sin(b) * R, z], z < 10 ? "#9af7ff" : "#14586a", 1.15);
        if (i % 2 === 0) {
          line3([Math.cos(a) * Ri, Math.sin(a) * Ri, z], [Math.cos(b) * Ri, Math.sin(b) * Ri, z], "#0e3344", 0.9);
        }
      }
    }
    const tick = 6.2;
    const tbase = state.run % tick;
    const ta = hexA(4);
    for (let i = 0; i < 12; i++) {
      const z = i * tick + (tick - tbase);
      if (z < 0.8) continue;
      line3(
        [Math.cos(ta) * R, Math.sin(ta) * R, z],
        [Math.cos(ta) * R * 0.84, Math.sin(ta) * R * 0.84, z],
        "#9af7ff",
        1.2
      );
    }
  }

  function drawRib(e) {
    const R = THROAT_R;
    const hot = e.z < 40;
    for (let i = 0; i < 6; i++) {
      const mid = hexA(i) + Math.PI / 6;
      const blocked = Math.abs(angleDiff(mid, e.gap)) > e.width * 0.5;
      const a = hexA(i);
      const b = hexA(i + 1);
      const col = blocked ? (hot ? "#ff3a32" : "#8a2430") : "#49f0ff";
      line3([Math.cos(a) * R, Math.sin(a) * R, e.z], [Math.cos(b) * R, Math.sin(b) * R, e.z], col, blocked ? 2.5 : 1.35);
      if (blocked) {
        const inner = 0.72;
        const ax = Math.cos(a) * R;
        const ay = Math.sin(a) * R;
        const bx = Math.cos(b) * R;
        const by = Math.sin(b) * R;
        line3([ax, ay, e.z], [ax * inner, ay * inner, e.z], "#ff6a55", 1.15);
        line3([bx, by, e.z], [bx * inner, by * inner, e.z], "#ff6a55", 1.15);
        line3([ax * inner, ay * inner, e.z], [bx * inner, by * inner, e.z], "#ffb0aa", 1.2);
        line3([ax, ay, e.z], [bx * inner, by * inner, e.z], "#ff3355", 1);
      }
    }
    if (e.centerBlock) {
      const px = -Math.sin(e.gap);
      const py = Math.cos(e.gap);
      const bar = 4.9;
      line3([px * bar, py * bar, e.z], [-px * bar, -py * bar, e.z], "#ff3355", 2.7);
      line3([px * bar * 0.55, py * bar * 0.55, e.z], [-px * bar * 0.55, -py * bar * 0.55, e.z], "#ffb0aa", 1.3);
    }
    if (hot) {
      const gr = e.centerBlock ? RIB_AIM : 0.35;
      const gx = Math.cos(e.gap) * gr;
      const gy = Math.sin(e.gap) * gr;
      line3([gx, gy, e.z - 0.2], [gx + 0.7, gy + 1.05, e.z - 1.8], "#d6ff4a", 1.6);
      line3([gx, gy, e.z - 0.2], [gx - 0.7, gy + 1.05, e.z - 1.8], "#d6ff4a", 1.6);
    }
  }

  function drawIris() {
    const endZ = Math.max(0.8, state.throatLen - state.run);
    const open = state.irisHot === true ? 2.4 + Math.sin(state.clock * 18) * 0.22 : Math.max(0.7, endZ * 0.28);
    const col = state.irisHot === true ? "#fff" : "#ffb020";
    const rings = [];
    for (let ring = 0; ring < 5; ring++) {
      const rad = open + ring * 1.35;
      const pull = ring * 0.35;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = hexA(i) + state.clock * 0.4;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad, endZ + pull]);
      }
      loop3(pts, ring === 0 ? col : "#49f0ff", ring === 0 ? 2 : 1.2);
      rings.push(pts);
    }
    for (let r = 0; r < rings.length - 1; r++) loft(rings[r], rings[r + 1], r === 0 ? col : "#1a6cff", 1.05);
  }

  function drawRakeField() {
    for (let i = -2; i <= 2; i++) {
      const y = i * 3.4;
      line3([-18, y, 6], [-18, y, 76], "#123e52", 1.05);
      line3([18, y, 6], [18, y, 76], "#123e52", 1.05);
    }
  }

  function drawCorkTunnel() {
    const spin = state.clock * 0.45;
    for (let i = 0; i < 7; i++) {
      const z = 10 + i * 9;
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const a = spin + i * 0.35 + k * Math.PI / 4;
        pts.push([Math.cos(a) * 7.2, Math.sin(a) * 5.2, z]);
      }
      loop3(pts, i % 2 ? "#3a1860" : "#7a3498", 1.1);
    }
  }

  function drawChutes() {
    const rails = [-12, -4.2, 4.2, 12];
    for (const x of rails) {
      line3([x, -5.5, 4], [x, -5.5, 78], "#14586a", 1.15);
      line3([x, 5.5, 4], [x, 5.5, 78], "#14586a", 1.15);
    }
    line3([-12, 0, 48], [-4.2, 0, 16], "#49f0ff", 1.25);
    line3([12, 0, 48], [4.2, 0, 16], "#49f0ff", 1.25);
    line3([-4.2, 0, 16], [4.2, 0, 16], "#ffb020", 1.35);
  }

  function drawDriftField() {
    const spin = state.clock * 0.18;
    for (let r = 0; r < 3; r++) {
      const rad = 5.5 + r * 3.2;
      const z = 34 + r * 8;
      const pts = [];
      for (let k = 0; k < 14; k++) {
        const a = spin + k / 14 * Math.PI * 2;
        pts.push([Math.sin(a) * rad, Math.sin(a * 2) * rad * 0.38, z]);
      }
      loop3(pts, "#164832", 1.05);
    }
  }

  function drawComb(e) {
    if (e.z < 1.1) return;
    const y = e.y;
    const z = e.z;
    const half = e.gapW * 0.5;
    const left = e.x - half;
    const right = e.x + half;
    const span = 16;
    line3([-span, y, z], [left, y, z], "#ff6a3d", 1.7);
    line3([right, y, z], [span, y, z], "#ff6a3d", 1.7);
    line3([-span, y + 0.42, z], [left, y + 0.42, z], "#ffb020", 1.15);
    line3([right, y + 0.42, z], [span, y + 0.42, z], "#ffb020", 1.15);
    line3([left, y - 0.95, z], [left, y + 1.15, z], "#7cff6b", 1.55);
    line3([right, y - 0.95, z], [right, y + 1.15, z], "#7cff6b", 1.55);
    line3([left, y, z], [e.x, y + 0.72, z], "#7cff6b", 1.2);
    line3([right, y, z], [e.x, y + 0.72, z], "#7cff6b", 1.2);
  }

  function drawTine(e) {
    if (e.z < 3.6) return;
    const P = (x, y, z) => [e.x + x, e.y + y, e.z + z];
    line3(P(0, -1.55, 0), P(0, 1.7, 0), "#ff5a48", 1.5);
    line3(P(-0.32, 0.15, 0), P(0, 1.7, 0), "#ffb0a0", 1.15);
    line3(P(0.32, 0.15, 0), P(0, 1.7, 0), "#ffb0a0", 1.15);
    line3(P(-0.28, -1.55, 0), P(0.28, -1.55, 0), "#ffb020", 1.2);
  }

  function drawSpool(e) {
    if (e.z < 3.6) return;
    const s = e.scale || 1.45;
    const col = e.flash > 0 ? "#fff" : "#d27bff";
    const P = (x, y, z) => [e.x + x * s, e.y + y * s, e.z + z * s];
    const outer = station(P, -0.1, 1.15, 1.15, 8, e.age * 0.6);
    const inner = station(P, 0.16, 0.62, 0.62, 8, e.age * 0.6);
    loop3(outer, col, 1.45);
    loop3(inner, "#f6e2ff", 1.2);
    loft(outer, inner, "#b455ee", 1.05);
    for (let i = 0; i < 8; i += 2) line3(outer[i], P(0, 0, 0.02), "#f6e2ff", 1.05);
  }

  function drawCourier(e) {
    if (e.z < 3.6) return;
    const col = e.flash > 0 ? "#fff" : "#49f0ff";
    const P = (x, y, z) => [e.x + x, e.y + y, e.z + z];
    const nose = P(1.05, 0, -0.28);
    const tail = [P(-0.85, 0.32, 0.16), P(-0.85, -0.32, 0.16), P(-0.28, 0, 0.28)];
    tail.forEach((p) => line3(nose, p, col, 1.35));
    loop3(tail, "#d8fbff", 1.15);
    line3(tail[0], P(-1.45, 0.62, 0.22), col, 1.15);
    line3(tail[1], P(-1.45, -0.62, 0.22), col, 1.15);
  }

  function drawSieve(e) {
    if (e.z < 3.6) return;
    const s = e.scale || 1.5;
    const col = e.flash > 0 ? "#fff" : "#e4ff6a";
    const P = (x, y, z) => [e.x + x * s, e.y + y * s, e.z + z * s];
    const ring = station(P, 0, 1, 0.7, 10, 0.15);
    const back = station(P, 0.26, 0.68, 0.46, 10, 0.15);
    loop3(ring, col, 1.4);
    loop3(back, "#9ad64a", 1.05);
    loft(ring, back, "#c6ff72", 1);
    line3(P(-0.82, 0, 0), P(0.82, 0, 0), "#fff6c8", 1.15);
    line3(P(0, -0.58, 0), P(0, 0.58, 0), "#fff6c8", 1.15);
  }

  function drawMote(e) {
    if (e.z < 3.6) return;
    const q = 0.55;
    const c = Math.cos(e.age * 2.2);
    const s = Math.sin(e.age * 2.2);
    const col = e.flash > 0 ? "#fff" : "#ffb43a";
    const o = [
      [e.x, e.y + q, e.z],
      [e.x + q * c, e.y, e.z + q * s],
      [e.x, e.y - q, e.z],
      [e.x - q * c, e.y, e.z - q * s],
      [e.x + q * s, e.y, e.z - q * c],
      [e.x - q * s, e.y, e.z + q * c],
    ];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [5, 0], [5, 1], [5, 2], [5, 3]].forEach(([a, b]) => {
      line3(o[a], o[b], col, 1.25);
    });
  }

  function drawWorld() {
    const streak = state.mode !== "announce" && state.phase !== "halo" && state.phase !== "drift";
    drawStars(streak);
    if (state.mode === "announce") return;
    if (state.phase === "halo") {
      const z = 82 - Math.min(18, state.clock * 1.15);
      drawHearth(z, 18);
    }
    if (state.phase === "rake") drawRakeField();
    if (state.phase === "plate" || (state.mode !== "play" && state.phase === "plate")) drawGrid();
    if (state.phase === "cork") drawCorkTunnel();
    if (state.phase === "split") drawChutes();
    if (state.phase === "drift") drawDriftField();
    if (state.phase === "throat") {
      drawThroat();
      if (state.throatLen - state.run < 28) drawIris();
    }
    const list = state.ents.slice().sort((a, b) => b.z - a.z);
    for (const e of list) {
      if (e.type === "spark") drawSpark(e);
      else if (e.type === "warden") drawWarden(e);
      else if (e.type === "barge") drawBarge(e);
      else if (e.type === "tine") drawTine(e);
      else if (e.type === "spool") drawSpool(e);
      else if (e.type === "courier") drawCourier(e);
      else if (e.type === "sieve") drawSieve(e);
      else if (e.type === "mote") drawMote(e);
      else if (e.type === "comb") drawComb(e);
      else if (e.type === "spire") drawSpire(e);
      else if (e.type === "bunker") drawBunker(e);
      else if (e.type === "turret") drawTurret(e);
      else if (e.type === "rib") drawRib(e);
      else if (e.type === "fireball") {
        const p = project(e.x, e.y, e.z);
        const back = project(e.x - e.vx * 0.05, e.y - e.vy * 0.05, Math.max(0.6, e.z - e.vz * 0.05));
        const rad = Math.max(16, p.s * 1.05);
        const cols = ["#ff4ad8", "#7cff6b", "#49f0ff", "#ffb020", "#fff"];
        const q = 0.42;
        const oct = [
          [e.x, e.y + q, e.z], [e.x + q, e.y, e.z], [e.x, e.y - q, e.z], [e.x - q, e.y, e.z],
          [e.x, e.y, e.z + q], [e.x, e.y, e.z - q],
        ];
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [5, 0], [5, 1], [5, 2], [5, 3]].forEach(([a, b]) => {
          line3(oct[a], oct[b], "#fff6c8", 1.25);
        });
        for (let i = 0; i < 8; i++) {
          const a = e.age * 5 + i * (Math.PI / 4);
          const len = rad * (i % 2 ? 1 : 0.5);
          seg(p.x, p.y, p.x + Math.cos(a) * len, p.y + Math.sin(a) * len, cols[i % cols.length], i % 2 ? 1.4 : 1.1);
        }
        seg(back.x, back.y, p.x, p.y, "#ffb020", 1.35);
      } else if (e.type === "frag") {
        line3([e.x, e.y, e.z], [e.x + e.x2, e.y + e.y2, e.z + e.z2], e.color, 1.55);
      } else if (e.type === "bloom") {
        const p = project(e.x, e.y, e.z);
        const life0 = e.life0 || 0.3;
        const rad = (1 - e.life / life0) * p.s * 2.4 + 10;
        const n = e.sides || 8;
        const pts = [];
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + e.life;
          pts.push([p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad]);
        }
        pts.push(pts[0]);
        stroke(e.color || "#fff", 1.45, pts, Math.max(0.25, e.life / life0));
      }
    }
  }

  function cockpitShift() {
    return { x: state.yoke.x * 22, y: -state.yoke.y * 14 };
  }

  function drawBolts() {
    const shift = cockpitShift();
    const aim = aimPoint();
    const guns = [
      [view.w * 0.16 + shift.x, view.h * 0.9 + shift.y, "#7af7ff"],
      [view.w * 0.84 + shift.x, view.h * 0.9 + shift.y, "#7af7ff"],
      [view.w * 0.5 + shift.x * 0.4, view.h * 0.96 + shift.y, "#d6ff6a"],
    ];
    for (const b of state.bolts) {
      const u = b.t / b.life;
      guns.forEach((g) => {
        const x = g[0] + (aim.x - g[0]) * u;
        const y = g[1] + (aim.y - g[1]) * u;
        seg(g[0], g[1], x, y, g[2], 1.65);
      });
    }
  }

  function drawReticle() {
    const aim = aimPoint();
    const danger = state.ents.some((e) => (e.type === "fireball" || e.ship) && e.z < 9 && hypot(e.x - player.x, e.y - player.y) < 2.4);
    const locked = !!pickTarget();
    const col = danger ? "#ff3355" : locked ? "#fff" : "#ffd27a";
    const r = locked ? 13 : 18;
    const pts = [];
    const spin = state.clock * (state.irisHot === true ? 6 : 0.7);
    for (let i = 0; i < 6; i++) {
      const a = spin + hexA(i);
      pts.push([aim.x + Math.cos(a) * r, aim.y + Math.sin(a) * r]);
    }
    pts.push(pts[0]);
    stroke(col, 1.55, pts);
    const inner = [];
    for (let i = 0; i < 6; i++) {
      const a = -spin * 1.4 + hexA(i);
      inner.push([aim.x + Math.cos(a) * r * 0.45, aim.y + Math.sin(a) * r * 0.45]);
    }
    inner.push(inner[0]);
    stroke(col, 1.1, inner);
    seg(aim.x - 28, aim.y, aim.x - 10, aim.y, col, 1.3);
    seg(aim.x + 10, aim.y, aim.x + 28, aim.y, col, 1.3);
    seg(aim.x, aim.y - 28, aim.x, aim.y - 10, col, 1.3);
    seg(aim.x, aim.y + 10, aim.x, aim.y + 28, col, 1.3);
    const b = r + 8;
    const s = 8;
    stroke(col, 1.2, [[aim.x - b, aim.y - b + s], [aim.x - b, aim.y - b], [aim.x - b + s, aim.y - b]]);
    stroke(col, 1.2, [[aim.x + b, aim.y - b + s], [aim.x + b, aim.y - b], [aim.x + b - s, aim.y - b]]);
    stroke(col, 1.2, [[aim.x - b, aim.y + b - s], [aim.x - b, aim.y + b], [aim.x - b + s, aim.y + b]]);
    stroke(col, 1.2, [[aim.x + b, aim.y + b - s], [aim.x + b, aim.y + b], [aim.x + b - s, aim.y + b]]);
  }

  function drawCockpit() {
    const col = "#ffd27a";
    const shift = cockpitShift();
    const ox = shift.x;
    const oy = shift.y;
    const w = view.w;
    const h = view.h;
    const y = h * 0.9 + oy;
    seg(w * 0.18 + ox, h * 0.98, view.cx + ox * 0.35, y, col, 1.7);
    seg(w * 0.82 + ox, h * 0.98, view.cx + ox * 0.35, y, col, 1.7);
    seg(w * 0.28 + ox, h * 0.995, w * 0.18 + ox, h * 0.98, col, 1.2);
    seg(w * 0.72 + ox, h * 0.995, w * 0.82 + ox, h * 0.98, col, 1.2);
    seg(w * 0.07 + ox * 0.5, h * 0.2, w * 0.16 + ox, h * 0.9 + oy, col, 1.15);
    seg(w * 0.93 + ox * 0.5, h * 0.2, w * 0.84 + ox, h * 0.9 + oy, col, 1.15);
    const bow = [];
    const bowY = view.w < 720 ? Math.max(86, h * 0.12) : Math.max(64, h * 0.1);
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      bow.push([
        w * (0.2 + 0.6 * t) + ox * 0.45,
        bowY + oy * 0.4 + Math.sin(t * Math.PI) * Math.min(28, h * 0.03),
      ]);
    }
    stroke(col, 1.25, bow);
    const m = 16;
    const len = Math.min(42, w * 0.045);
    stroke(col, 1.3, [[m, h - m - len], [m, h - m], [m + len, h - m]]);
    stroke(col, 1.3, [[w - m, h - m - len], [w - m, h - m], [w - m - len, h - m]]);
    if (state.vanes === 0 && state.mode === "play") {
      ctx.globalAlpha = 0.25 + Math.sin(state.clock * 6) * 0.1;
      ctx.strokeStyle = "#ff3355";
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, view.w - 20, view.h - 20);
      ctx.globalAlpha = 1;
    }
  }

  function fitText(str, x, y, size, color, align) {
    let s = size;
    const limit = view.w * 0.9;
    while (s > 9 && Draw.measure(str, s) > limit) s -= 1;
    text(str, x, y, s, color, align);
  }

  function drawHUD() {
    const col = "#7cff6b";
    const pad = Math.max(14, view.w * 0.03);
    const narrow = view.w < 720;
    const hud = narrow ? 12 : 18;
    text("SCORE  " + String(state.score).padStart(7, "0"), pad, 16, hud, col, "left");
    text("WAVE " + state.wave, view.w - pad, 16, hud, col, "right");
    const max = state.maxVanes || 6;
    const gw = narrow ? 11 : 18;
    let x = view.cx - (max * gw) / 2;
    const y0 = narrow ? 34 : 16;
    for (let i = 0; i < max; i++) {
      const on = i < state.vanes;
      const c = on ? col : "#16331f";
      seg(x + 2, y0 + 6, x + gw * 0.5, y0, c, 1.5);
      seg(x + gw * 0.5, y0, x + gw - 2, y0 + 6, c, 1.5);
      seg(x + gw - 2, y0 + 6, x + gw * 0.5, y0 + 12, c, 1.5);
      seg(x + gw * 0.5, y0 + 12, x + 2, y0 + 6, c, 1.5);
      x += gw;
    }
    if (state.diff.score !== 1 && state.mode === "play") {
      text(state.diff.label + "  x" + state.diff.score, view.w - pad, narrow ? 52 : 46, 12, "#ffb020", "right");
    }
    if (state.phase === "plate" && (state.mode === "play" || state.mode === "announce")) {
      const next = 200 * (state.crownsGot + 1);
      fitText("CROWN " + next + "    " + state.crownsGot + "/" + state.crownsTotal, view.cx, narrow ? 56 : 46, 13, "#ffe14a", "center");
    }
    if (state.radioT > 0) {
      fitText(state.radio, view.cx, view.h * 0.72, 16, "#ffd27a", "center");
    }
    if (state.irisHot === true && state.mode === "play") {
      const aim = aimPoint();
      text("SNUFF IT", aim.x, aim.y - 64, 22, "#fff", "center");
    }
    for (const p of state.popups) {
      ctx.globalAlpha = Math.max(0, p.life / 0.85);
      text(p.label, p.x, p.y, 13, "#fff", "center");
      ctx.globalAlpha = 1;
    }
    if (state.demo && state.mode === "play") {
      text("DEMO", view.cx, view.h - 28, 14, "#ffb020", "center");
    }
    if (state.muted) text("MUTED", pad, view.h - 28, 12, "#ff3355", "left");
    if (state.wave === 1 && state.phase === "halo" && state.clock < 6 && state.mode === "play" && !state.demo) {
      fitText("POINTER STEERS    SPACE FIRES", view.cx, view.h * 0.66, 13, "#9eefff", "center");
    }
  }

  function drawAnnounce() {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, view.w, view.h);
    const idx = PHASES.findIndex((p) => p.id === state.phase) + 1;
    const narrow = view.w < 720;
    const y = view.cy;
    text("PHASE  " + idx + "  /  " + PHASES.length, view.cx, y - (narrow ? 86 : 100), narrow ? 13 : 16, "#9eefff", "center");
    fitText(state.announceTitle, view.cx, y - 36, narrow ? 28 : 48, "#7cff6b", "center");
    fitText(state.announceSub, view.cx, y + 36, narrow ? 13 : 16, "#ffd27a", "center");
    text(state.diff.label + "    WAVE " + state.wave, view.cx, y + 72, 13, "#7cff6b", "center");
    const m = narrow ? 18 : 36;
    const len = narrow ? 28 : 46;
    const w = view.w;
    const h = view.h;
    stroke("#ffd27a", 1.3, [[m, m + len], [m, m], [m + len, m]]);
    stroke("#ffd27a", 1.3, [[w - m, m + len], [w - m, m], [w - m - len, m]]);
    stroke("#ffd27a", 1.3, [[m, h - m - len], [m, h - m], [m + len, h - m]]);
    stroke("#ffd27a", 1.3, [[w - m, h - m - len], [w - m, h - m], [w - m - len, h - m]]);
  }

  function drawAttract() {
    drawStars(false);
    const artZ = 11;
    const artY = 2.6;
    drawHearth(artZ + 1, 2.5, artY);
    drawMarrow(-1.7, artY - 0.2, artZ - 1.5, state.attractT * 0.7, 0.62, "#ffd27a");
    const ghost = makeSpark(1.8, artY + 0.15, 0);
    ghost.z = artZ - 0.4;
    ghost.age = state.attractT;
    ghost.scale = 0.85;
    ghost.x = 1.8;
    ghost.y = artY + 0.15;
    drawSpark(ghost);

    const narrow = view.w < 720;
    if (state.attractPage === 0) {
      const titleSize = Math.min(narrow ? 34 : 58, view.w * 0.072);
      const titleY = narrow ? 28 : Math.max(36, view.h * 0.07);
      text("CINDER LINE", view.cx, titleY, titleSize, "#7cff6b", "center");
      fitText("HOLD THE LANE", view.cx, titleY + titleSize + 12, narrow ? 13 : 16, "#ffd27a", "center");
      const y0 = view.h * (narrow ? 0.6 : 0.64);
      const size = narrow ? 12 : 15;
      const gap = narrow ? 18 : 24;
      fitText("THE HEARTH IS BURNING THE LANE SHUT.", view.cx, y0, size, "#9eefff", "center");
      fitText("YOU ARE ASH THREE, IN THE SKIFF MARROW.", view.cx, y0 + gap, size, "#9eefff", "center");
      fitText("SEVEN BURNS. HALO TO THROAT. SNUFF THE KILN.", view.cx, y0 + gap * 2, size, "#ffd27a", "center");
      fitText("MOVE STEERS    SPACE FIRES    M MUTES", view.cx, y0 + gap * 3, size, "#7cff6b", "center");
    } else if (state.attractPage === 1) {
      text("SCORING", view.cx, view.h * 0.18, 36, "#7cff6b", "center");
      const rows = [
        ["SPARK", "1000"],
        ["TINE", "800"],
        ["SPOOL", "1200"],
        ["COURIER", "1200"],
        ["SIEVE", "1000"],
        ["CINDER SHOT", "100"],
        ["WARDEN HIT / KILL", "2000 / 8000"],
        ["BARGE", "2500"],
        ["CROWN", "200 AND UP"],
        ["ALL CROWNS", "50000"],
        ["KILN", "25000"],
        ["SILENT RUN", "50000"],
      ];
      rows.forEach((r, i) => {
        const y = view.h * 0.3 + i * (narrow ? 24 : 30);
        const sz = narrow ? 12 : 15;
        text(r[0], view.cx - 12, y, sz, "#9eefff", "right");
        text(r[1], view.cx + 12, y, sz, "#ffd27a", "left");
      });
    } else {
      text("LANE RECORDS", view.cx, view.h * 0.16, narrow ? 26 : 32, "#7cff6b", "center");
      const rows = loadScores();
      rows.forEach((r, i) => {
        const y = view.h * 0.3 + i * (narrow ? 28 : 34);
        const sz = narrow ? 13 : 16;
        text(String(i + 1).padStart(2, "0"), view.w * 0.12, y, sz, "#1f6b38", "left");
        text(r.name, view.w * 0.28, y, sz, "#9eefff", "left");
        text(String(r.score).padStart(7, "0"), view.w * 0.88, y, sz, "#ffd27a", "right");
      });
    }

    const labels = DIFF_ORDER.map((id) => (id === state.diff.id ? "[" + DIFFS[id].label + "]" : DIFFS[id].label)).join("    ");
    text(labels, view.cx, view.h - 78, 16, "#ffb020", "center");
    text("LEFT AND RIGHT SELECT THE BURN", view.cx, view.h - 56, 12, "#1f6b38", "center");
    if (Math.sin(state.attractT * 5) > 0) {
      text("PRESS START", view.cx, view.h - 30, 18, "#7cff6b", "center");
    }
  }

  function drawTally() {
    text("HEARTH DOWN", view.cx, view.h * 0.22, 36, "#7cff6b", "center");
    text("WAVE " + state.wave + "  HOLDS", view.cx, view.h * 0.22 + 34, 14, "#9eefff", "center");
    state.tallyLines.forEach((row, i) => {
      const y = view.h * 0.4 + i * 32;
      text(row[0], view.cx - 16, y, 16, "#9eefff", "right");
      text(String(row[1]).padStart(6, "0"), view.cx + 16, y, 16, "#ffd27a", "left");
    });
    text("SCORE  " + String(state.score).padStart(7, "0"), view.cx, view.h * 0.78, 18, "#7cff6b", "center");
    if (Math.sin(state.tallyT * 6) > 0) text("FIRE TO CONTINUE", view.cx, view.h - 36, 14, "#ffd27a", "center");
  }

  function drawInitials() {
    text("LANE CLOSED", view.cx, view.h * 0.24, 36, "#ff3355", "center");
    text("SCORE  " + String(state.score).padStart(7, "0"), view.cx, view.h * 0.24 + 40, 16, "#ffd27a", "center");
    text("SIGN THE RECORD", view.cx, view.h * 0.46, 14, "#9eefff", "center");
    state.letters.forEach((ch, i) => {
      const x = view.cx + (i - 1) * 54;
      const on = i === state.letterI;
      text(ch, x, view.h * 0.56, 42, on ? "#7cff6b" : "#1f6b38", "center");
      if (on) seg(x - 16, view.h * 0.56 + 48, x + 16, view.h * 0.56 + 48, "#7cff6b", 1.6);
    });
    text("UP DOWN CHANGE    FIRE LOCKS A LETTER", view.cx, view.h - 40, 13, "#9eefff", "center");
  }

  function drawOver() {
    text("LANE CLOSED", view.cx, view.h * 0.28, 40, "#ff3355", "center");
    text("SCORE  " + String(state.score).padStart(7, "0"), view.cx, view.h * 0.28 + 48, 18, "#ffd27a", "center");
    if (state.overRank) text("RANK " + state.overRank, view.cx, view.h * 0.28 + 80, 16, "#7cff6b", "center");
    text("PRESS START", view.cx, view.h * 0.62, 18, Math.sin(state.attractT * 5) > 0 ? "#7cff6b" : "#1f6b38", "center");
    state.attractT += 0.016;
  }

  function frame(now) {
    const raw = Math.min(0.05, (now - (frame.prev || now)) / 1000 || 0.016);
    frame.prev = now;
    if (!(state.demo || state.forceAI) && state.mode === "play" && !state.paused) {
      if (state.keys["arrowleft"] || state.keys["a"]) state.want.x = -1;
      else if (state.keys["arrowright"] || state.keys["d"]) state.want.x = 1;
      else if (!state.aimLive) state.want.x = 0;
      if (state.keys["arrowup"] || state.keys["w"]) state.want.y = -1;
      else if (state.keys["arrowdown"] || state.keys["s"]) state.want.y = 1;
      else if (!state.aimLive) state.want.y = 0;
    }
    const steps = clamp(state.fast | 0, 1, 8);
    for (let i = 0; i < steps; i++) {
      update(raw);
      syncCam(raw);
    }

    const musicPhase = state.mode === "attract" || state.mode === "over" || state.mode === "initials" ? "attract" : state.phase;
    AudioBus.mood(musicPhase, state.irisHot === true);

    clear();
    if (state.mode === "attract") {
      drawAttract();
    } else if (state.mode === "initials") {
      drawStars(false);
      drawInitials();
    } else if (state.mode === "over") {
      drawStars(false);
      drawOver();
    } else {
      ctx.save();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
      }
      ctx.translate(view.cx, view.cy);
      ctx.rotate(-state.yoke.x * 0.12);
      ctx.translate(-view.cx, -view.cy);
      drawWorld();
      ctx.restore();
      if (state.mode === "play" || state.mode === "boom" || state.mode === "slam") {
        drawBolts();
        drawReticle();
        drawCockpit();
      }
      if (state.mode === "announce") drawAnnounce();
      else drawHUD();
      if (state.mode === "tally") drawTally();
      if (state.mode === "dead") text("MARROW HIT", view.cx, view.cy, 28, "#ff3355", "center");
      if (state.paused) {
        text("PAUSED", view.cx, view.cy - 10, 36, "#7cff6b", "center");
        text("ESC TO RESUME", view.cx, view.cy + 34, 14, "#ffd27a", "center");
      }
    }
    if (state.flash > 0) {
      ctx.globalAlpha = Math.min(0.65, state.flash * 0.55);
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }

  function setAimFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    state.pointer.x = x;
    state.pointer.y = y;
    state.want.x = aimCurve(clamp((x - 0.5) / 0.5, -1, 1));
    state.want.y = aimCurve(clamp((y - 0.5) / 0.48, -1, 1));
    state.aimLive = true;
  }

  function startFromAttract() {
    AudioBus.arm();
    AudioBus.ui();
    state._attractDiff = state.diff.id;
    newGame(false);
  }

  function onStartPressed() {
    if (state.mode === "attract" || state.demo || state.mode === "over") startFromAttract();
    else if (state.mode === "announce") state.announceT = 0;
    else if (state.mode === "tally") finishTally();
    else if (state.mode === "initials") lockLetter();
  }

  function lockLetter() {
    AudioBus.ui();
    if (state.letterI < 2) state.letterI += 1;
    else commitInitials();
  }
  function cycleLetter(dir) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const i = alphabet.indexOf(state.letters[state.letterI]);
    state.letters[state.letterI] = alphabet[(i + dir + 26) % 26];
    AudioBus.ui();
  }
  function cycleDiff(dir) {
    if (!(state.mode === "attract" || state.mode === "over")) return;
    const i = DIFF_ORDER.indexOf(state.diff.id);
    state.diff = DIFFS[DIFF_ORDER[(i + dir + 3) % 3]];
    state._attractDiff = state.diff.id;
    AudioBus.ui();
  }

  window.addEventListener("resize", resize);
  resize();

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    AudioBus.arm();
    setAimFromEvent(e);
    state.holding = true;
    if (state.mode === "attract" || state.mode === "over" || state.demo) onStartPressed();
    else if (state.mode === "announce") state.announceT = 0;
    else if (state.mode === "tally") finishTally();
    else if (state.mode === "play") fire();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (state.mode === "initials") return;
    setAimFromEvent(e);
  });
  window.addEventListener("pointerup", () => { state.holding = false; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    AudioBus.arm();
    state.keys[k] = true;
    if (k === "m") {
      state.muted = AudioBus.toggle();
      return;
    }
    if (k === "escape" && state.mode === "play") {
      state.paused = !state.paused;
      return;
    }
    if (k === "arrowleft") cycleDiff(-1);
    if (k === "arrowright") cycleDiff(1);
    if (state.mode === "initials") {
      if (k === "arrowup" || k === "w") cycleLetter(1);
      else if (k === "arrowdown" || k === "s") cycleLetter(-1);
      else if (k === "arrowleft" || k === "a") state.letterI = Math.max(0, state.letterI - 1);
      else if (k === "arrowright" || k === "d") state.letterI = Math.min(2, state.letterI + 1);
      else if (k === " " || k === "enter") lockLetter();
      else if (k.length === 1 && k >= "a" && k <= "z") {
        state.letters[state.letterI] = k.toUpperCase();
        if (state.letterI < 2) state.letterI += 1;
        else commitInitials();
      }
      return;
    }
    if (k === " " || k === "enter") {
      if (state.mode === "attract" || state.mode === "over" || state.demo) onStartPressed();
      else if (state.mode === "announce") state.announceT = 0;
      else if (state.mode === "tally") finishTally();
      else if (state.mode === "play" && !state.paused) state.holding = true;
    }
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    state.keys[k] = false;
    if (k === " " || k === "enter") state.holding = false;
  });
  window.addEventListener("blur", () => {
    state.holding = false;
    state.keys = {};
    if (state.mode === "play") state.paused = true;
  });

  const padPrev = { fire: false, left: false, right: false, up: false, down: false, start: false };
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    if (Math.hypot(ax, ay) > 0.18) {
      state.aimLive = true;
      state.want.x = aimCurve(clamp(ax * 1.15, -1, 1));
      state.want.y = aimCurve(clamp(ay * 1.15, -1, 1));
    }
    const fire = !!(pad.buttons[0] && pad.buttons[0].pressed) || !!(pad.buttons[7] && pad.buttons[7].pressed);
    if (fire && !padPrev.fire) {
      AudioBus.arm();
      if (state.mode === "attract" || state.mode === "over" || state.demo) onStartPressed();
      else if (state.mode === "play") state.holding = true;
      else if (state.mode === "announce") state.announceT = 0;
      else if (state.mode === "tally") finishTally();
      else if (state.mode === "initials") lockLetter();
    }
    if (!fire && padPrev.fire) state.holding = !!state.keys[" "];
    const left = pad.buttons[14] && pad.buttons[14].pressed;
    const right = pad.buttons[15] && pad.buttons[15].pressed;
    const up = pad.buttons[12] && pad.buttons[12].pressed;
    const down = pad.buttons[13] && pad.buttons[13].pressed;
    if (left && !padPrev.left) {
      if (state.mode === "initials") state.letterI = Math.max(0, state.letterI - 1);
      else cycleDiff(-1);
    }
    if (right && !padPrev.right) {
      if (state.mode === "initials") state.letterI = Math.min(2, state.letterI + 1);
      else cycleDiff(1);
    }
    if (up && !padPrev.up && state.mode === "initials") cycleLetter(1);
    if (down && !padPrev.down && state.mode === "initials") cycleLetter(-1);
    const start = pad.buttons[9] && pad.buttons[9].pressed;
    if (start && !padPrev.start && state.mode === "play") state.paused = !state.paused;
    padPrev.fire = fire;
    padPrev.left = !!left;
    padPrev.right = !!right;
    padPrev.up = !!up;
    padPrev.down = !!down;
    padPrev.start = !!start;
  }
  setInterval(pollPad, 16);

  function dump() {
    return {
      mode: state.mode,
      phase: state.phase,
      phaseN: PHASES.findIndex((p) => p.id === state.phase) + 1,
      wave: state.wave,
      score: state.score,
      vanes: state.vanes,
      hurts: state.hurts,
      ents: state.ents.length,
      crownsGot: state.crownsGot,
      crownsTotal: state.crownsTotal,
      clock: Math.round(state.clock * 10) / 10,
      run: Math.round(state.run),
      iris: state.irisHot,
      demo: state.demo,
      ships: state.ents.filter((e) => e.ship).length,
      shots: state.ents.filter((e) => e.type === "fireball").length,
    };
  }

  window.__cinder = {
    dump,
    start(id) {
      if (id && DIFFS[id]) state.diff = DIFFS[id];
      state.forceAI = false;
      newGame(false);
    },
    demo() { newGame(true); },
    goto(name) {
      state.demo = false;
      state.forceAI = false;
      if (state.mode === "attract") {
        state.wave = 1;
        state.score = 0;
        state.vanes = state.diff.vanes;
        state.maxVanes = state.diff.vanes;
      }
      beginPhase(name, true);
    },
    set forceAI(v) { state.forceAI = v; },
    get forceAI() { return state.forceAI; },
    set fast(v) { state.fast = v; },
    get fast() { return state.fast; },
    fire,
    hurt,
    get mode() { return state.mode; },
    get score() { return state.score; },
  };
  window.__ready = true;
  requestAnimationFrame(frame);
})();
