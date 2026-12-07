(function () {
  const LOOK = {
    piney: { sky0: "#7ea9c6", sky1: "#f2d7b0", far: "#2d4a3c", mid: "#3c624c", ground: "#6d8a46", ground2: "#567238", ink: "#243028" },
    prairie: { sky0: "#89b6d6", sky1: "#f6e0b6", far: "#8ea15f", mid: "#b7b36a", ground: "#c6a15c", ground2: "#a68446", ink: "#3a2c1c" },
    plains: { sky0: "#8eb8d4", sky1: "#f3d7a6", far: "#c2ae86", mid: "#b39662", ground: "#c9a66a", ground2: "#a8864c", ink: "#3a2c1c" },
    desert: { sky0: "#e7c59a", sky1: "#f6e2c4", far: "#d2b08a", mid: "#c49268", ground: "#e0c08a", ground2: "#c9a472", ink: "#4a3424" },
    mountains: { sky0: "#8eabbf", sky1: "#e7d3b4", far: "#6a625c", mid: "#8d8072", ground: "#b49668", ground2: "#967b50", ink: "#2c2622" },
    rio: { sky0: "#d2b48c", sky1: "#f0d8b6", far: "#c9ae8a", mid: "#b99668", ground: "#c9ae78", ground2: "#a88b58", ink: "#3a2c1c" }
  };

  const cache = {};

  function rngItems(key, count, span) {
    if (cache[key]) return cache[key];
    let s = 7;
    for (let i = 0; i < key.length; i++) s = (Math.imul(s, 33) + key.charCodeAt(i)) >>> 0;
    const items = [];
    for (let i = 0; i < count; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      items.push({ x: s % span, k: s % 5, h: 0.65 + ((s >>> 8) % 70) / 100 });
    }
    cache[key] = items;
    return items;
  }

  function sky(ctx, w, h, look, weather, clock) {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    let c0 = look.sky0;
    let c1 = look.sky1;
    if (weather === "a blue norther" || weather === "freezing" || weather === "cold") { c0 = "#8ea0ae"; c1 = "#d5dde2"; }
    if (weather === "stormy" || weather === "a gullywasher") { c0 = "#5d6d78"; c1 = "#a9b4b0"; }
    if (weather === "dusty") { c0 = "#c9a36a"; c1 = "#e6d0a4"; }
    if (weather === "scorching") { c0 = "#f0c48a"; c1 = "#f8e6c4"; }
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const hot = weather === "scorching" || weather === "hot";
    const sunY = h * (hot ? 0.16 : 0.22);
    ctx.fillStyle = weather === "stormy" ? "rgba(255,244,220,.25)" : "rgba(255,244,210,.92)";
    ctx.beginPath();
    ctx.arc(w * 0.78, sunY, hot ? 28 : 20, 0, Math.PI * 2);
    ctx.fill();
    if (weather !== "stormy" && weather !== "a gullywasher" && weather !== "dusty") {
      ctx.fillStyle = "rgba(255,255,255,.78)";
      rngItems("clouds", 4, 1000).forEach((cl, i) => {
        const x = ((cl.x + clock * (8 + i)) % (w + 160)) - 80;
        const y = h * (0.08 + (i % 3) * 0.05);
        ctx.beginPath();
        ctx.ellipse(x, y, 36 + cl.h * 20, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 22, y + 2, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function hills(ctx, w, h, y, color, scroll, amp, step) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const n = Math.sin((x + scroll) * step) * amp + Math.sin((x + scroll) * step * 0.37) * amp * 0.45;
      ctx.lineTo(x, y + n);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function tree(ctx, x, y, s, kind, ink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (kind === "pine") {
      ctx.fillStyle = "#234232";
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(22, -28);
      ctx.lineTo(-22, -28);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.lineTo(28, -8);
      ctx.lineTo(-28, -8);
      ctx.fill();
      ctx.fillStyle = "#6b4228";
      ctx.fillRect(-3, -8, 6, 16);
    } else if (kind === "oak") {
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(-3, -18, 6, 20);
      ctx.fillStyle = "#3d6a3a";
      ctx.beginPath();
      ctx.ellipse(0, -36, 26, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(-16, -28, 16, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(16, -26, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "mesquite") {
      ctx.strokeStyle = ink;
      ctx.fillStyle = "#4e6a38";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -20, -28, -18);
      ctx.quadraticCurveTo(-6, -28, 8, -16);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-26, -22, 14, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(6, -20, 12, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "yucca") {
      ctx.strokeStyle = "#6d8a52";
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(i * 7, -28 - Math.abs(i));
        ctx.stroke();
      }
      ctx.fillStyle = "#efe6c8";
      ctx.beginPath();
      ctx.ellipse(0, -34, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "willow") {
      ctx.strokeStyle = "#6a8a48";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        ctx.moveTo(i * 4, -20);
        ctx.quadraticCurveTo(i * 6, -4, i * 5, 4);
      }
      ctx.stroke();
      ctx.fillStyle = "#3e6a40";
      ctx.beginPath();
      ctx.ellipse(0, -28, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#7d8a70";
      ctx.beginPath();
      ctx.ellipse(0, -16, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function plantKind(biome, k) {
    if (biome === "piney") return k % 2 ? "pine" : "oak";
    if (biome === "prairie") return k % 3 === 0 ? "oak" : "mesquite";
    if (biome === "mountains") return k % 2 ? "pine" : "yucca";
    if (biome === "rio") return k % 2 ? "willow" : "mesquite";
    if (biome === "desert") return "yucca";
    return "mesquite";
  }

  function wheel(ctx, x, y, r, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.strokeStyle = "#3a2718";
    ctx.fillStyle = "#d8c7a4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawOx(ctx, x, y, s, phase, coat) {
    const step = Math.sin(phase);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = coat;
    const legs = [[-18, 0], [-6, Math.PI], [10, 0], [22, Math.PI]];
    ctx.strokeStyle = "#3a2718";
    ctx.lineWidth = 3;
    legs.forEach((leg) => {
      ctx.beginPath();
      ctx.moveTo(leg[0], -12);
      ctx.lineTo(leg[0] + Math.sin(phase + leg[1]) * 5, 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.ellipse(4, -28, 28, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-26, -34, 12, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#efe6d0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-32, -40);
    ctx.quadraticCurveTo(-46, -56, -30, -46);
    ctx.moveTo(-24, -42);
    ctx.quadraticCurveTo(-18, -58, -16, -44);
    ctx.stroke();
    ctx.fillStyle = "#2a2118";
    ctx.beginPath();
    ctx.arc(-34, -36, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = coat;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, -30);
    ctx.quadraticCurveTo(44, -38 + step * 4, 40, -18);
    ctx.stroke();
    ctx.restore();
  }

  function drawWagon(ctx, x, y, s, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    wheel(ctx, -16, -6, 14, spin);
    wheel(ctx, 24, -6, 14, spin);
    ctx.fillStyle = "#6b4226";
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-36, -32, 74, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#efe6d2";
    ctx.beginPath();
    ctx.moveTo(-32, -32);
    ctx.quadraticCurveTo(-34, -58, -8, -56);
    ctx.quadraticCurveTo(16, -62, 34, -48);
    ctx.quadraticCurveTo(38, -36, 34, -32);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(90,70,40,.35)";
    ctx.beginPath();
    ctx.moveTo(-8, -56);
    ctx.lineTo(-6, -32);
    ctx.moveTo(14, -54);
    ctx.lineTo(14, -32);
    ctx.stroke();
    ctx.fillStyle = "#8d5a32";
    ctx.fillRect(30, -28, 12, 16);
    ctx.strokeRect(30, -28, 12, 16);
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(-8, -40, 10, 6);
    ctx.restore();
  }

  function drawLonghorn(ctx, x, y, s, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#8a623c";
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -16, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-20, -20, 8, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#f0e2c4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(-40, -36, -18, -18);
    ctx.moveTo(-18, -24);
    ctx.quadraticCurveTo(-6, -40, -8, -18);
    ctx.stroke();
    ctx.restore();
  }

  function landmarkIcon(ctx, x, ground, lm, s) {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(s, s);
    ctx.fillStyle = "#6b4226";
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 2;
    if (lm.kind === "bridge") {
      ctx.strokeStyle = "#4a3424";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-18, -26);
      ctx.lineTo(18, -26);
      ctx.lineTo(30, 0);
      ctx.moveTo(-18, -26);
      ctx.quadraticCurveTo(0, -48, 18, -26);
      ctx.stroke();
      ctx.fillStyle = "#8d6a3a";
      ctx.fillRect(-20, -8, 40, 6);
    } else if (lm.kind === "river" || lm.id === "horsehead") {
      ctx.fillStyle = "#8d7348";
      ctx.fillRect(-34, -8, 68, 8);
      ctx.fillStyle = "#7ea0a8";
      ctx.fillRect(-34, -16, 68, 8);
      if (lm.id === "horsehead") {
        ctx.strokeStyle = "#f4efe4";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-8, -24, 6, Math.PI, 0);
        ctx.moveTo(-14, -24);
        ctx.lineTo(-12, -14);
        ctx.moveTo(-2, -24);
        ctx.lineTo(-4, -14);
        ctx.stroke();
      }
    } else if (lm.kind === "spring") {
      ctx.fillStyle = "#7ea8a0";
      ctx.beginPath();
      ctx.ellipse(0, -6, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      tree(ctx, 18, 0, 0.7, "oak", "#243028");
    } else if (lm.kind === "pass") {
      ctx.fillStyle = "#a89070";
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(-20, -36);
      ctx.lineTo(-6, 0);
      ctx.lineTo(8, -28);
      ctx.lineTo(28, 0);
      ctx.fill();
    } else if (lm.kind === "fort" || lm.kind === "ruin") {
      ctx.fillStyle = lm.kind === "ruin" ? "#b9a48a" : "#d2c2a4";
      ctx.fillRect(-18, -28, 14, 28);
      ctx.fillRect(8, -22, 12, 22);
      if (lm.kind === "fort") {
        ctx.strokeStyle = "#7c2f2a";
        ctx.beginPath();
        ctx.moveTo(-4, -28);
        ctx.lineTo(-4, -44);
        ctx.moveTo(-4, -40);
        ctx.lineTo(8, -36);
        ctx.lineTo(-4, -32);
        ctx.stroke();
      }
    } else if (lm.kind === "end") {
      ctx.fillStyle = "#d8c8a6";
      ctx.fillRect(-22, -20, 16, 20);
      ctx.fillRect(2, -28, 18, 28);
      ctx.fillStyle = "#7c2f2a";
      ctx.beginPath();
      ctx.moveTo(-24, -20);
      ctx.lineTo(-14, -28);
      ctx.lineTo(-4, -20);
      ctx.fill();
    } else {
      ctx.fillStyle = "#8d5a32";
      ctx.fillRect(-16, -26, 32, 26);
      ctx.fillStyle = "#7c2f2a";
      ctx.beginPath();
      ctx.moveTo(-20, -24);
      ctx.lineTo(0, -38);
      ctx.lineTo(20, -24);
      ctx.fill();
    }
    ctx.restore();
  }

  function party(ctx, w, h, g, scroll, clock, moving) {
    const ground = h * 0.78;
    const pace = (g && g.pace) || "steady";
    const speed = moving ? (pace === "grueling" ? 1.35 : pace === "easy" ? 0.7 : 1) : 0.25;
    const phase = clock * 7 * speed;
    const bob = Math.sin(clock * 8 * speed) * (moving ? 1.5 : 0.4);
    const base = w * 0.62;
    const oxen = g ? g.oxen : 2;
    const s = Math.max(0.85, Math.min(1.35, w / 900));
    if (oxen >= 4) {
      drawOx(ctx, base - 210 * s, ground + bob, s * 0.72, phase, "#a8845a");
      drawOx(ctx, base - 168 * s, ground + bob, s * 0.72, phase + 1, "#8c6239");
    }
    if (oxen >= 1) drawOx(ctx, base - 78 * s, ground + bob, s, phase + 0.4, "#c4a06a");
    if (oxen >= 2) drawOx(ctx, base - 28 * s, ground + bob, s, phase + 2, "#8c6239");
    drawWagon(ctx, base + 70 * s, ground + bob, s, phase);
    if (g && g.herd > 0) {
      const n = Math.min(3, g.herd);
      for (let i = 0; i < n; i++) drawLonghorn(ctx, base + (150 + i * 48) * s, ground + 8, s * 0.75, phase + i);
    }
    if (moving) {
      ctx.fillStyle = "rgba(90,70,40,.25)";
      for (let i = 0; i < 5; i++) {
        const dx = ((clock * 40 + i * 30) % 70);
        ctx.beginPath();
        ctx.ellipse(base + 90 * s + dx, ground - 4, 8 + i, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (g && !g.atLandmark && g.nextIndex < (window.TT.LANDMARKS || []).length) {
      const next = window.TT.LANDMARKS[g.nextIndex];
      const dist = next.mile - g.miles;
      if (dist < 70) {
        const t = 1 - dist / 70;
        landmarkIcon(ctx, w * (0.08 + t * 0.34), ground, next, 0.7 + t * 0.5);
      }
    }
  }

  function weatherFx(ctx, w, h, weather, clock) {
    if (weather === "a gullywasher" || weather === "stormy") {
      ctx.strokeStyle = "rgba(210,220,230,.45)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 40; i++) {
        const x = (i * 53 + clock * 180) % w;
        const y = (i * 97 + clock * 320) % h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 14);
        ctx.stroke();
      }
    }
    if (weather === "dusty") {
      ctx.fillStyle = "rgba(180,140,70,.18)";
      ctx.fillRect(0, 0, w, h);
    }
    if (weather === "stormy" && Math.sin(clock * 9) > 0.97) {
      ctx.fillStyle = "rgba(255,255,255,.45)";
      ctx.fillRect(0, 0, w, h);
    }
    if (weather === "a blue norther" || weather === "freezing") {
      ctx.fillStyle = "rgba(180,200,220,.12)";
      ctx.fillRect(0, 0, w, h);
    }
  }

  function travel(ctx, w, h, g, scroll, clock, moving) {
    const biome = window.TT.biome(g);
    const look = LOOK[biome] || LOOK.plains;
    const weather = g.weather || "fair";
    sky(ctx, w, h, look, weather, clock);
    const horizon = h * 0.56;
    if (biome === "mountains") hills(ctx, w, h, horizon - 30, look.far, scroll * 0.15, 36, 0.01);
    hills(ctx, w, h, horizon, look.far, scroll * 0.25, biome === "desert" ? 10 : 18, 0.008);
    hills(ctx, w, h, horizon + 18, look.mid, scroll * 0.45, 12, 0.012);
    const ground = h * 0.78;
    const grd = ctx.createLinearGradient(0, ground - 10, 0, h);
    let g0 = look.ground;
    let g1 = look.ground2;
    if (weather === "a blue norther" || weather === "freezing") { g0 = "#d5d8d2"; g1 = "#b7bdb8"; }
    if (weather === "a gullywasher") { g0 = "#6d7a48"; g1 = "#4e5a34"; }
    grd.addColorStop(0, g0);
    grd.addColorStop(1, g1);
    ctx.fillStyle = grd;
    ctx.fillRect(0, ground - 8, w, h);
    const plants = rngItems(biome + "-plants", 18, 1600);
    plants.forEach((p) => {
      const x = ((p.x - scroll * 0.85) % 1600 + 1600) % 1600 - 40;
      if (x > -40 && x < w + 40) tree(ctx, x, ground, p.h, plantKind(biome, p.k), look.ink);
    });
    if (biome === "prairie" && (g.month === 3 || g.month === 4)) {
      ctx.fillStyle = "#3d4e9a";
      for (let i = 0; i < 24; i++) {
        const x = ((i * 47 - scroll) % w + w) % w;
        ctx.fillRect(x, ground - 6 - (i % 4), 3, 3);
      }
    }
    party(ctx, w, h, g, scroll, clock, moving);
    weatherFx(ctx, w, h, weather, clock);
    if (g.banner) {
      ctx.fillStyle = "rgba(36,28,22,.78)";
      roundRect(ctx, 16, 14, Math.min(w - 32, 640), 36, 6);
      ctx.fill();
      ctx.fillStyle = "#f3e6c9";
      ctx.font = "600 15px Palatino, Georgia, serif";
      ctx.fillText(g.banner.slice(0, 92), 28, 37);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function vignette(ctx, w, h, lm) {
    const fake = { weather: "fair", month: 4, miles: lm.mile, nextIndex: 0, atLandmark: true, hereIndex: 0, oxen: 2, herd: 0, pace: "steady", banner: "" };
    const prevBiome = window.TT.biome;
    window.TT.biome = function () { return lm.place; };
    travel(ctx, w, h, fake, 40, 2, false);
    window.TT.biome = prevBiome;
    landmarkIcon(ctx, w * 0.5, h * 0.78, lm, Math.min(1.8, w / 420));
  }

  function animal(ctx, kind, x, y, s, phase, dead) {
    ctx.save();
    ctx.translate(x, y);
    if (dead) ctx.rotate(Math.PI);
    ctx.scale(s, s);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#2a2118";
    ctx.fillStyle = "#8a6244";
    if (kind === "rabbit") {
      ctx.fillStyle = "#8d7356";
      ctx.beginPath();
      ctx.ellipse(0, -8, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-8, -16, 3, 8, -0.2, 0, Math.PI * 2);
      ctx.ellipse(-2, -16, 3, 8, 0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (kind === "turkey") {
      ctx.fillStyle = "#5c4030";
      ctx.beginPath();
      ctx.ellipse(6, -12, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7c2f2a";
      ctx.beginPath();
      ctx.ellipse(-8, -16, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3a2a22";
      ctx.beginPath();
      ctx.arc(18, -12, 10, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
    } else if (kind === "deer" || kind === "prong") {
      ctx.fillStyle = kind === "prong" ? "#c2a06a" : "#a87848";
      ctx.beginPath();
      ctx.ellipse(6, -22, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-22, -30, 8, 6, -0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (kind === "deer") {
        ctx.strokeStyle = "#d8c8a4";
        ctx.beginPath();
        ctx.moveTo(-24, -34);
        ctx.lineTo(-30, -48);
        ctx.moveTo(-20, -34);
        ctx.lineTo(-14, -46);
        ctx.stroke();
      }
      ctx.fillStyle = "#f4efe4";
      ctx.fillRect(30, -26, 6, 8);
    } else if (kind === "javelina") {
      ctx.fillStyle = "#6e6a62";
      ctx.beginPath();
      ctx.ellipse(0, -14, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f0e6d4";
      ctx.fillRect(-8, -22, 18, 6);
    } else if (kind === "hog") {
      ctx.fillStyle = "#4a3b34";
      ctx.beginPath();
      ctx.ellipse(0, -16, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-28, -18, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (kind === "bison") {
      ctx.fillStyle = "#5c4034";
      ctx.beginPath();
      ctx.ellipse(10, -28, 40, 18, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-28, -40, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2a2118";
      ctx.beginPath();
      ctx.ellipse(-34, -28, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function map(ctx, w, h, g) {
    ctx.fillStyle = "#e7d3ae";
    ctx.fillRect(0, 0, w, h);
    const ring = window.TT.TEXAS || [];
    const pad = 18;
    const minLon = -106.7, maxLon = -93.45, minLat = 25.8, maxLat = 36.55;
    function proj(lon, lat) {
      return [
        pad + (lon - minLon) / (maxLon - minLon) * (w - pad * 2),
        pad + (maxLat - lat) / (maxLat - minLat) * (h - pad * 2)
      ];
    }
    ctx.beginPath();
    ring.forEach((p, i) => {
      const xy = proj(p[0], p[1]);
      if (i === 0) ctx.moveTo(xy[0], xy[1]);
      else ctx.lineTo(xy[0], xy[1]);
    });
    ctx.closePath();
    ctx.fillStyle = "#f4e7cb";
    ctx.strokeStyle = "#6b4226";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    const lms = window.TT.LANDMARKS;
    ctx.strokeStyle = "#7c2f2a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    lms.forEach((lm, i) => {
      const xy = proj(lm.lon, lm.lat);
      if (i === 0) ctx.moveTo(xy[0], xy[1]);
      else ctx.lineTo(xy[0], xy[1]);
    });
    ctx.stroke();
    lms.forEach((lm) => {
      const xy = proj(lm.lon, lm.lat);
      const here = g.atLandmark && lms[g.hereIndex] && lms[g.hereIndex].id === lm.id;
      const passed = lm.mile < g.miles || here;
      ctx.fillStyle = here ? "#7c2f2a" : passed ? "#6b4226" : "#c6a15b";
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], here ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = "12px Palatino, Georgia, serif";
    ctx.fillStyle = "#3a2c1c";
    ctx.textAlign = "left";
    lms.forEach((lm, i) => {
      const xy = proj(lm.lon, lm.lat);
      ctx.fillText(lm.name, xy[0] + 7, xy[1] + (i % 2 === 0 ? -8 : 12));
    });
    const pos = marker(g);
    if (pos) {
      const xy = proj(pos[0], pos[1]);
      ctx.strokeStyle = "#241c16";
      ctx.fillStyle = "#f4e7cb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function marker(g) {
    const lms = window.TT.LANDMARKS;
    if (g.atLandmark && g.hereIndex >= 0) return [lms[g.hereIndex].lon, lms[g.hereIndex].lat];
    const next = lms[g.nextIndex];
    const prev = lms[Math.max(0, g.nextIndex - 1)];
    if (!next || !prev) return null;
    const span = Math.max(1, next.mile - prev.mile);
    const t = Math.max(0, Math.min(1, (g.miles - prev.mile) / span));
    return [prev.lon + (next.lon - prev.lon) * t, prev.lat + (next.lat - prev.lat) * t];
  }

  window.TrailDraw = { travel, vignette, animal, map, LOOK, fit };
  function fit(canvas) {
    const r = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 280;
    const W = Math.max(1, Math.floor(w * r));
    const H = Math.max(1, Math.floor(h * r));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
})();
