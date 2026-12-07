(function () {
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return "$" + (Math.abs(v % 1) < 0.001 ? v.toFixed(0) : v.toFixed(2));
  }

  function near(mile) {
    const lms = window.TT.LANDMARKS;
    let prev = lms[0];
    for (let i = 0; i < lms.length; i++) {
      if (lms[i].mile <= mile) prev = lms[i];
      else break;
    }
    if (Math.abs(prev.mile - mile) < 12) return "at " + prev.name;
    return "west of " + prev.name;
  }

  function stats(g) {
    const TT = window.TT;
    const next = TT.LANDMARKS[g.nextIndex];
    const rows = [
      ["Date", TT.formatDate(g)],
      ["Weather", g.weather || "fair"],
      ["Health", TT.partyCondition(g)],
      ["Food", Math.round(g.food) + " lb"],
      ["Water", Math.round(g.water) + " gal"],
      ["Oxen", String(g.oxen)],
      ["Next", next ? next.name : "El Paso"],
      ["Miles to next", next ? String(Math.round(TT.milesToNext(g))) : "0"],
      ["Miles traveled", String(Math.round(g.miles))],
      ["Cash", money(g.money)]
    ];
    return rows.map((row) => `<div><span class="k">${esc(row[0])}</span><span>${esc(row[1])}</span></div>`).join("");
  }

  function party(g) {
    const TT = window.TT;
    return g.party.map((p) => {
      const ail = p.alive && p.ailment && TT.AILMENTS[p.ailment] ? TT.AILMENTS[p.ailment].name : "";
      const state = p.alive ? TT.healthWord(p.health) : "buried";
      return `<li class="${p.alive ? "" : "dead"}"><b>${esc(p.name)}</b> ${esc(state)}${ail ? " · " + esc(ail) : ""}</li>`;
    }).join("");
  }

  function menu(items) {
    return `<ol class="menu" id="menu">${items.map((item, i) => {
      const arg = item.arg != null ? ` data-arg="${esc(item.arg)}"` : "";
      return `<li><button type="button" data-act="${esc(item.act)}"${arg}${item.primary ? " data-primary" : ""}${item.disabled ? " disabled" : ""}><span>${i + 1}</span> ${esc(item.label)}</button></li>`;
    }).join("")}</ol>`;
  }

  function trail() {
    return `<div class="ledger">
      <canvas class="view" id="view" width="320" height="180"></canvas>
      <div class="sheet">
        <p id="banner"></p>
        <div class="stats" id="stats"></div>
        <ul class="party" id="party"></ul>
        <p class="chips" id="chips"></p>
        <div id="rolling-bar" hidden>
          <button type="button" data-act="stop" data-primary>Size up the situation</button>
        </div>
        <div id="menu-slot"></div>
        <p id="note" class="hint"></p>
      </div>
      <div id="modal" hidden></div>
    </div>`;
  }

  function eventBlock(result, choices) {
    const buttons = choices
      ? result.choices.map((c, i) => `<button type="button" data-act="choice" data-arg="${i}"${c.enabled === false ? " disabled" : ""}>${esc(c.label)}</button>`).join("")
      : `<button type="button" data-act="next" data-primary>${result.grave || (result.deaths && result.deaths.length) ? "See the grave" : "Carry on"}</button>`;
    return `<div class="sheet"><p class="kicker">${esc(result.title || "On the road")}</p><h2>${esc(result.title || "On the road")}</h2><p>${esc(result.text || "")}</p><div class="stack">${buttons}</div></div>`;
  }

  function landmark(lm, departing) {
    const primary = departing
      ? `<button type="button" data-act="roll" data-primary>Head west</button>`
      : `<button type="button" data-act="roll" data-primary>Back on the trail</button><button type="button" data-act="close">Look around first</button>`;
    return `<div class="sheet"><canvas class="view" id="vignette" width="320" height="160"></canvas><p class="kicker">Landmark</p><h2>${esc(lm.name)}</h2><p>${esc(lm.text)}</p><div class="stack">${primary}</div></div>`;
  }

  function grave(step) {
    const g = step.grave;
    const kicker = step.own ? "You have died of" : "You pass a grave. They died of";
    return `<section class="death">
      <p class="kicker">${esc(kicker)}</p>
      <h2 class="shout">${esc(g.shout || g.title || "Texas")}</h2>
      <div class="stone">
        <p class="stone-name">${esc(g.name)}</p>
        <p class="stone-line">${esc(g.line)}</p>
        <p class="stone-meta">${esc(g.date || "")} · mile ${esc(g.mile)} · ${esc(near(g.mile || 0))}</p>
      </div>
      <button type="button" data-act="next" data-primary>Ride on</button>
    </section>`;
  }

  function wipe(g) {
    const items = (g.deaths || []).map((d) => `<li><h3>${esc(d.name)}</h3><p>${esc(d.shout || d.line)}</p></li>`).join("");
    return `<section class="wipe">
      <p class="kicker">The wagon stops</p>
      <h2>Texas keeps the rest</h2>
      <p>Nobody is left to argue with the horizon. The wagon is furniture now.</p>
      <ul class="grave-list">${items}</ul>
      <div class="stack"><button type="button" data-act="book" data-primary>Read the graves</button><button type="button" data-act="title">Back to Jefferson</button></div>
    </section>`;
  }

  function win(g) {
    const score = window.TT.scoreBreakdown(g);
    const rows = score.lines.map((row) => `<tr><td>${esc(row[0])}</td><td>${esc(row[1])}</td></tr>`).join("");
    const lm = window.TT.LANDMARKS[window.TT.LANDMARKS.length - 1];
    return `<section class="win">
      <p class="kicker">Jefferson to El Paso, 1871</p>
      <h2>${esc(lm.name)}</h2>
      <p>${esc(lm.text)}</p>
      <p class="rank">${esc(score.rank)}</p>
      <table class="score">${rows}<tr><td>Profession, ×${esc(score.mult)}</td><td>${esc(score.total)}</td></tr></table>
      <p>${esc(score.days)} days on the road.</p>
      <div class="stack"><button type="button" data-act="book" data-primary>Read the graves</button><button type="button" data-act="title">Another trail</button></div>
    </section>`;
  }

  function book(extra) {
    const TT = window.TT;
    const stones = TT.SEED_GRAVES.concat(extra || []).slice().sort((a, b) => a.mile - b.mile);
    const items = stones.map((gr) => {
      const death = TT.DEATHS[gr.deathId] || TT.DEATHS.sun;
      const shout = gr.shout || death.shout;
      const line = gr.epitaph || death.line;
      return `<li><p class="kicker">Mile ${esc(gr.mile)} · ${esc(gr.date)}</p><h3>${esc(gr.name)}</h3><p class="shout" style="font-size:1.45rem">${esc(shout)}</p><p>${esc(line)}</p></li>`;
    }).join("");
    return `<section class="book">
      <p class="kicker">Beside the road</p>
      <h2>Graves already on the trail</h2>
      <p>Texas has been taking notes. These markers were here before your wagon. The country is still accepting new ones.</p>
      <ul class="grave-list">${items}</ul>
      <button type="button" data-act="title" data-primary>Back</button>
    </section>`;
  }

  function title(hasSave) {
    return `<section class="title-screen"><div class="title-card">
      <p class="kicker">Jefferson to El Paso · 1871</p>
      <h1>The Texas Trail</h1>
      <p>The weather has opinions. The water has conditions. Your decisions, and the country’s sense of humor, do the rest.</p>
      <div class="stack">
        <button type="button" data-act="jobs" data-primary>New trail</button>
        <button type="button" data-act="continue"${hasSave ? "" : " disabled"}>Continue</button>
        <button type="button" data-act="book">Read the graves</button>
      </div>
      <p class="hint">Space sizes up the day. Keys 1–9 pick a halted wagon’s choices.</p>
    </div></section>`;
  }

  function jobs() {
    const TT = window.TT;
    const cards = Object.keys(TT.PROFESSIONS).map((id) => {
      const p = TT.PROFESSIONS[id];
      return `<button type="button" data-act="job" data-arg="${esc(id)}"><strong>${esc(p.title)}</strong><span>${money(p.money)} to spend · score ×${esc(p.multiplier)}</span><em>${esc(p.blurb)}</em></button>`;
    }).join("");
    return `<div class="ledger"><div class="sheet"><p class="kicker">Who is paying</p><h2>Choose a life</h2><div class="cards">${cards}</div><p><button type="button" data-act="title">Back</button></p></div></div>`;
  }

  function names(values) {
    const defaults = ["Sam", "Whit", "Calla", "Booker", "Nell"];
    const fields = defaults.map((d, i) => `<label>${i === 0 ? "Wagon lead" : "Traveler " + (i + 1)}<input data-name value="${esc(values[i] || "")}" placeholder="${esc(d)}" maxlength="18" autocomplete="off"></label>`).join("");
    return `<div class="ledger"><div class="sheet"><p class="kicker">Five names</p><h2>Who is in the wagon</h2><p class="hint">Blank names fill in as ${defaults.join(", ")}.</p><div class="stack">${fields}<button type="button" data-act="names-done" data-primary>These are us</button><button type="button" data-act="jobs">Back</button></div></div></div>`;
  }

  function months(selected) {
    const buttons = [3, 4, 5, 6, 7].map((m) => {
      const month = window.TT.MONTHS[m];
      return `<button type="button" data-act="month" data-arg="${m}"${m === selected ? " data-primary" : ""}><strong>${esc(month.name)}</strong><em>${esc(month.blurb)}</em></button>`;
    }).join("");
    return `<div class="ledger"><div class="sheet"><p class="kicker">When you leave</p><h2>Pick a month</h2><div class="cards">${buttons}</div><p><button type="button" data-act="names">Back</button></p></div></div>`;
  }

  function store(state) {
    const TT = window.TT;
    const rawHolding = state.mode === "fort" ? state.money : state.money - (state.cost || 0);
    const holding = Math.max(0, Math.round(rawHolding * 100) / 100);
    const rows = TT.GOODS.map((item) => {
      const qty = state.cart[item.id] || 0;
      const price = item.price * (state.mult || 1);
      if (state.mode === "fort") {
        const cannotSell = item.id === "oxen" && qty - item.step < 2;
        return `<li><div><strong>${esc(item.name)}</strong><div class="help">${esc(item.help)} You have ${esc(qty)}.</div></div><div class="row"><button type="button" data-act="trade" data-id="${esc(item.id)}" data-dir="1">Buy ${money(price * item.step)}</button><button type="button" data-act="trade" data-id="${esc(item.id)}" data-dir="-1"${cannotSell ? " disabled" : ""}>Sell ${money(price * 0.5 * item.step)}</button></div></li>`;
      }
      const stepCost = price * item.step;
      return `<li><div><strong>${esc(item.name)}</strong><div class="help">${esc(item.help)}</div></div><div class="row"><button type="button" data-act="cart" data-id="${esc(item.id)}" data-dir="-1" aria-label="Fewer ${esc(item.name)}">−</button><b>${esc(qty)}</b><button type="button" data-act="cart" data-id="${esc(item.id)}" data-dir="1" aria-label="More ${esc(item.name)}">+</button><span>${money(stepCost)} / ${esc(item.step)} ${esc(item.unit)}</span></div></li>`;
    }).join("");
    const purse = `<div class="purse" data-holding="${holding}"><span>You have</span><strong>${money(holding)}</strong></div><p id="note" class="hint"></p>`;
    const foot = state.mode === "fort"
      ? `<button type="button" data-act="close" data-primary>Back to the wagon</button>`
      : `<p class="bill">On the counter: ${money(state.cost)}.</p><p>${esc(state.remark)}</p><div class="stack"><button type="button" data-act="sensible">Mrs. Pell’s suggestion</button><button type="button" data-act="buy-outfit" data-primary${state.cost > state.money + 0.01 || (state.cart.oxen | 0) < 2 ? " disabled" : ""}>Buy this outfit</button><button type="button" data-act="months">Back</button></div>`;
    return `<div class="ledger"><div class="sheet"><p class="kicker">${esc(state.kicker)}</p><h2>${esc(state.title)}</h2><p>${esc(state.intro)}</p>${purse}<ul class="goods">${rows}</ul>${foot}</div></div>`;
  }

  function river(view, moneyHeld, herd) {
    const bridge = view.bridge == null ? null : view.bridge + herd;
    const buttons = [
      `<button type="button" data-act="ford" data-primary>Ford it</button>`,
      `<button type="button" data-act="float">Caulk the wagon and float</button>`
    ];
    if (view.ferry != null) buttons.push(`<button type="button" data-act="ferry"${moneyHeld + 0.001 < view.ferry ? " disabled" : ""}>Take the ferry (${money(view.ferry)})</button>`);
    if (bridge != null) buttons.push(`<button type="button" data-act="bridge"${moneyHeld + 0.001 < bridge ? " disabled" : ""}>Pay the bridge (${money(bridge)})</button>`);
    buttons.push(`<button type="button" data-act="wait-river">Wait for it to drop</button>`);
    buttons.push(`<button type="button" data-act="close">Not yet</button>`);
    return `<div class="ledger"><div class="sheet"><p class="kicker">${esc(view.place)}</p><h2>${esc(view.name)}</h2><p>${esc(view.blurb)}</p><p>${esc(view.mood)}</p><p class="hint">Shallow water favors a ford. Deep water favors a float. Six hard knocks and the river sends you back. Hunting is not the danger here. Pride is.</p><div class="stack">${buttons.join("")}</div></div></div>`;
  }

  function playShell(kind) {
    const hint = kind === "hunt"
      ? "Tap an animal. You can haul 100 pounds. The day, including the water, still passes."
      : "Drag, or use the arrow keys, and keep the wagon off the snags.";
    const end = kind === "hunt" ? `<button type="button" data-act="end-hunt" data-primary>Back to the wagon</button>` : "";
    return `<div class="ledger"><div class="hud" id="hud"></div><canvas class="view" id="play" width="320" height="180"></canvas><div class="sheet"><p class="hint">${hint}</p>${end}</div></div>`;
  }

  function mapList(g) {
    const lms = window.TT.LANDMARKS;
    return `<ul class="map-list">${lms.map((lm, i) => {
      const here = g.atLandmark && g.hereIndex === i;
      const passed = lm.mile < g.miles || here;
      const cls = here ? "here" : passed ? "passed" : "";
      return `<li class="${cls}"><span>${esc(lm.name)}</span><span>${lm.mile}</span></li>`;
    }).join("")}</ul>`;
  }

  function supplies(g) {
    const TT = window.TT;
    const needs = TT.dailyNeeds(g);
    const foodDays = needs.food > 0 ? g.food / needs.food : 0;
    const waterDays = needs.water > 0 ? g.water / needs.water : 0;
    const lines = [
      ["Food", Math.round(g.food) + " lb, about " + foodDays.toFixed(1) + " days"],
      ["Water", Math.round(g.water) + " of " + TT.waterCapacity(g) + " gal, about " + waterDays.toFixed(1) + " days"],
      ["The day drinks", Math.round(needs.food) + " lb and " + Math.round(needs.water) + " gal"],
      ["Ammunition", g.bullets + " rounds"],
      ["Clothing", g.clothing + " sets"],
      ["Wheels / axles / tongues", g.wheels + " / " + g.axles + " / " + g.tongues],
      ["Medicine", g.medicine + " kits"],
      ["Yearlings", g.herd + " head"],
      ["Cash", money(g.money)],
      ["Oxen", g.oxen + ", team " + TT.healthWord(g.oxHealth || 0)]
    ];
    if (TT.biome(g) === "desert") lines.push(["Next water you can trust", Math.round(TT.milesToReliableWater(g)) + " miles"]);
    const rows = lines.map((row) => `<div><span class="k">${esc(row[0])}</span><span>${esc(row[1])}</span></div>`).join("");
    const sick = TT.living(g).some((p) => p.ailment);
    const buttons = [];
    if (sick && g.medicine > 0) buttons.push(`<button type="button" data-act="medicine" data-primary>Use a medicine kit</button>`);
    if (g.herd > 0) buttons.push(`<button type="button" data-act="butcher">Butcher a yearling (70 lb)</button>`);
    buttons.push(`<button type="button" data-act="advice">What does the country say?</button>`);
    buttons.push(`<button type="button" data-act="close">Back to the wagon</button>`);
    const journal = (g.journal || []).slice(0, 8).map((entry) => `<li><b>${esc(entry.date)}.</b> ${esc(entry.text)}</li>`).join("");
    return `<div class="sheet"><p class="kicker">The wagon</p><h2>Supplies</h2><div class="stats">${rows}</div><div class="stack" style="margin-top:.7rem">${buttons.join("")}</div><h3>Journal</h3><ul class="grave-list" style="color:inherit">${journal || "<li>The road has not written anything yet.</li>"}</ul></div>`;
  }

  function picker(title, options, act) {
    const buttons = options.map((op) => `<button type="button" data-act="${esc(act)}" data-arg="${esc(op.id)}"${op.on ? " data-primary" : ""}><strong>${esc(op.label)}</strong><em>${esc(op.blurb)}</em></button>`).join("");
    return `<div class="sheet"><h2>${esc(title)}</h2><div class="cards">${buttons}</div><p><button type="button" data-act="close">Leave it</button></p></div>`;
  }

  function restPicker() {
    const buttons = [];
    for (let i = 1; i <= 9; i++) buttons.push(`<button type="button" data-act="restdays" data-arg="${i}">${i} day${i > 1 ? "s" : ""}</button>`);
    return `<div class="sheet"><h2>Stop to rest</h2><p>Rest heals a fed, watered party and spends the same food and water as a day of travel. It does not move the wagon. In the desert, that is a thirsty kindness.</p><div class="stack">${buttons.join("")}<button type="button" data-act="close">Never mind</button></div></div>`;
  }

  window.TrailUI = {
    esc, money, near, stats, party, menu, trail, eventBlock, landmark, grave, wipe, win, book,
    title, jobs, names, months, store, river, playShell, mapList, supplies, picker, restPicker
  };
})();
