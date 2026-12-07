/* Vector monitor: black field, phosphor strokes, a wide stencil alphabet. */
const Draw = (() => {
  const canvas = document.getElementById("view");
  const ctx = canvas.getContext("2d", { alpha: false });
  const view = { w: 1, h: 1, cx: 0, cy: 0, dpr: 1, focal: 400 };

  const RAW = {
    A: "0,14 5,0 10,14|2.2,8 7.8,8",
    B: "0,14 0,0 6.5,0 9,2.2 9,5.6 6.2,7 0,7|0,7 7,7 10,9.4 10,12 7,14 0,14",
    C: "9,2 6.5,0 2.5,0 0,3 0,11 2.5,14 6.5,14 9,12",
    D: "0,0 0,14 5.5,14 10,10.5 10,3.5 5.5,0 0,0",
    E: "10,0 0,0 0,14 10,14|0,7 7,7",
    F: "10,0 0,0 0,14|0,7 7,7",
    G: "9,2.5 6.5,0 2,0 0,3 0,11 2,14 7,14 10,11.5 10,7 5,7",
    H: "0,0 0,14|10,0 10,14|0,7 10,7",
    I: "2,0 8,0|5,0 5,14|2,14 8,14",
    J: "2,0 9,0|7,0 7,10 5,14 1.5,14 0,11",
    K: "0,0 0,14|9.5,0 0,7.5 10,14",
    L: "0,0 0,14 10,14",
    M: "0,14 0,0 5,7 10,0 10,14",
    N: "0,14 0,0 10,14 10,0",
    O: "3,0 7,0 10,3.2 10,10.8 7,14 3,14 0,10.8 0,3.2 3,0",
    P: "0,14 0,0 6.5,0 10,2.8 10,5.4 6.5,7.4 0,7.4",
    Q: "3,0 7,0 10,3.2 10,10.8 7,14 3,14 0,10.8 0,3.2 3,0|6,9 11,14",
    R: "0,14 0,0 6.5,0 10,2.6 10,5.2 6.4,7.4 0,7.4|5,7.4 10,14",
    S: "9.5,2 7,0 2.5,0 0,2.6 2.2,6.2 7.6,7.8 10,10.6 8,14 2.2,14 0,12",
    T: "0,0 10,0|5,0 5,14",
    U: "0,0 0,11 2.6,14 7.4,14 10,11 10,0",
    V: "0,0 5,14 10,0",
    W: "0,0 2,14 5,6 8,14 10,0",
    X: "0,0 10,14|10,0 0,14",
    Y: "0,0 5,7 10,0|5,7 5,14",
    Z: "0,0 10,0 0,14 10,14",
    0: "3,0 7,0 10,3 10,11 7,14 3,14 0,11 0,3 3,0|2,12 8,2",
    1: "3,3 5,0 5,14|2,14 8,14",
    2: "0,3 2,0 8,0 10,2.5 10,5.5 0,14 10,14",
    3: "0,1 3,0 8,0 10,2 7.2,6.6 10,7.2 10,11.5 7.5,14 2,14 0,12",
    4: "8,0 8,14|8,0 0,8 10,8",
    5: "10,0 0,0 0,6.2 7,6.2 10,8.6 10,11.6 7.2,14 0,14",
    6: "8,1 4,0 1,3 0,8 2,14 8,14 10,11.4 10,8.4 7,6.6 1.2,7.4",
    7: "0,0 10,0 3.2,14",
    8: "2,0 8,0 10,2.4 8,6.6 2,6.6 0,2.4 2,0|2,7.4 8,7.4 10,10.2 8,14 2,14 0,10.2 2,7.4",
    9: "2,13 6,14 9,11 10,6 8,0 2,0 0,2.6 0,5.6 3,7.4 8.8,6.6",
    "-": "2,7 8,7",
    ".": "4,12 6,12 6,14 4,14 4,12",
    "'": "4,0 6,0 5,4",
    "+": "5,3 5,11|1.5,7 8.5,7",
    "!": "5,0 5,9|4,12 6,12 6,14 4,14 4,12",
    "?": "0,3 2,0 8,0 10,2.6 8,6 5,7.2 5,9|4,12 6,12 6,14 4,14 4,12",
    ":": "4,3 6,3 6,5 4,5 4,3|4,10 6,10 6,12 4,12 4,10",
    "/": "10,0 0,14",
    ",": "5,11 7,11 5,15",
  };

  const GLYPH = {};
  for (const ch in RAW) {
    GLYPH[ch] = RAW[ch].split("|").map((poly) =>
      poly.trim().split(/\s+/).map((p) => p.split(",").map(Number))
    );
  }

  function resize() {
    view.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(view.w * view.dpr));
    canvas.height = Math.max(1, Math.floor(view.h * view.dpr));
    view.cx = view.w / 2;
    view.cy = view.h / 2;
    view.focal = view.h * 0.46;
  }

  function clear() {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }

  function stroke(color, width, pts, alpha) {
    if (!pts || pts.length < 2) return;
    const a = alpha == null ? 1 : alpha;
    if (a < 0.03) return;
    let span = 0;
    for (let i = 1; i < pts.length; i++) {
      span = Math.max(span, Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    // A fixed pixel halo melts a small hull into a blob. Long structure
    // still gets a phosphor edge; packed edges and small type stay a hard core.
    const t = Math.min(1, Math.max(0, (span - 14) / 70));
    const halo = 0.8 + t * 4.4;
    const mid = halo * 0.42;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color;
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.14 * a;
    ctx.lineWidth = width + halo;
    ctx.stroke();
    ctx.globalAlpha = 0.36 * a;
    ctx.lineWidth = width + mid;
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    ctx.lineJoin = "miter";
    ctx.lineCap = "butt";
    ctx.miterLimit = 3;
    ctx.globalAlpha = Math.min(1, a);
    ctx.lineWidth = Math.max(1.1, width);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function seg(x1, y1, x2, y2, color, width, alpha) {
    stroke(color, width || 1.4, [[x1, y1], [x2, y2]], alpha);
  }

  function measure(str, size) {
    const s = String(str).toUpperCase();
    const gw = size * (10 / 14);
    const gap = size * 0.22;
    let w = 0;
    for (let i = 0; i < s.length; i++) w += (s[i] === " " ? gw * 0.55 : gw) + gap;
    return Math.max(0, w - gap);
  }

  function text(str, x, y, size, color, align) {
    const s = String(str).toUpperCase();
    const gw = size * (10 / 14);
    const gap = size * 0.22;
    let pen = x;
    const width = measure(s, size);
    if (align === "center") pen = x - width / 2;
    else if (align === "right") pen = x - width;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch !== " " && GLYPH[ch]) {
        const sx = gw / 10;
        const sy = size / 14;
        for (const poly of GLYPH[ch]) {
          const pts = poly.map(([px, py]) => [pen + px * sx, y + py * sy]);
          stroke(color, Math.max(1, size * 0.055), pts);
        }
      }
      pen += (ch === " " ? gw * 0.55 : gw) + gap;
    }
  }

  return { canvas, ctx, view, resize, clear, stroke, seg, text, measure };
})();
