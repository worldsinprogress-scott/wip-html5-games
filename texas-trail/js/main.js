(function () {
  const TT = window.TT;
  const UI = window.TrailUI;
  const SAVE = "texas-trail-save";
  const GRAVES = "texas-trail-graves";
  const MUTE = "texas-trail-mute";
  const DEFAULTS = ["Sam", "Whit", "Calla", "Booker", "Nell"];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(location.search);
  const stage = document.getElementById("stage");
  const live = document.getElementById("live");

  let g = null;
  let draft = { profession: "homesteader", names: ["", "", "", "", ""], month: 4, cart: null };
  let screen = "title";
  let rolling = false;
  let resume = false;
  let steps = [];
  let pendingChoices = null;
  let paint = "none";
  let vignetteLm = null;
  let play = null;
  let clock = 0;
  let scroll = 0;
  let dayAcc = 0;
  let last = 0;
  let lastWeather = "";
  let hoofTick = 0;
  const keys = { left: false, right: false };

  function say(text) {
    if (text) live.textContent = text;
  }

  function loadGraves() {
    try {
      const raw = JSON.parse(localStorage.getItem(GRAVES) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (err) {
      return [];
    }
  }

  function rememberGrave(grave) {
    if (!grave || !grave.name || params.get("scene") || params.get("verify")) return;
    const all = loadGraves();
    const key = grave.name + "|" + grave.mile + "|" + grave.date;
    if (all.some((item) => item.name + "|" + item.mile + "|" + item.date === key)) return;
    all.push({
      name: grave.name,
      deathId: grave.deathId,
      mile: grave.mile,
      date: grave.date,
      shout: grave.shout,
      epitaph: grave.line
    });
    while (all.length > 40) all.shift();
    try { localStorage.setItem(GRAVES, JSON.stringify(all)); } catch (err) { /* full disk is not a trail event */ }
  }

  function save() {
    if (!g || params.get("scene") || params.get("verify")) return;
    try { localStorage.setItem(SAVE, JSON.stringify(TT.snapshot(g))); } catch (err) { /* keep playing */ }
  }

  function savedGame() {
    try { return TT.restore(JSON.parse(localStorage.getItem(SAVE) || "null")); } catch (err) { return null; }
  }

  function setScreen(name) {
    screen = name;
    document.body.classList.toggle("in-title", name === "title");
  }

  function modalOpen() {
    const modal = document.getElementById("modal");
    return !!(modal && !modal.hidden);
  }

  function closeModal() {
    const modal = document.getElementById("modal");
    if (!modal) return;
    modal.hidden = true;
    modal.innerHTML = "";
    pendingChoices = null;
    if (paint === "vignette") paint = "travel";
  }

  function openModal(html) {
    if (!document.getElementById("modal")) renderTrail();
    const modal = document.getElementById("modal");
    modal.hidden = false;
    modal.innerHTML = html;
    rolling = false;
  }

  function filledNames() {
    return DEFAULTS.map((fallback, i) => {
      const value = (draft.names[i] || "").trim();
      return (value || fallback).slice(0, 18);
    });
  }

  function starterCart() {
    const cart = TT.emptyCart();
    cart.oxen = 2;
    return cart;
  }

  function sensibleCart(money, profession) {
    const cart = TT.emptyCart();
    const buy = (id, qty) => {
      const item = TT.GOODS.find((good) => good.id === id);
      const afford = Math.floor((money - TT.cartCost(cart, 1) + 1e-6) / item.price);
      cart[id] += Math.max(0, Math.min(item.max - cart[id], qty, afford));
    };
    if (profession === "baron") {
      buy("oxen", 6); buy("barrels", 6); buy("clothing", 5); buy("medicine", 2);
      buy("wheels", 2); buy("axles", 1); buy("tongues", 1); buy("bullets", 120);
      buy("herd", 4); buy("food", 2000);
    } else {
      buy("oxen", 4); buy("barrels", 4); buy("clothing", 4); buy("medicine", 2);
      buy("wheels", 1); buy("axles", 1); buy("tongues", 1); buy("bullets", 120);
      buy("food", 2000);
    }
    return cart;
  }

  function renderTitle() {
    setScreen("title");
    paint = "none";
    rolling = false;
    stage.innerHTML = UI.title(!!savedGame());
  }

  function renderJobs() {
    setScreen("jobs");
    paint = "none";
    stage.innerHTML = UI.jobs();
  }

  function renderNames() {
    setScreen("names");
    paint = "none";
    stage.innerHTML = UI.names(draft.names);
  }

  function renderMonths() {
    setScreen("months");
    paint = "none";
    stage.innerHTML = UI.months(draft.month);
  }

  function renderOutfit() {
    setScreen("store");
    paint = "none";
    if (!draft.cart) draft.cart = starterCart();
    const prof = TT.PROFESSIONS[draft.profession];
    stage.innerHTML = UI.store({
      mode: "outfit",
      kicker: "Caddo Mercantile",
      title: "Mrs. Inez Pell",
      intro: "Jefferson’s counter. She has seen outfits that were optimism with wheels.",
      cart: draft.cart,
      money: prof.money,
      cost: TT.cartCost(draft.cart, 1),
      mult: 1,
      remark: TT.pellRemark(draft.cart)
    });
  }

  function renderFort() {
    const here = TT.landmarkHere(g);
    if (!here || !here.store) return;
    setScreen("fort");
    paint = "none";
    rolling = false;
    stage.innerHTML = UI.store({
      mode: "fort",
      kicker: here.name,
      title: "The counter",
      intro: "Prices know how far you are from Jefferson. Selling brings half of that, and a look.",
      cart: g,
      money: g.money,
      mult: TT.priceMult(g)
    });
  }

  function trailItems() {
    const items = [
      { act: "roll", label: "Continue on the trail", primary: true },
      { act: "supplies", label: "Check supplies" },
      { act: "map", label: "Look at the map" },
      { act: "pace", label: "Change pace" },
      { act: "rations", label: "Change rations" },
      { act: "rest", label: "Stop to rest" },
      { act: "hunt", label: g.bullets > 0 ? "Hunt" : "Hunt (no ammunition)", disabled: g.bullets < 1 }
    ];
    const access = TT.waterAccess(g);
    if (access === "bad") items.push({ act: "fill", label: "Fill from the Pecos anyway" });
    else if (access === "silty") items.push({ act: "fill", label: "Fill from the Rio Grande" });
    else if (access === "limited") items.push({ act: "fill", label: "Take what the spring allows" });
    else if (access) items.push({ act: "fill", label: "Fill the barrels" });
    const here = TT.landmarkHere(g);
    if (here && here.store) items.push({ act: "fort", label: "Trade at " + here.name });
    if (items.length < 9) items.push({ act: "advice", label: "Ask the country" });
    return items;
  }

  function renderTrail() {
    setScreen("trail");
    paint = "travel";
    stage.innerHTML = UI.trail();
    updateTrail();
  }

  function updateTrail() {
    const stats = document.getElementById("stats");
    if (!stats || !g) return;
    stats.innerHTML = UI.stats(g);
    document.getElementById("party").innerHTML = UI.party(g);
    document.getElementById("chips").textContent = TT.PACES[g.pace].label + " pace · " + TT.RATIONS[g.rations].label + " rations";
    document.getElementById("banner").textContent = g.banner || "";
    document.getElementById("menu-slot").innerHTML = UI.menu(trailItems());
    document.getElementById("menu").hidden = rolling;
    document.getElementById("rolling-bar").hidden = !rolling;
    if (g.banner) say(g.banner);
  }

  function ensureTrail() {
    if (screen !== "trail" || !document.getElementById("stats")) renderTrail();
    else {
      closeModal();
      paint = "travel";
      updateTrail();
    }
  }

  function renderMap() {
    setScreen("map");
    paint = "map";
    rolling = false;
    stage.innerHTML = `<div class="ledger"><canvas class="view" id="view" width="320" height="180"></canvas><div class="sheet"><p class="kicker">Jefferson to El Paso</p><h2>The road</h2>${UI.mapList(g)}<p><button type="button" data-act="back-trail" data-primary>Back to the wagon</button></p></div></div>`;
  }

  function renderBook() {
    setScreen("book");
    paint = "none";
    rolling = false;
    stage.innerHTML = UI.book(loadGraves());
  }

  function renderGrave(step) {
    setScreen("grave");
    paint = "none";
    rolling = false;
    stage.innerHTML = UI.grave(step);
    say((step.own ? "You have died of " : "A grave. ") + (step.grave.shout || ""));
    if (step.own) window.TrailAudio.death();
  }

  function renderWipe() {
    setScreen("wipe");
    paint = "none";
    rolling = false;
    g.lost = true;
    save();
    stage.innerHTML = UI.wipe(g);
    say("Texas keeps the rest.");
  }

  function renderWin() {
    setScreen("win");
    paint = "none";
    rolling = false;
    save();
    stage.innerHTML = UI.win(g);
    say(TT.rankFor(TT.scoreBreakdown(g).total));
    window.TrailAudio.win();
  }

  function renderRiver() {
    const view = TT.riverView(g);
    if (!view) { ensureTrail(); return; }
    setScreen("river");
    paint = "none";
    rolling = false;
    stage.innerHTML = UI.river(view, g.money, g.herd | 0);
  }

  function nextStep() {
    save();
    if (!steps.length) {
      if (g && g.won) { renderWin(); return; }
      if (g && (g.lost || TT.allDead(g))) { renderWipe(); return; }
      ensureTrail();
      if (resume) startRolling();
      return;
    }
    const step = steps.shift();
    if (step.type === "grave") renderGrave(step);
    else if (step.type === "event") { ensureTrail(); openModal(UI.eventBlock(step.result, false)); }
    else if (step.type === "choices") {
      pendingChoices = step.result.choices || [];
      ensureTrail();
      openModal(UI.eventBlock(step.result, true));
    } else if (step.type === "landmark") {
      vignetteLm = step.result.landmark || TT.landmarkHere(g);
      ensureTrail();
      openModal(UI.landmark(vignetteLm, false));
      paint = "vignette";
    } else if (step.type === "river") renderRiver();
    else if (step.type === "wipe") renderWipe();
    else if (step.type === "win") renderWin();
  }

  function absorb(result) {
    if (!result) return;
    const r = result;
    if (!r.deaths) r.deaths = r.grave ? [r.grave] : [];
    if (!r.reason) {
      if (g && TT.allDead(g)) r.reason = "wipe";
      else if (r.grave || r.deaths.length) r.reason = "death";
      else if (r.halt && r.text) r.reason = "event";
    }
    r.deaths.forEach(rememberGrave);
    steps = [];
    resume = r.halt === false;
    const landmarkish = r.reason === "landmark" || r.reason === "river" || r.reason === "end";
    const showText = r.text && !landmarkish && !r.choices && (r.halt || r.reason === "event" || r.reason === "death" || r.ok === true);
    if (r.choices) steps.push({ type: "choices", result: r });
    else if (showText) steps.push({ type: "event", result: r });
    const wiped = r.reason === "wipe" || (g && TT.allDead(g));
    if (!(wiped && r.deaths.length > 2)) {
      r.deaths.forEach((grave) => steps.push({ type: "grave", grave: grave, own: true }));
    }
    (r.passed || []).forEach((grave) => steps.push({ type: "grave", grave: grave, own: false }));
    if (wiped) steps.push({ type: "wipe" });
    else if (r.reason === "end" || (g && g.won)) steps.push({ type: "win" });
    else if (r.reason === "river") steps.push({ type: "river" });
    else if (r.reason === "landmark") steps.push({ type: "landmark", result: r });
    if (g && g.weather && g.weather !== lastWeather) {
      lastWeather = g.weather;
      window.TrailAudio.weather(g.weather);
    }
    nextStep();
  }

  function afterSim(result) {
    if (!result) return;
    if (result.ok === false && !result.grave && !result.pushedBack && !result.reason && !result.deaths) {
      const note = document.getElementById("note");
      if (note) note.textContent = result.text || "";
      say(result.text || "");
      return;
    }
    absorb(result);
  }

  function startRolling() {
    if (!g || g.won || g.lost || TT.allDead(g)) return;
    resume = false;
    rolling = true;
    dayAcc = 0;
    if (!document.getElementById("view")) renderTrail();
    else updateTrail();
    paint = "travel";
    window.TrailAudio.ensure();
  }

  function buyAndGo() {
    const prof = TT.PROFESSIONS[draft.profession];
    g = TT.newGame({
      profession: draft.profession,
      names: filledNames(),
      month: draft.month,
      extraGraves: loadGraves(),
      seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0
    });
    const fitted = TT.applyOutfit(g, draft.cart);
    if (!fitted.ok) return fitted;
    lastWeather = g.weather;
    save();
    renderTrail();
    const lm = TT.landmarkHere(g);
    openModal(UI.landmark(lm, true));
    paint = "vignette";
    vignetteLm = lm;
    return fitted;
  }

  function changeCart(id, dir) {
    const item = TT.GOODS.find((good) => good.id === id);
    if (!item) return;
    const prof = TT.PROFESSIONS[draft.profession];
    const before = TT.cartCost(draft.cart, 1);
    const next = Math.max(0, Math.min(item.max, (draft.cart[id] || 0) + dir * item.step));
    draft.cart[id] = next;
    let note = "";
    if (TT.cartCost(draft.cart, 1) > prof.money + 0.01) {
      draft.cart[id] = next - dir * item.step;
      note = "That costs more than you are holding. Mrs. Pell does not run a tab.";
    } else if (Math.abs(TT.cartCost(draft.cart, 1) - before) < 0.001 && dir > 0) {
      note = "The wagon will not carry any more of those.";
    }
    renderOutfit();
    const el = document.getElementById("note");
    if (el && note) el.textContent = note;
  }

  function doTrade(id, dir) {
    const result = TT.applyTrade(g, id, Number(dir));
    save();
    renderFort();
    const note = document.getElementById("note");
    if (note) note.textContent = result.ok ? "" : result.text;
  }

  function startHunt(force) {
    if (g.bullets < 1) return;
    if (TT.biome(g) === "desert" && !force) {
      ensureTrail();
      openModal(`<div class="sheet"><h2>Hunt out here?</h2><p>A hunt spends a day of water, and the desert is not a pantry. The animals know this. The barrels will too.</p><div class="stack"><button type="button" data-act="hunt-go" data-primary>Hunt anyway</button><button type="button" data-act="close">Keep the water</button></div></div>`);
      return;
    }
    rolling = false;
    play = { kind: "hunt", t: 0, limit: reduced ? 48 : 82, animals: [], meat: 0, shots: 0, acc: 0, first: (g.hunts || 0) === 0 };
    paint = "hunt";
    setScreen("hunt");
    stage.innerHTML = UI.playShell("hunt");
  }

  function spawnAnimal(forceRabbit) {
    const canvas = document.getElementById("play");
    const w = (canvas && canvas.clientWidth) || 800;
    const h = (canvas && canvas.clientHeight) || 320;
    const biome = TT.biome(g);
    let spec = TT.ANIMALS.find((animal) => animal.id === "rabbit");
    if (!forceRabbit) {
      const pool = TT.ANIMALS.filter((animal) => animal.biomes.indexOf(biome) !== -1);
      const total = pool.reduce((sum, animal) => sum + animal.weight, 0);
      let ticket = Math.random() * total;
      spec = pool[0] || spec;
      for (let i = 0; i < pool.length; i++) {
        ticket -= pool[i].weight;
        if (ticket <= 0) { spec = pool[i]; break; }
      }
    }
    const fromLeft = forceRabbit ? true : Math.random() < 0.5;
    const slow = forceRabbit ? 0.45 : 1;
    const x = forceRabbit ? w * 0.28 : (fromLeft ? -30 : w + 30);
    play.animals.push({
      kind: spec.id,
      meat: spec.meat,
      x: x,
      y: h * (0.80 + Math.random() * 0.03),
      s: spec.id === "bison" ? 1.05 : spec.id === "rabbit" ? 1.35 : 1,
      vx: (fromLeft ? 1 : -1) * (spec.speed / 80) * slow,
      w: spec.w,
      h: spec.h,
      dead: false
    });
  }

  function shootAt(x, y) {
    if (!play || play.kind !== "hunt") return;
    if (g.bullets - play.shots <= 0) { window.TrailAudio.click(); return; }
    play.shots += 1;
    window.TrailAudio.shot();
    for (let i = 0; i < play.animals.length; i++) {
      const animal = play.animals[i];
      if (animal.dead) continue;
      const cx = animal.x;
      const cy = animal.y - animal.h * animal.s * 0.35;
      if (Math.abs(x - cx) < animal.w * animal.s * 0.62 && Math.abs(y - cy) < animal.h * animal.s * 0.62) {
        animal.dead = true;
        animal.vx *= 0.2;
        play.meat += animal.meat;
        window.TrailAudio.hit();
        break;
      }
    }
  }

  function endHunt() {
    if (!play || play.kind !== "hunt") return;
    const meat = play.meat;
    const shots = play.shots;
    play = null;
    paint = "none";
    afterSim(TT.huntResult(g, meat, shots));
  }

  function startFord(mode) {
    const view = TT.riverView(g);
    if (!view) return;
    play = { kind: "river", mode: mode, t: 0, limit: reduced ? 7 : 9, x: 0.5, hits: 0, cool: 0, hazards: [], acc: 0, view: view };
    paint = "river";
    setScreen("ford");
    stage.innerHTML = UI.playShell("river");
  }

  function riverInterval() {
    const depth = play.view.depth;
    const nasty = play.view.name === "The Pecos" ? 1.35 : 1;
    if (play.mode === "ford") return (0.55 + (1 - depth) * 0.75) / nasty;
    return (0.42 + depth * 0.95) / nasty;
  }

  function finishFord() {
    if (!play || play.kind !== "river") return;
    const mode = play.mode;
    const hits = play.hits;
    play = null;
    paint = "none";
    afterSim(TT.resolveCrossing(g, { mode: mode, hits: hits }));
  }

  function pointerPos(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointer(event) {
    if (!play) return;
    const point = pointerPos(event);
    if (play.kind === "hunt" && event.type === "pointerdown") shootAt(point.x, point.y);
    if (play.kind === "river") {
      const canvas = event.currentTarget;
      play.x = Math.max(0.12, Math.min(0.88, point.x / (canvas.clientWidth || 1)));
    }
  }

  function drawFrame(dt) {
    if (paint === "travel" || paint === "map") {
      const canvas = document.getElementById("view");
      if (!canvas || !g) return;
      const fit = window.TrailDraw.fit(canvas);
      const view = Object.assign({}, g, { banner: "" });
      if (paint === "map") window.TrailDraw.map(fit.ctx, fit.w, fit.h, g);
      else window.TrailDraw.travel(fit.ctx, fit.w, fit.h, view, scroll, clock, rolling);
    }
    if (paint === "vignette") {
      const canvas = document.getElementById("vignette");
      if (canvas && vignetteLm) {
        const fit = window.TrailDraw.fit(canvas);
        window.TrailDraw.vignette(fit.ctx, fit.w, fit.h, vignetteLm);
      }
    }
    if (paint === "hunt" && play) drawHunt(dt);
    if (paint === "river" && play) drawRiver(dt);
  }

  function drawHunt(dt) {
    const canvas = document.getElementById("play");
    if (!canvas) return;
    const fit = window.TrailDraw.fit(canvas);
    const view = Object.assign({}, g, { banner: "" });
    window.TrailDraw.travel(fit.ctx, fit.w, fit.h, view, scroll, clock, false);
    play.t += dt;
    play.acc += dt;
    if (!play.animals.length) spawnAnimal(!!play.first);
    if (play.acc > 1.15) { play.acc = 0; spawnAnimal(false); }
    play.animals.forEach((animal) => {
      animal.x += animal.vx * dt * 60;
      window.TrailDraw.animal(fit.ctx, animal.kind, animal.x, animal.y, animal.s, clock * 6, animal.dead);
    });
    play.animals = play.animals.filter((animal) => animal.x > -160 && animal.x < fit.w + 160);
    const hud = document.getElementById("hud");
    if (hud) {
      const left = Math.max(0, play.limit - play.t);
      hud.textContent = Math.ceil(left) + "s · " + play.meat + " lb shot · hauling " + Math.min(100, play.meat) + " · rounds " + Math.max(0, g.bullets - play.shots);
    }
    if (play.t >= play.limit) endHunt();
  }

  function drawRiver(dt) {
    const canvas = document.getElementById("play");
    if (!canvas) return;
    const fit = window.TrailDraw.fit(canvas);
    const ctx = fit.ctx;
    const w = fit.w;
    const h = fit.h;
    play.t += dt;
    play.cool = Math.max(0, play.cool - dt);
    if (keys.left) play.x -= dt * 0.55;
    if (keys.right) play.x += dt * 0.55;
    play.x = Math.max(0.12, Math.min(0.88, play.x));
    play.acc += dt;
    const interval = riverInterval();
    if (play.acc >= interval) {
      play.acc = 0;
      play.hazards.push({ x: 0.16 + Math.random() * 0.68, y: -0.08, spent: false });
    }
    const speed = 0.18 + play.view.depth * 0.16;
    play.hazards.forEach((hazard) => { hazard.y += speed * dt; });
    play.hazards = play.hazards.filter((hazard) => hazard.y < 1.15);
    play.hazards.forEach((hazard) => {
      if (hazard.spent || play.cool > 0) return;
      if (hazard.y > 0.74 && hazard.y < 0.9 && Math.abs(hazard.x - play.x) < 0.055) {
        hazard.spent = true;
        play.hits += 1;
        play.cool = 0.75;
        window.TrailAudio.splash();
      }
    });
    const nasty = play.view.name === "The Pecos";
    ctx.fillStyle = nasty ? "#c9b07a" : "#d7c4a0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = nasty ? "#7f8a58" : "#7ea0a8";
    ctx.fillRect(0, h * 0.28, w, h * 0.62);
    ctx.fillStyle = "#6d5a3a";
    ctx.fillRect(0, h * 0.22, w, h * 0.08);
    ctx.fillRect(0, h * 0.88, w, h * 0.12);
    play.hazards.forEach((hazard) => {
      ctx.fillStyle = hazard.spent ? "rgba(80,60,40,.35)" : "#4a3424";
      ctx.beginPath();
      ctx.ellipse(hazard.x * w, hazard.y * h, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    const wx = play.x * w;
    const wy = h * 0.8;
    ctx.fillStyle = play.cool > 0 ? "#a33b34" : "#f4efe4";
    ctx.fillRect(wx - 26, wy - 18, 52, 22);
    ctx.fillStyle = "#8c6239";
    ctx.beginPath();
    ctx.arc(wx - 16, wy + 8, 6, 0, Math.PI * 2);
    ctx.arc(wx + 16, wy + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    const hud = document.getElementById("hud");
    if (hud) hud.textContent = (play.mode === "ford" ? "Fording" : "Floating") + " · knocks " + play.hits + " · " + Math.ceil(Math.max(0, play.limit - play.t)) + "s";
    if (play.t >= play.limit) finishFord();
  }

  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;
    if (rolling && paint === "travel" && !modalOpen() && g) {
      dayAcc += dt * 1000;
      if (!reduced) scroll += dt * 26;
      if (Math.floor(clock * 1.6) !== hoofTick) {
        hoofTick = Math.floor(clock * 1.6);
        window.TrailAudio.hoof();
      }
      if (dayAcc >= (reduced ? 420 : 900)) {
        dayAcc = 0;
        rolling = false;
        afterSim(TT.tickDay(g));
      }
    }
    const canvas = document.getElementById("play");
    if (canvas && !canvas.dataset.bound) {
      canvas.dataset.bound = "1";
      canvas.addEventListener("pointerdown", onPointer);
      canvas.addEventListener("pointermove", onPointer);
    }
    try { drawFrame(dt); } catch (err) { report(String(err && err.stack || err)); }
    requestAnimationFrame(frame);
  }

  function doAct(act, button) {
    window.TrailAudio.click();
    const arg = button.dataset.arg;
    if (act === "title") { renderTitle(); return; }
    if (act === "jobs") { renderJobs(); return; }
    if (act === "names") { renderNames(); return; }
    if (act === "months") { renderMonths(); return; }
    if (act === "book") { renderBook(); return; }
    if (act === "job") { draft.profession = arg; draft.cart = null; renderNames(); return; }
    if (act === "names-done") {
      draft.names = Array.from(document.querySelectorAll("[data-name]")).map((input) => input.value);
      renderMonths();
      return;
    }
    if (act === "month") { draft.month = Number(arg); draft.cart = starterCart(); renderOutfit(); return; }
    if (act === "cart") { changeCart(button.dataset.id, Number(button.dataset.dir)); return; }
    if (act === "sensible") { draft.cart = sensibleCart(TT.PROFESSIONS[draft.profession].money, draft.profession); renderOutfit(); return; }
    if (act === "buy-outfit") { buyAndGo(); return; }
    if (act === "continue") {
      g = savedGame();
      if (!g) { renderTitle(); return; }
      g.extraGraves = loadGraves().concat(g.extraGraves || []);
      lastWeather = g.weather;
      if (g.won) renderWin();
      else if (g.lost || TT.allDead(g)) renderWipe();
      else {
        renderTrail();
        const here = TT.landmarkHere(g);
        if (here && here.kind === "end") renderWin();
        else if (here && here.river && !g.crossed[here.id]) renderRiver();
        else if (here) { openModal(UI.landmark(here, false)); paint = "vignette"; vignetteLm = here; }
      }
      return;
    }
    if (act === "roll") {
      closeModal();
      const departed = TT.depart(g);
      if (!departed.ok) { if (departed.reason === "river") renderRiver(); return; }
      save();
      startRolling();
      return;
    }
    if (act === "stop") { rolling = false; updateTrail(); return; }
    if (act === "close") {
      if (!document.getElementById("modal")) { ensureTrail(); return; }
      closeModal();
      if (document.getElementById("stats")) updateTrail();
      else ensureTrail();
      return;
    }
    if (act === "next") { nextStep(); return; }
    if (act === "choice") {
      const choice = pendingChoices && pendingChoices[Number(arg)];
      if (!choice || choice.enabled === false) return;
      pendingChoices = null;
      afterSim(TT.choose(g, choice));
      return;
    }
    if (act === "supplies") { ensureTrail(); openModal(UI.supplies(g)); return; }
    if (act === "map") { renderMap(); return; }
    if (act === "back-trail") { ensureTrail(); return; }
    if (act === "pace") {
      ensureTrail();
      openModal(UI.picker("Pace", Object.keys(TT.PACES).map((id) => ({ id: id, label: TT.PACES[id].label, blurb: TT.PACES[id].blurb, on: g.pace === id })), "set-pace"));
      return;
    }
    if (act === "rations") {
      ensureTrail();
      openModal(UI.picker("Rations", Object.keys(TT.RATIONS).map((id) => ({ id: id, label: TT.RATIONS[id].label, blurb: TT.RATIONS[id].blurb, on: g.rations === id })), "set-rations"));
      return;
    }
    if (act === "set-pace") { g.pace = arg; save(); closeModal(); updateTrail(); return; }
    if (act === "set-rations") { g.rations = arg; save(); closeModal(); updateTrail(); return; }
    if (act === "rest") { ensureTrail(); openModal(UI.restPicker()); return; }
    if (act === "restdays") { afterSim(TT.rest(g, Number(arg))); return; }
    if (act === "hunt") { startHunt(false); return; }
    if (act === "hunt-go") { startHunt(true); return; }
    if (act === "end-hunt") { endHunt(); return; }
    if (act === "fill") { afterSim(TT.fillFromHere(g)); return; }
    if (act === "fort") { renderFort(); return; }
    if (act === "trade") { doTrade(button.dataset.id, button.dataset.dir); return; }
    if (act === "advice") {
      ensureTrail();
      openModal(`<div class="sheet"><h2>The country</h2><p>${UI.esc(TT.advice(g))}</p><button type="button" data-act="close" data-primary>All right</button></div>`);
      return;
    }
    if (act === "medicine") { afterSim(TT.useMedicine(g)); return; }
    if (act === "butcher") { afterSim(TT.butcher(g)); return; }
    if (act === "ford" || act === "float") { startFord(act === "ford" ? "ford" : "float"); return; }
    if (act === "ferry") { afterSim(TT.resolveCrossing(g, { mode: "ferry", hits: 0 })); return; }
    if (act === "bridge") { afterSim(TT.resolveCrossing(g, { mode: "bridge", hits: 0 })); return; }
    if (act === "wait-river") { afterSim(TT.waitRiver(g)); return; }
  }

  function onKey(event) {
    if (event.target && event.target.matches && event.target.matches("input, textarea")) return;
    if (event.key === "ArrowLeft") keys.left = event.type === "keydown";
    if (event.key === "ArrowRight") keys.right = event.type === "keydown";
    if (paint === "hunt" || paint === "river") {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") event.preventDefault();
      return;
    }
    if (event.type !== "keydown") return;
    const modal = document.getElementById("modal");
    const roll = document.getElementById("rolling-bar");
    const menu = document.getElementById("menu");
    const scope = modal && !modal.hidden ? modal : roll && !roll.hidden ? roll : menu && !menu.hidden ? menu : stage;
    if (event.key === " " || event.key === "Enter") {
      const button = scope && scope.querySelector("[data-primary]:not(:disabled)");
      if (button) { event.preventDefault(); button.click(); }
      return;
    }
    if (/^[1-9]$/.test(event.key)) {
      const buttons = scope ? Array.from(scope.querySelectorAll("button")) : [];
      const button = buttons[Number(event.key) - 1];
      if (button && !button.disabled) { event.preventDefault(); button.click(); }
    }
  }

  function report(line) {
    const box = document.getElementById("verify");
    box.hidden = false;
    box.textContent += line + "\n";
  }

  function setupDemo() {
    g = TT.newGame({ profession: "wright", month: 4, names: DEFAULTS.slice(), seed: 3, extraGraves: [] });
    g.oxen = 4;
    g.food = 800;
    g.barrels = 4;
    g.water = 120;
    g.bullets = 80;
    g.clothing = 3;
    g.wheels = 1;
    g.axles = 1;
    g.tongues = 1;
    g.medicine = 2;
    g.money = 220;
    g.herd = 2;
    g.miles = 500;
    g.atLandmark = false;
    g.hereIndex = -1;
    g.nextIndex = TT.LANDMARKS.findIndex((lm) => lm.mile > 500);
    g.weather = "fair";
    g.banner = "West of Comanche, the grass is considering its options.";
  }

  function setupAt(id) {
    setupDemo();
    const index = TT.LANDMARKS.findIndex((lm) => lm.id === id);
    g.miles = TT.LANDMARKS[index].mile;
    g.atLandmark = true;
    g.hereIndex = index;
    g.nextIndex = index + 1;
    g.crossed = {};
    g.money = 40;
  }

  function bootScene(scene) {
    if (scene === "grave") {
      const death = TT.DEATHS.brisket;
      renderGrave({ own: true, grave: { name: "Booker Lane", shout: death.shout, line: death.line, mile: 610, date: "April 19, 1870", deathId: "brisket" } });
      return;
    }
    if (scene === "graves") { renderBook(); return; }
    if (scene === "store") { draft.profession = "homesteader"; draft.month = 4; draft.cart = sensibleCart(400, "homesteader"); renderOutfit(); return; }
    if (scene === "win") { setupDemo(); g.won = true; g.miles = 1160; g.hereIndex = TT.LANDMARKS.length - 1; g.atLandmark = true; renderWin(); return; }
    if (scene === "wipe") {
      setupDemo();
      g.lost = true;
      g.party.forEach((p) => { p.alive = false; });
      g.deaths = ["thirst", "brisket", "armadillo"].map((id, i) => ({ name: DEFAULTS[i], shout: TT.DEATHS[id].shout, line: TT.DEATHS[id].line, mile: 400 + i, date: "June 2, 1871" }));
      renderWipe();
      return;
    }
    if (scene === "trail") { setupDemo(); renderTrail(); return; }
    if (scene === "map") { setupDemo(); renderMap(); return; }
    if (scene === "hunt") { setupDemo(); startHunt(true); return; }
    if (scene === "river") { setupAt("trinity"); renderRiver(); return; }
    if (scene === "ford") { setupAt("horsehead"); startFord("ford"); return; }
    if (scene === "landmark") { setupAt("buffalogap"); renderTrail(); openModal(UI.landmark(TT.landmarkHere(g), false)); paint = "vignette"; vignetteLm = TT.landmarkHere(g); return; }
    renderTitle();
  }

  function runVerify() {
    const lines = [];
    try {
      const weak = [];
      Object.keys(TT.DEATHS).forEach((id) => {
        const death = TT.DEATHS[id];
        if (!death.shout || death.shout.length < 12) weak.push(id);
        if (!/died /.test(death.line)) weak.push(id + ":line");
      });
      lines.push("deaths " + Object.keys(TT.DEATHS).length + " weak " + (weak.join(",") || "none"));
      draft.profession = "homesteader";
      draft.month = 4;
      draft.names = DEFAULTS.slice();
      draft.cart = sensibleCart(400, "homesteader");
      const bought = buyAndGo();
      lines.push("outfit " + (bought && bought.ok) + " oxen " + g.oxen + " food " + g.food + " water " + g.water + " money " + g.money);
      TT.depart(g);
      let halted = null;
      for (let i = 0; i < 8 && !g.atLandmark; i++) {
        halted = TT.tickDay(g);
        if (halted.halt) break;
      }
      lines.push("after travel miles " + Math.round(g.miles) + " halt " + (halted && halted.reason));
      renderTrail();
      lines.push("canvas " + !!document.getElementById("view"));
      lines.push("menu " + document.querySelectorAll("#menu button").length);
      g.atLandmark = false;
      g.hereIndex = -1;
      g.food = 800;
      g.water = 120;
      g.rations = "bare";
      g.pace = "steady";
      g.party.forEach((p, i) => {
        p.alive = true;
        p.health = i === 0 ? 1 : 92;
        p.pendingDeath = i === 0 ? "javelina" : null;
        p.ailment = null;
      });
      const died = TT.tickDay(g);
      absorb(died);
      const shout = document.querySelector(".shout");
      const stone = document.querySelector(".stone-line");
      lines.push("shout " + (shout ? shout.textContent : "MISSING"));
      lines.push("stone " + (stone ? stone.textContent : "MISSING"));
      lines.push(shout && /javelina/i.test(shout.textContent) ? "DEATH SCREEN OK" : "DEATH SCREEN FAIL");
      const ride = document.querySelector("[data-act=next]");
      if (ride) ride.click();
      lines.push("after grave " + screen + " menu " + document.querySelectorAll("#menu button").length);
      setupAt("waco");
      renderRiver();
      lines.push("brazos " + /Brazos/.test(document.body.innerText) + " bridge " + !!document.querySelector("[data-act=bridge]"));
      setupAt("horsehead");
      renderRiver();
      lines.push("pecos " + /no ferry/i.test(document.body.innerText) + " ferrybtn " + !!document.querySelector("[data-act=ferry]"));
      renderBook();
      const book = document.body.innerText;
      ["Brisket", "javelina", "armadillo", "Pecos", "harvester", "Dust"].forEach((word) => {
        lines.push("book " + word + " " + book.toLowerCase().includes(word.toLowerCase()));
      });
    } catch (err) {
      lines.push("ERR " + (err && err.stack || err));
    }
    const box = document.getElementById("verify");
    box.hidden = false;
    box.textContent = lines.join("\n");
  }

  window.addEventListener("error", (event) => report(String(event.message)));
  stage.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled || !stage.contains(button)) return;
    if (!button.dataset.act) return;
    doAct(button.dataset.act, button);
  });
  document.getElementById("mute").addEventListener("click", () => {
    const on = !window.TrailAudio.muted;
    window.TrailAudio.mute(on);
    try { localStorage.setItem(MUTE, on ? "1" : "0"); } catch (err) { /* ignore */ }
    const button = document.getElementById("mute");
    button.textContent = on ? "Sound off" : "Sound on";
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);

  if (localStorage.getItem(MUTE) === "1") {
    window.TrailAudio.mute(true);
    document.getElementById("mute").textContent = "Sound off";
    document.getElementById("mute").setAttribute("aria-pressed", "true");
  }

  if (params.get("verify") === "1") runVerify();
  else if (params.get("scene")) bootScene(params.get("scene"));
  else if (params.get("autodrive") === "1") {
    draft.profession = "homesteader";
    draft.month = 4;
    draft.names = DEFAULTS.slice();
    draft.cart = sensibleCart(400, "homesteader");
    buyAndGo();
    TT.depart(g);
    closeModal();
    startRolling();
  } else renderTitle();

  requestAnimationFrame(frame);
  window.TX = { get g() { return g; }, get screen() { return screen; } };
})();
