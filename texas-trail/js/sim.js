(function () {
  const D = (typeof window !== "undefined") ? window.TT : require("./data.js");
  const {
    MONTH_NAMES, MONTH_DAYS, PROFESSIONS, MONTHS, GOODS, PACES, RATIONS,
    DEATHS, AILMENTS, LANDMARKS, SEED_GRAVES, EVENTS, cartCost
  } = D;

  function mulberry32(seed) {
    let a = seed >>> 0;
    const rng = function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.state = function () { return a >>> 0; };
    return rng;
  }

  function ensureRng(g) {
    if (!g._rng) g._rng = mulberry32(g.rngState || 1);
    return g._rng;
  }

  function persistRng(g) {
    if (g._rng) g.rngState = g._rng.state();
  }

  function living(g) {
    return g.party.filter((p) => p.alive);
  }

  function allDead(g) {
    return living(g).length === 0;
  }

  function formatDate(g) {
    return MONTH_NAMES[g.month] + " " + g.day + ", " + g.year;
  }

  function advanceDate(g) {
    const dim = MONTH_DAYS[g.month] || 30;
    g.day += 1;
    if (g.day > dim) {
      g.day = 1;
      g.month += 1;
      if (g.month > 12) {
        g.month = 1;
        g.year += 1;
      }
    }
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function roundMoney(n) {
    return Math.round(n * 100) / 100;
  }

  function healthWord(n) {
    if (n >= 80) return "good";
    if (n >= 55) return "fair";
    if (n >= 30) return "poor";
    return "very poor";
  }

  function partyCondition(g) {
    const folks = living(g);
    if (!folks.length) return "beyond help";
    const avg = folks.reduce((s, p) => s + p.health, 0) / folks.length;
    return healthWord(avg);
  }

  function landmarkHere(g) {
    if (!g.atLandmark || g.hereIndex < 0) return null;
    return LANDMARKS[g.hereIndex] || null;
  }

  function biome(g) {
    if (g.atLandmark && g.hereIndex >= 0) return LANDMARKS[g.hereIndex].place;
    const prev = LANDMARKS[Math.max(0, g.nextIndex - 1)];
    return prev ? prev.road : "prairie";
  }

  function log(g, text) {
    if (!text) return;
    g.journal.unshift({ date: formatDate(g), text: text });
    if (g.journal.length > 90) g.journal.pop();
    g.banner = text;
  }

  function damage(person, amount, cause) {
    if (!person || !person.alive) return;
    person.health -= amount;
    if (person.health <= 0) {
      person.health = 0;
      if (!person.pendingDeath && cause) person.pendingDeath = cause;
    }
  }

  function heal(person, amount) {
    if (!person || !person.alive) return;
    person.health = clamp(person.health + amount, 0, 100);
  }

  function killPerson(g, person, deathId) {
    if (!person || !person.alive) return null;
    const death = DEATHS[deathId] || DEATHS.sun;
    person.alive = false;
    person.health = 0;
    person.ailment = null;
    person.pendingDeath = null;
    const grave = {
      name: person.name,
      deathId: death.id ? deathId : deathId,
      title: death.title,
      shout: death.shout,
      line: death.line,
      mile: Math.round(g.miles),
      date: formatDate(g),
      epitaph: ""
    };
    grave.deathId = deathId;
    g.deaths.push(grave);
    log(g, person.name + " " + death.line);
    return grave;
  }

  function finalizeDeaths(g) {
    const graves = [];
    g.party.forEach((p) => {
      if (!p.alive || p.health > 0) return;
      let cause = p.pendingDeath;
      if (!cause) {
        if (g.month <= 2 || g.month >= 11) cause = "winter";
        else if (g.weather === "scorching" || g.weather === "hot") cause = "heatstroke";
        else if (g.pace === "grueling") cause = "exhaustion";
        else cause = "sun";
      }
      const grave = killPerson(g, p, cause);
      if (grave) graves.push(grave);
    });
    return graves;
  }

  function waterCapacity(g) {
    return (g.barrels | 0) * 30;
  }

  function dailyNeeds(g) {
    const pace = PACES[g.pace] || PACES.steady;
    const rat = RATIONS[g.rations] || RATIONS.meager;
    const n = living(g).length;
    const month = MONTHS[g.month] || { heat: 0.7, cold: 0.05 };
    const b = biome(g);
    const hot = g.weather === "hot" || g.weather === "scorching" ? 1 : 0;
    const scorch = g.weather === "scorching" ? 1 : 0;
    const desert = b === "desert" ? 1 : 0;
    const dusty = g.weather === "dusty" ? 1 : 0;
    const waterEach = 0.65 + month.heat * 0.45 + hot * 0.25 + scorch * 0.35 + desert * 0.2 + dusty * 0.15 + (pace.water || 0);
    const oxEach = 0.75 + month.heat * 0.35 + hot * 0.2 + scorch * 0.3 + desert * 0.25 + (pace.water || 0) * 0.8;
    const herdEach = 0.45 + desert * 0.2 + scorch * 0.15;
    return {
      food: n * (rat.pounds + (pace.food || 0)),
      water: n * waterEach + g.oxen * oxEach + g.herd * herdEach
    };
  }

  function rollWeather(g, rng) {
    const m = MONTHS[g.month] || { heat: 0.6, cold: 0.15 };
    const b = biome(g);
    const roll = rng();
    if (g.month <= 2 || g.month >= 11) {
      if (roll < 0.5) return "freezing";
      if (roll < 0.8) return "a blue norther";
      return "cold";
    }
    if (roll < m.cold * 0.42) return "a blue norther";
    if (roll < m.cold * 0.7) return "cool";
    const heatRoll = rng();
    if ((b === "piney" || b === "prairie") && heatRoll > 0.82) {
      return heatRoll > 0.92 ? "stormy" : "a gullywasher";
    }
    if ((b === "desert" || b === "plains" || b === "rio") && heatRoll > 0.9) return "dusty";
    if (heatRoll > 0.95) return "stormy";
    if (b === "desert" && m.heat >= 0.75) return heatRoll > 0.45 ? "scorching" : "hot";
    if (b === "desert" && m.heat >= 0.4) return heatRoll > 0.55 ? "hot" : "warm";
    if (m.heat >= 0.7) return heatRoll > 0.5 ? "hot" : "warm";
    if (m.heat >= 0.4) return heatRoll > 0.6 ? "warm" : "fair";
    return heatRoll > 0.72 ? "warm" : "fair";
  }

  function weatherMiles(g) {
    if (g.weather === "a gullywasher" || g.weather === "stormy" || g.weather === "a blue norther" || g.weather === "freezing" || g.weather === "dusty") return 0.55;
    if (g.weather === "scorching") return 0.9;
    if (g.weather === "hot") return biome(g) === "desert" ? 0.94 : 0.96;
    return 1;
  }

  function fillStored(g, mode) {
    const cap = waterCapacity(g);
    if (!cap) return 0;
    if (mode === "limited") {
      const before = g.water;
      g.water = Math.min(cap, g.water + 40);
      return g.water - before;
    }
    const before = g.water;
    g.water = cap;
    return g.water - before;
  }

  function waterAccess(g) {
    const here = landmarkHere(g);
    if (here && here.water) return here.water;
    const b = biome(g);
    if (b === "piney" || b === "prairie" || b === "mountains") return "sweet";
    if (b === "plains") return "limited";
    if (b === "rio") return "silty";
    return null;
  }

  function wetAuto(g, rng, resting) {
    const b = biome(g);
    if (g.weather === "a gullywasher") {
      fillStored(g, "sweet");
      return;
    }
    if (b === "piney" && (resting || rng() < 0.78)) fillStored(g, "sweet");
    else if (b === "prairie" && (resting || rng() < 0.58)) fillStored(g, "sweet");
    else if (b === "mountains" && (resting || rng() < 0.5)) fillStored(g, "sweet");
    else if (b === "plains" && (resting ? rng() < 0.7 : rng() < 0.22)) fillStored(g, "limited");
    else if (b === "rio" && (resting || rng() < 0.72)) {
      fillStored(g, "sweet");
      if (rng() < 0.06) {
        const pool = living(g).filter((p) => !p.ailment);
        if (pool.length) {
          const p = pool[Math.floor(rng() * pool.length)];
          p.ailment = "stomach";
          p.ailmentRest = 0;
        }
      }
    }
  }

  function consume(g, needs) {
    const foodNeed = needs.food;
    const waterNeed = needs.water;
    const foodGot = Math.min(g.food, foodNeed);
    const waterGot = Math.min(g.water, waterNeed);
    g.food = Math.max(0, g.food - foodGot);
    g.water = Math.max(0, g.water - waterGot);
    return {
      foodShort: foodNeed > 0 ? 1 - foodGot / foodNeed : 0,
      waterShort: waterNeed > 0 ? 1 - waterGot / waterNeed : 0
    };
  }

  function applyBodies(g, rng, short, resting) {
    const pace = PACES[g.pace] || PACES.steady;
    const rat = RATIONS[g.rations] || RATIONS.meager;
    const b = biome(g);
    living(g).forEach((p) => {
      if (rat.health > 0) heal(p, rat.health);
      else if (rat.health < 0) damage(p, -rat.health, "starvation");
      if (!resting) {
        if (pace.health > 0) heal(p, pace.health);
        else if (pace.health < 0) damage(p, -pace.health, "exhaustion");
      } else if (short.foodShort === 0 && short.waterShort === 0) {
        heal(p, 8);
      }
      if (short.foodShort > 0) damage(p, 4 + 14 * short.foodShort, "starvation");
      if (short.waterShort > 0) damage(p, 6 + 18 * short.waterShort, "thirst");
      if (p.ailment && AILMENTS[p.ailment]) {
        const a = AILMENTS[p.ailment];
        const drain = resting ? a.daily * 0.4 : a.daily;
        damage(p, drain, a.death);
        if (resting && short.foodShort === 0 && short.waterShort < 0.2) {
          p.ailmentRest = (p.ailmentRest || 0) + 1;
          if (p.ailmentRest >= a.restNeed) {
            p.ailment = null;
            p.ailmentRest = 0;
            log(g, p.name + " has made up with their body, for now.");
          }
        }
      }
    });

    if (g.weather === "scorching") {
      living(g).forEach((p) => damage(p, b === "desert" ? 2.4 : 1.8, "heatstroke"));
      if (rng() < (b === "desert" ? 0.05 : 0.03)) infectId(g, rng, "heat");
    } else if (g.weather === "hot" && b === "desert") {
      living(g).forEach((p) => damage(p, 1.1, "heatstroke"));
      if (rng() < 0.03) infectId(g, rng, "heat");
    } else if (g.weather === "dusty") {
      living(g).forEach((p) => damage(p, 1.2, "dust"));
    }

    if (g.weather === "a blue norther" || g.weather === "freezing" || g.weather === "cold") {
      const folks = living(g);
      const unprotected = Math.max(0, folks.length - (g.clothing | 0));
      const hit = g.weather === "freezing" ? 9 : g.weather === "a blue norther" ? 6 : 2;
      const cause = (g.month <= 2 || g.month >= 11) ? "winter" : "norther";
      folks.slice(folks.length - unprotected).forEach((p) => damage(p, hit, cause));
      if ((g.weather === "a blue norther" || g.weather === "freezing") && unprotected > 0 && rng() < 0.35) {
        infectId(g, rng, "chill");
      }
    }

    let oxDelta = resting ? 6 : pace.ox;
    if (b === "desert") oxDelta -= 1.7;
    if (b === "mountains" || b === "piney") oxDelta += 0.8;
    if (g.weather === "scorching") oxDelta -= 3.2;
    else if (g.weather === "hot" && b === "desert") oxDelta -= 1.6;
    if (short.waterShort > 0.4) oxDelta -= 8 * short.waterShort;
    g.oxHealth = clamp((g.oxHealth || 0) + oxDelta, 0, 100);
    if (g.oxen > 0 && g.oxHealth <= 0) {
      g.oxen -= 1;
      g.oxHealth = g.oxen > 0 ? 62 : 0;
      log(g, "An ox lies down and resigns from the profession. The others look at you like this was in the contract.");
    }
  }

  function infectId(g, rng, id) {
    const pool = living(g).filter((p) => !p.ailment);
    if (!pool.length) return null;
    const p = pool[Math.floor(rng() * pool.length)];
    p.ailment = id;
    p.ailmentRest = 0;
    return p;
  }

  function passDay(g, rng, opts) {
    const today = formatDate(g);
    g.weather = rollWeather(g, rng);
    const needs = dailyNeeds(g);
    wetAuto(g, rng, !!opts.rest);
    const short = consume(g, needs);
    applyBodies(g, rng, short, !!opts.rest);
    const deaths = finalizeDeaths(g);
    g.dayCount = (g.dayCount || 0) + 1;
    advanceDate(g);
    return { deaths: deaths, today: today, short: short };
  }

  function makeFx(g, rng) {
    return {
      chance: (p) => rng() < p,
      irange: (a, b) => a + Math.floor(rng() * (b - a + 1)),
      biome: () => biome(g),
      livingCount: () => living(g).length,
      loseFood: (n) => {
        const d = Math.min(g.food, Math.max(0, n));
        g.food -= d;
        return d;
      },
      loseWater: (n) => {
        const d = Math.min(g.water, Math.max(0, n));
        g.water -= d;
        return d;
      },
      gain: (key, n) => {
        g[key] = Math.max(0, (g[key] || 0) + n);
      },
      hurtAll: (n, cause) => living(g).forEach((p) => damage(p, n, cause)),
      hurtOne: (n, cause) => {
        const folks = living(g);
        if (!folks.length) return null;
        const p = folks[Math.floor(rng() * folks.length)];
        damage(p, n, cause);
        return p;
      },
      infect: (id) => infectId(g, rng, id),
      kill: (deathId) => {
        const folks = living(g);
        if (!folks.length) return null;
        const p = folks[Math.floor(rng() * folks.length)];
        return killPerson(g, p, deathId);
      },
      healAll: (n) => living(g).forEach((p) => heal(p, n)),
      hold: (days, text) => {
        g.holdDays = (g.holdDays || 0) + days;
        g.holdText = text || "You lose a day to the work in front of you.";
      },
      fill: (mode) => fillStored(g, mode || "sweet"),
      loseMiles: (n) => {
        const prevIndex = g.atLandmark ? g.hereIndex : Math.max(0, g.nextIndex - 1);
        const floor = LANDMARKS[prevIndex] ? LANDMARKS[prevIndex].mile : 0;
        g.miles = Math.max(floor, g.miles - n);
      },
      breakPart: (field, noun) => {
        if ((g[field] || 0) > 0) {
          g[field] -= 1;
          g.holdDays = (g.holdDays || 0) + 1;
          g.holdText = "Fitting a new " + noun + ".";
          return "The " + noun + " goes. You fit a spare and lose a day.";
        }
        if (g.profession === "wright" && rng() < 0.55) {
          g.holdDays = (g.holdDays || 0) + 1;
          g.holdText = "Coaxing the " + noun + " back into service.";
          return "The " + noun + " goes. You are a wagonwright, so you talk it back into one piece. It will remember.";
        }
        g.holdDays = (g.holdDays || 0) + 3;
        g.holdText = "Lashing the " + noun + " together with rawhide and regret.";
        living(g).forEach((p) => damage(p, 5));
        return "The " + noun + " goes, and you have no spare. Three days of rawhide and language.";
      }
    };
  }

  function maybeEvent(g, rng) {
    if ((g.dayCount || 0) < 2) return null;
    let chance = 0.2;
    if (g.pace === "grueling") chance += 0.07;
    if (g.pace === "easy") chance -= 0.04;
    if (partyCondition(g) === "poor" || partyCondition(g) === "very poor") chance += 0.05;
    if (rng() > chance) return null;
    const b = biome(g);
    const recent = g.lastEvents || [];
    const pool = EVENTS.filter((ev) => {
      if (ev.places && ev.places.indexOf(b) === -1) return false;
      if (ev.when && !ev.when(g)) return false;
      if (recent.indexOf(ev.id) !== -1) return false;
      return true;
    });
    if (!pool.length) return null;
    const total = pool.reduce((s, ev) => s + ev.w, 0);
    let ticket = rng() * total;
    let ev = pool[0];
    for (let i = 0; i < pool.length; i++) {
      ticket -= pool[i].w;
      if (ticket <= 0) { ev = pool[i]; break; }
    }
    g.lastEvents = [ev.id].concat(recent).slice(0, 6);
    const fx = makeFx(g, rng);
    const result = ev.resolve(g, fx) || { halt: false, text: "" };
    result.eventId = ev.id;
    const extra = finalizeDeaths(g);
    if (extra.length && !result.grave) result.grave = extra[extra.length - 1];
    if (result.grave) result.halt = true;
    if (!result.choices && result.text) log(g, result.text);
    return result;
  }

  function graveKey(gr) {
    return gr.name + "|" + gr.mile + "|" + gr.date;
  }

  function gravesBetween(g, a, b) {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const mine = g.extraGraves || [];
    const all = SEED_GRAVES.concat(mine);
    const seen = g.seenGraves || {};
    const found = [];
    all.forEach((gr) => {
      if (gr.mile <= lo || gr.mile > hi) return;
      const key = graveKey(gr);
      if (seen[key]) return;
      seen[key] = true;
      const death = DEATHS[gr.deathId] || DEATHS.sun;
      found.push({
        name: gr.name,
        deathId: gr.deathId,
        mile: gr.mile,
        date: gr.date,
        shout: gr.shout || death.shout,
        line: gr.epitaph || death.line,
        title: death.title
      });
    });
    g.seenGraves = seen;
    return found;
  }

  function newGame(opts) {
    const prof = PROFESSIONS[opts.profession] || PROFESSIONS.homesteader;
    const names = (opts.names && opts.names.length ? opts.names : ["Sam", "Whit", "Calla", "Booker", "Nell"]).slice(0, 5);
    while (names.length < 5) names.push("Traveler");
    const g = {
      v: 1,
      profession: prof.id,
      multiplier: prof.multiplier,
      money: prof.money,
      party: names.map((name) => ({ name: String(name).slice(0, 18), health: 100, alive: true, ailment: null, ailmentRest: 0 })),
      month: opts.month || 4,
      day: 1,
      year: 1871,
      miles: 0,
      nextIndex: 1,
      hereIndex: 0,
      atLandmark: true,
      crossed: {},
      riverWait: {},
      pace: "steady",
      rations: "filling",
      food: 0, water: 0, bullets: 0, clothing: 0,
      wheels: 0, axles: 0, tongues: 0, medicine: 0,
      barrels: 0, oxen: 0, herd: 0, oxHealth: 100,
      weather: "fair",
      journal: [],
      deaths: [],
      seenGraves: {},
      extraGraves: opts.extraGraves || [],
      lastEvents: [],
      holdDays: 0,
      holdText: "",
      banner: "",
      hunts: 0,
      dayCount: 0,
      won: false,
      lost: false,
      rngState: (opts.seed || Math.floor(Math.random() * 1e9)) >>> 0,
      warnedFood: false,
      warnedWater: false
    };
    ensureRng(g);
    persistRng(g);
    return g;
  }

  function applyOutfit(g, cart) {
    const cost = cartCost(cart, 1);
    if (cost > g.money + 0.01) return { ok: false, text: "That outfit costs more than you are holding." };
    if ((cart.oxen | 0) < 2) return { ok: false, text: "The wagon will not discuss leaving with fewer than two oxen." };
    g.money = roundMoney(g.money - cost);
    GOODS.forEach((item) => { g[item.id] = cart[item.id] | 0; });
    g.water = waterCapacity(g);
    g.oxHealth = 100;
    log(g, "Mrs. Pell counts the money twice and wishes you either a dry grave or a full barrel, whichever you can arrange.");
    persistRng(g);
    return { ok: true };
  }

  function canDepart(g) {
    if (g.won || g.lost || allDead(g)) return false;
    if (g.oxen < 1) return false;
    if (!g.atLandmark) return true;
    const lm = LANDMARKS[g.hereIndex];
    if (!lm || lm.kind === "end") return false;
    if (lm.river && !g.crossed[lm.id]) return false;
    return true;
  }

  function depart(g) {
    if (!canDepart(g)) {
      const lm = g.atLandmark ? LANDMARKS[g.hereIndex] : null;
      if (lm && lm.river && !g.crossed[lm.id]) return { ok: false, reason: "river" };
      return { ok: false, reason: "no" };
    }
    g.atLandmark = false;
    g.hereIndex = -1;
    persistRng(g);
    return { ok: true };
  }

  function tickDay(g) {
    const rng = ensureRng(g);
    const out = { halt: false, reason: null, deaths: [], passed: [], text: "", title: "" };
    if (g.won || g.lost || allDead(g)) {
      out.halt = true;
      out.reason = g.won ? "end" : "wipe";
      persistRng(g);
      return out;
    }

    if (g.atLandmark) {
      const lm = LANDMARKS[g.hereIndex];
      out.halt = true;
      out.landmark = lm || null;
      out.title = lm ? lm.name : "";
      out.text = lm ? lm.text : "";
      if (lm && lm.kind === "end") out.reason = "end";
      else if (lm && lm.river && !g.crossed[lm.id]) out.reason = "river";
      else out.reason = "landmark";
      persistRng(g);
      return out;
    }

    const holding = (g.holdDays || 0) > 0;
    if (holding) {
      g.holdDays -= 1;
      out.text = g.holdText || "You lose a day to the work in front of you.";
    }

    const before = g.miles;
    const day = passDay(g, rng, { rest: false });
    out.deaths = day.deaths.slice();
    if (out.deaths.length) {
      out.halt = true;
      out.reason = allDead(g) ? "wipe" : "death";
      out.grave = out.deaths[out.deaths.length - 1];
    }

    if (g.oxen <= 0 && !allDead(g)) {
      const graves = living(g).map((p) => killPerson(g, p, "oxless")).filter(Boolean);
      out.deaths = out.deaths.concat(graves);
      out.grave = graves[graves.length - 1] || out.grave;
      out.halt = true;
      out.reason = "wipe";
      out.title = "On foot";
      out.text = "The last ox has resigned. What remains is a wagon and a very large Texas.";
      g.lost = true;
      persistRng(g);
      return out;
    }

    if (!holding && !out.halt && g.oxen > 0) {
      const pace = PACES[g.pace] || PACES.steady;
      let miles = pace.miles * weatherMiles(g) * (0.9 + rng() * 0.2);
      if (g.oxen === 1) miles *= 0.45;
      const next = LANDMARKS[g.nextIndex];
      if (next && miles >= next.mile - g.miles) {
        const passed = gravesBetween(g, before, next.mile);
        passed.forEach((gr) => log(g, "You pass a grave at mile " + gr.mile + ". " + gr.name + " " + gr.line));
        g.miles = next.mile;
        g.atLandmark = true;
        g.hereIndex = g.nextIndex;
        g.nextIndex += 1;
        log(g, next.text);
        out.passed = passed;
        out.landmark = next;
        out.halt = true;
        if (next.kind === "end") {
          g.won = true;
          out.reason = "end";
        } else if (next.river) {
          out.reason = "river";
        } else {
          out.reason = "landmark";
        }
        out.title = next.name;
        out.text = next.text;
      } else if (next) {
        g.miles += miles;
        const passed = gravesBetween(g, before, g.miles);
        if (passed.length) {
          out.passed = passed;
          log(g, "You pass a grave at mile " + passed[0].mile + ". " + passed[0].name + " " + passed[0].line);
          out.pause = 1400;
        }
        if (!out.halt) {
          const ev = maybeEvent(g, rng);
          if (ev) {
            out.event = ev;
            out.text = ev.text || out.text;
            out.title = ev.title || "";
            out.choices = ev.choices || null;
            if (ev.grave) {
              out.grave = ev.grave;
              out.deaths.push(ev.grave);
            }
            if (ev.halt || ev.grave) {
              out.halt = true;
              out.reason = allDead(g) ? "wipe" : ev.grave ? "death" : "event";
            }
          }
        }
      }
    } else if (holding) {
      g.banner = out.text;
    }

    if (!out.halt) {
      const needs = dailyNeeds(g);
      if (!g.warnedFood && g.food > 0 && g.food < needs.food * 4) {
        g.warnedFood = true;
        out.halt = true;
        out.reason = "event";
        out.title = "The sack";
        out.text = "The flour sack has started to sound like a suggestion. Hunt, trade, or make peace with bare bones.";
        log(g, out.text);
      } else if (!g.warnedEmpty && g.food <= 0) {
        g.warnedEmpty = true;
        out.halt = true;
        out.reason = "event";
        out.title = "The sack";
        out.text = "The flour sack is mostly air. From here on, the country is the pantry.";
        log(g, out.text);
      }
      const dry = milesToReliableWater(g);
      if (!out.halt && !g.warnedWater && biome(g) === "desert" && dry > 25 && g.water < needs.water * 2) {
        g.warnedWater = true;
        out.halt = true;
        out.reason = "event";
        out.title = "The arithmetic";
        out.text = "The next water you can trust is about " + Math.round(dry) + " miles out. You are drinking about " + Math.round(needs.water) + " gallons a day. This is the mean part.";
        log(g, out.text);
      }
    }

    if (allDead(g)) {
      out.halt = true;
      out.reason = "wipe";
      g.lost = true;
    }
    persistRng(g);
    return out;
  }

  function milesToReliableWater(g) {
    const b = biome(g);
    if (b === "piney" || b === "prairie" || b === "mountains" || b === "rio") return 0;
    const start = g.atLandmark ? g.hereIndex + 1 : g.nextIndex;
    if (g.atLandmark) {
      const here = LANDMARKS[g.hereIndex];
      if (here && here.water && here.water !== "bad") return 0;
    }
    for (let i = start; i < LANDMARKS.length; i++) {
      const lm = LANDMARKS[i];
      if (lm.water && lm.water !== "bad") return Math.max(0, lm.mile - g.miles);
    }
    return 999;
  }

  function rest(g, days) {
    const rng = ensureRng(g);
    const n = clamp(days | 0, 1, 9);
    const deaths = [];
    for (let i = 0; i < n; i++) {
      const day = passDay(g, rng, { rest: true });
      if (day.deaths.length) {
        deaths.push.apply(deaths, day.deaths);
        break;
      }
      if (g.oxen <= 0) break;
    }
    const grave = deaths[deaths.length - 1] || null;
    const text = grave
      ? "The rest ends early."
      : n + (n > 1 ? " days" : " day") + " of rest. The wagon does not miss you, but your bones might.";
    if (!grave) log(g, text);
    persistRng(g);
    return {
      halt: true,
      reason: allDead(g) ? "wipe" : grave ? "death" : "event",
      text: text,
      grave: grave,
      deaths: deaths
    };
  }

  function huntResult(g, meat, shots) {
    const rng = ensureRng(g);
    const shot = Math.max(0, shots | 0);
    const used = Math.min(g.bullets, shot);
    g.bullets -= used;
    const hauled = clamp(meat | 0, 0, 100);
    const left = Math.max(0, (meat | 0) - hauled);
    g.food += hauled;
    g.hunts = (g.hunts || 0) + 1;
    const day = passDay(g, rng, { rest: false });
    let text;
    if (hauled <= 0) text = "You come back lighter in ammunition and no heavier in meat. The brush looks pleased.";
    else if (left > 0) text = "You shot " + (hauled + left) + " pounds of Texas. The walk back to the wagon allowed " + hauled + ". The coyotes send a rude thank-you.";
    else text = "You bring back " + hauled + " pounds. The pot has a future.";
    log(g, text);
    persistRng(g);
    return {
      halt: true,
      reason: allDead(g) ? "wipe" : day.deaths.length ? "death" : "event",
      text: text,
      got: hauled,
      used: used,
      left: left,
      grave: day.deaths[day.deaths.length - 1] || null,
      deaths: day.deaths
    };
  }

  function fillFromHere(g) {
    const mode = waterAccess(g);
    if (!mode) return { ok: false, text: "There is nothing here you would call water." };
    if (mode === "bad") {
      fillStored(g, "sweet");
      const rng = ensureRng(g);
      living(g).forEach((p) => {
        if (!p.ailment && rng() < 0.2) {
          p.ailment = "stomach";
          p.ailmentRest = 0;
        }
      });
      let grave = null;
      if (rng() < 0.04) grave = makeFx(g, rng).kill("cholera");
      const extra = finalizeDeaths(g);
      if (!grave && extra.length) grave = extra[extra.length - 1];
      const text = "You fill from the Pecos. It tastes like a dare you have now put in the barrels.";
      log(g, text);
      persistRng(g);
      return { ok: true, text: text, grave: grave, risky: true };
    }
    if (mode === "silty") {
      fillStored(g, "sweet");
      const rng = ensureRng(g);
      if (rng() < 0.12) infectId(g, rng, "stomach");
      const text = "The Rio Grande is brown and, for today, enough. The barrels take it without compliments.";
      log(g, text);
      persistRng(g);
      return { ok: true, text: text };
    }
    if (mode === "limited") {
      const got = fillStored(g, "limited");
      const text = got > 0 ? "You take what the spring is willing to give. It is not a banquet." : "The barrels were already as full as this place allows.";
      log(g, text);
      persistRng(g);
      return { ok: true, text: text };
    }
    fillStored(g, "sweet");
    const text = waterCapacity(g) ? "The barrels are full." : "You have no barrels. The water is right there, unimpressed.";
    log(g, text);
    persistRng(g);
    return { ok: true, text: text };
  }

  function waitedDepth(g) {
    const lm = landmarkHere(g);
    if (!lm || !lm.river) return 0.5;
    const base = lm.river.depth[g.month] || lm.river.depth[4] || 0.5;
    const n = (g.riverWait && g.riverWait[lm.id]) || 0;
    let depth = base * Math.pow(0.7, n);
    if (g.weather === "a gullywasher" || g.weather === "stormy") depth += 0.12;
    return depth;
  }

  function riverView(g) {
    const lm = landmarkHere(g);
    if (!lm || !lm.river) return null;
    const depth = waitedDepth(g);
    const river = lm.river;
    const nasty = !!river.nasty;
    const ford = depth * (nasty ? 1.28 : 1);
    const floatD = (0.22 + depth * 0.72) * (nasty ? 1.32 : 1);
    let mood;
    if (depth < 0.4) mood = river.name + " is low enough to argue with.";
    else if (depth < 0.7) mood = river.name + " runs mid-wheel, cold in the shade and pushy in the channel.";
    else mood = river.name + " is up, fast, and interested in your wagon.";
    return {
      id: lm.id,
      name: river.name,
      place: lm.name,
      blurb: river.blurb,
      mood: mood,
      depth: depth,
      ford: ford,
      float: floatD,
      ferry: river.ferry ? river.ferryCost : null,
      bridge: river.bridge ? river.toll : null,
      waits: (g.riverWait && g.riverWait[lm.id]) || 0,
      death: river.death || "river"
    };
  }

  function loseFraction(g, key, fraction, flat) {
    const n = Math.min(g[key], Math.round(g[key] * fraction) + flat);
    g[key] -= n;
    return n;
  }

  function resolveCrossing(g, outcome) {
    const lm = landmarkHere(g);
    if (!lm || !lm.river) return { ok: false, text: "There is no river here." };
    const rng = ensureRng(g);
    const fx = makeFx(g, rng);
    const mode = outcome.mode;
    const river = lm.river;
    if (mode === "ferry" || mode === "bridge") {
      const cost = mode === "bridge" ? river.toll : river.ferryCost;
      let bill = cost;
      if (mode === "bridge") bill += (g.herd | 0) * 1;
      if (g.money + 0.001 < bill) return { ok: false, text: "The toll is $" + bill + ". You are holding $" + g.money.toFixed(0) + "." };
      g.money = roundMoney(g.money - bill);
      g.crossed[lm.id] = true;
      const text = mode === "bridge"
        ? "You pay $" + bill + " and take the bridge. It sways. It holds. The Brazos says nothing, which is its best work."
        : "You pay $" + bill + " and take the ferry. The wagon remains a wagon, which was the hope.";
      log(g, text);
      persistRng(g);
      return { ok: true, text: text };
    }
    const hits = outcome.hits | 0;
    let text;
    let grave = null;
    if (hits <= 1) {
      text = mode === "float"
        ? "You caulk the seams and float the wagon. The river accepts the craft and, reluctantly, the oxen."
        : "You ford. The wheels find the bottom, and the bottom lets them go.";
    } else if (hits <= 3) {
      const foodLost = loseFraction(g, "food", 0.06, 8);
      const waterLost = loseFraction(g, "water", 0.08, 6);
      fx.hurtAll(3);
      text = "You get across with the wagon chastened. The river keeps " + foodLost + " pounds and " + waterLost + " gallons out of spite.";
    } else if (hits < 6) {
      loseFraction(g, "food", 0.18, 20);
      loseFraction(g, "water", 0.2, 10);
      fx.hurtAll(7);
      if (g.wheels > 0 && rng() < 0.5) g.wheels -= 1;
      else if (g.axles > 0 && rng() < 0.5) g.axles -= 1;
      text = "A bad crossing. You are across. So is most of the wagon, which is the kind of sentence people say when they are lucky.";
      if (rng() < 0.18) grave = fx.kill(river.death || "river");
    } else {
      loseFraction(g, "food", 0.28, 30);
      loseFraction(g, "water", 0.35, 12);
      fx.hurtAll(10);
      if (rng() < 0.7) grave = fx.kill(river.death || "river");
      g.atLandmark = false;
      g.nextIndex = g.hereIndex;
      g.miles = Math.max(LANDMARKS[Math.max(0, g.hereIndex - 1)].mile, lm.mile - 8);
      g.hereIndex = -1;
      text = grave
        ? "The river turns the wagon around and keeps " + grave.name + ". You are back on the bank you started from, wiser and smaller."
        : "The river turns you around and sends you back to think about your choices. Most of the wagon comes with you.";
      const extra = finalizeDeaths(g);
      if (!grave && extra.length) grave = extra[extra.length - 1];
      log(g, text);
      persistRng(g);
      return { ok: false, pushedBack: true, text: text, grave: grave, reason: allDead(g) ? "wipe" : grave ? "death" : "event" };
    }
    const extra = finalizeDeaths(g);
    if (!grave && extra.length) grave = extra[0];
    g.crossed[lm.id] = true;
    log(g, text);
    persistRng(g);
    return { ok: true, text: text, grave: grave, reason: allDead(g) ? "wipe" : grave ? "death" : "event" };
  }

  function waitRiver(g) {
    const lm = landmarkHere(g);
    if (!lm || !lm.river) return { ok: false, text: "Nothing here is dropping." };
    const rng = ensureRng(g);
    g.riverWait[lm.id] = (g.riverWait[lm.id] || 0) + 1;
    const deaths = [];
    for (let i = 0; i < 2; i++) {
      const day = passDay(g, rng, { rest: false });
      if (day.deaths.length) {
        deaths.push.apply(deaths, day.deaths);
        break;
      }
    }
    const text = "You wait. The river drops a little. So do the sacks.";
    log(g, text);
    persistRng(g);
    return { ok: true, text: text, grave: deaths[0] || null, deaths: deaths };
  }

  function useMedicine(g) {
    if ((g.medicine | 0) <= 0) return { ok: false, text: "The kit is a memory." };
    const sick = living(g).filter((p) => p.ailment).sort((a, b) => a.health - b.health)[0];
    if (!sick) return { ok: false, text: "Nobody is sick enough to make the kit feel useful." };
    const rng = ensureRng(g);
    g.medicine -= 1;
    let text;
    if (rng() < 0.86) {
      sick.ailment = null;
      sick.ailmentRest = 0;
      heal(sick, 14);
      text = sick.name + " improves. The kit takes the credit, which it enjoys.";
    } else {
      heal(sick, 6);
      text = sick.name + " is unchanged in spirit and slightly improved in fluids. The kit was mostly confidence.";
    }
    log(g, text);
    persistRng(g);
    return { ok: true, text: text };
  }

  function butcher(g) {
    if ((g.herd | 0) <= 0) return { ok: false, text: "There is no yearling to have that conversation with." };
    g.herd -= 1;
    g.food += 70;
    const text = "Nobody makes a speech. One yearling becomes seventy pounds. You eat, and you do not name the pounds.";
    log(g, text);
    persistRng(g);
    return { ok: true, text: text };
  }

  function priceMult(g) {
    const idx = g && g.atLandmark ? Math.max(0, g.hereIndex) : 4;
    return 1 + idx * 0.07;
  }

  function applyTrade(g, id, dir) {
    const item = GOODS.find((x) => x.id === id);
    if (!item) return { ok: false, text: "They do not deal in that." };
    const step = item.step;
    if (dir > 0) {
      const qty = step;
      if ((g[id] || 0) + qty > item.max) return { ok: false, text: "That is as many as the wagon will carry." };
      const cost = roundMoney(item.price * priceMult(g) * qty);
      if (g.money + 0.001 < cost) return { ok: false, text: "Too rich for what you are holding." };
      g.money = roundMoney(g.money - cost);
      g[id] = (g[id] || 0) + qty;
      if (id === "barrels") g.water = Math.min(waterCapacity(g), g.water + 30);
      return { ok: true, text: "Bought." };
    }
    if ((g[id] || 0) < step) return { ok: false, text: "You do not have that to sell." };
    if (id === "oxen" && g.oxen - step < 2) return { ok: false, text: "Sell below two oxen and the wagon becomes a porch." };
    const pay = roundMoney(item.price * priceMult(g) * 0.5 * step);
    g[id] -= step;
    g.money = roundMoney(g.money + pay);
    if (id === "barrels") g.water = Math.min(g.water, waterCapacity(g));
    return { ok: true, text: "Sold." };
  }

  function scoreBreakdown(g) {
    const lines = [];
    const alive = g.party.filter((p) => p.alive);
    const peoplePts = alive.reduce((sum, p) => sum + 120 + Math.round(p.health), 0);
    lines.push(["The living, and the shape they are in", peoplePts]);
    lines.push(["Food left", Math.round(g.food * 0.2)]);
    lines.push(["Water left", Math.round(g.water * 0.5)]);
    lines.push(["Oxen still employed", g.oxen * 30]);
    lines.push(["Yearlings", g.herd * 22]);
    lines.push(["Ammunition", Math.round(g.bullets * 0.25)]);
    lines.push(["Spare parts", (g.wheels + g.axles + g.tongues) * 18]);
    lines.push(["Clothing", g.clothing * 10]);
    lines.push(["Medicine", g.medicine * 22]);
    lines.push(["Cash", Math.round(g.money * 0.08)]);
    let sub = lines.reduce((s, row) => s + row[1], 0);
    if (alive.length === g.party.length && g.won) {
      lines.push(["Everybody who left Jefferson", 400]);
      sub += 400;
    }
    const mult = g.multiplier || 1;
    const total = Math.round(sub * mult);
    return { lines: lines, sub: sub, mult: mult, total: total, rank: rankFor(total), days: g.dayCount || 0 };
  }

  function rankFor(score) {
    if (score >= 7000) return "Legend, with receipts";
    if (score >= 5200) return "They will name a dry creek after you";
    if (score >= 3800) return "Respected in El Paso, briefly";
    if (score >= 2400) return "The wagon made it, mostly";
    if (score >= 1400) return "Mentioned in a letter home";
    return "A cautionary tale";
  }

  function advice(g) {
    const needs = dailyNeeds(g);
    const b = biome(g);
    const next = LANDMARKS[g.nextIndex];
    const dry = milesToReliableWater(g);
    if (g.oxen < 2) return "Fewer than two oxen is a story, not a plan.";
    if (b === "desert" && dry > 20 && g.water < needs.water * Math.max(2, dry / 18)) {
      return "Next trustworthy water is about " + Math.round(dry) + " miles out, and you drink about " + Math.round(needs.water) + " gallons a day. Do the mean arithmetic before you do anything brave.";
    }
    if (g.food < needs.food * 5) return "The sack is getting light. This is a hunting day, not a hero day.";
    if (living(g).some((p) => p.health < 42)) return "Somebody is fading. Rest while you still have food and water to rest on.";
    if (g.pace === "grueling") return "This pace is writing checks. Your bones are the bank.";
    if (next && next.river && next.mile - g.miles < 45) return next.name + " is close. Look at the water before you look at your pride.";
    if (living(g).some((p) => p.ailment) && g.medicine > 0) return "Somebody is sick and you are carrying a kit. Kits do not improve with age.";
    if (b === "piney") return "Creeks are generous here. The mosquitoes are also generous, which is worse.";
    if (b === "prairie") return "Big sky, decent grass, rivers that get ideas in May. Keep the barrels honest anyway.";
    if (b === "plains") return "Wind, mesquite, and water that is starting to have opinions. Do not speed unless you enjoy receipts.";
    if (b === "mountains") return "The Davis Mountains will talk you into hope. Listen, then count the barrels anyway.";
    if (b === "rio") return "The river is brown and available. Boil your confidence before you boil anything else, and don’t drink silt for fun.";
    return "The desert does not do favors. If a spring offers, take the offer.";
  }

  function snapshot(g) {
    persistRng(g);
    return JSON.parse(JSON.stringify(g, function (key, value) {
      if (key === "_rng") return undefined;
      return value;
    }));
  }

  function restore(raw) {
    if (!raw || raw.v !== 1 || !raw.party) return null;
    delete raw._rng;
    ensureRng(raw);
    return raw;
  }

  function milesToNext(g) {
    const next = LANDMARKS[g.nextIndex];
    if (!next) return 0;
    return Math.max(0, next.mile - g.miles);
  }

  function choose(g, choice) {
    if (!choice || !choice.apply) return { text: "" };
    const rng = ensureRng(g);
    const fx = makeFx(g, rng);
    const result = choice.apply(g, fx) || { text: "" };
    const extra = finalizeDeaths(g);
    if (extra.length && !result.grave) result.grave = extra[extra.length - 1];
    if (result.text) log(g, result.text);
    if (allDead(g)) result.reason = "wipe";
    else if (result.grave) result.reason = "death";
    persistRng(g);
    return result;
  }

  const api = Object.assign({}, D, {
    newGame, applyOutfit, tickDay, rest, huntResult, fillFromHere, waterAccess,
    resolveCrossing, waitRiver, riverView, useMedicine, butcher, canDepart, depart,
    applyTrade, priceMult, scoreBreakdown, rankFor, advice, snapshot, restore,
    living, allDead, formatDate, partyCondition, healthWord, biome, dailyNeeds,
    milesToNext, milesToReliableWater, waterCapacity, choose, landmarkHere
  });

  if (typeof module !== "undefined" && module.exports && typeof window === "undefined") module.exports = api;
  if (typeof window !== "undefined") Object.assign(window.TT, api);
})();
