/* Synthesized cockpit audio. Original score and effects, no samples. */
const AudioBus = (() => {
  let ctx = null;
  let master = null;
  let muted = false;
  let started = false;
  let timer = null;
  let step = 0;
  let nextTime = 0;
  let tick = 15 / 156;
  let energy = 2;

  /* A minor, even sixteenths. Fifths and octaves, not a march. */
  const BASS = [110, 0, 110, 0, 82.41, 0, 110, 0, 130.81, 0, 110, 0, 98, 0, 82.41, 0];
  const BASS_B = [110, 0, 130.81, 0, 82.41, 0, 98, 0, 110, 0, 82.41, 0, 73.42, 0, 82.41, 0];
  const ARP = [440, 523.25, 659.25, 880, 659.25, 523.25, 392, 659.25, 880, 1046.5, 880, 659.25, 523.25, 659.25, 440, 392];
  const LEAD = [0, 0, 880, 0, 659.25, 0, 523.25, 0, 880, 0, 0, 0, 783.99, 0, 659.25, 0];
  const LEAD_B = [1046.5, 0, 0, 880, 0, 659.25, 0, 523.25, 783.99, 0, 880, 0, 0, 659.25, 0, 440];
  const STAB = [220, 329.63, 440];

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.58;
      master.connect(ctx.destination);
    }
    return ctx;
  }

  function blip(freq, when, dur, type, gain) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const hold = Math.max(0.04, dur);
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + hold);
    o.connect(g);
    g.connect(master);
    o.start(when);
    o.stop(when + hold + 0.02);
  }

  function hat(when, gain) {
    const dur = 0.04;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 5000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.02, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(when);
    s.stop(when + dur + 0.01);
  }

  function kick(when, hard) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(hard ? 168 : 128, when);
    o.frequency.exponentialRampToValueAtTime(42, when + 0.11);
    g.gain.setValueAtTime(hard ? 0.2 : 0.14, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    o.connect(g);
    g.connect(master);
    o.start(when);
    o.stop(when + 0.18);
  }

  function metal(when) {
    const dur = 0.07;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1800;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(when);
    s.stop(when + dur + 0.01);
    blip(196, when, 0.08, "square", 0.02);
  }

  function schedule() {
    const c = ac();
    if (!c || !started) return;
    if (muted) {
      nextTime = c.currentTime + 0.05;
      return;
    }
    if (nextTime < c.currentTime - 0.02) nextTime = c.currentTime + 0.02;
    const horizon = c.currentTime + 0.12;
    let guard = 0;
    while (nextTime < horizon && guard < 6) {
      guard += 1;
      const i = step % 16;
      const alt = Math.floor(step / 16) % 2 === 1;
      const bass = (alt ? BASS_B : BASS)[i];
      const lead = (alt ? LEAD_B : LEAD)[i];
      if (bass) blip(bass, nextTime, tick * 1.6, "sawtooth", energy === 0 ? 0.028 : 0.046);
      if (energy >= 1 && ARP[i] && (energy >= 2 || i % 2 === 0)) {
        blip(ARP[i], nextTime, tick * 0.85, "square", energy >= 3 ? 0.016 : 0.01);
      }
      if (lead && energy >= 1) blip(lead, nextTime, tick * 2.4, "triangle", energy >= 3 ? 0.034 : 0.022);
      if (i === 0 && energy >= 2) {
        STAB.forEach((f) => blip(f, nextTime, tick * 2.2, "triangle", 0.014));
      }
      if (energy === 0 ? i % 4 === 2 : i % 2 === 1) hat(nextTime, energy >= 3 ? 0.028 : 0.016);
      if (i === 0 || i === 8 || (energy >= 3 && (i === 4 || i === 12))) kick(nextTime, i === 0 || energy >= 3);
      if (energy >= 2 && (i === 4 || i === 12)) metal(nextTime);
      step += 1;
      nextTime += tick;
    }
  }

  function arm() {
    const c = ac();
    if (!c) return;
    if (c.state === "suspended") c.resume();
    if (!started) {
      started = true;
      nextTime = c.currentTime + 0.05;
      schedule();
      timer = setInterval(schedule, 25);
    }
  }

  function tone(freq, dur, type, gain, slide) {
    const c = ac();
    if (!c || muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(Math.max(30, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + Math.max(0.02, dur));
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur));
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, gain, freq, kind) {
    const c = ac();
    if (!c || muted) return;
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = kind || "bandpass";
    f.frequency.value = freq || 480;
    f.Q.value = kind === "highpass" ? 0.4 : 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start();
  }

  function mood(phase, hot) {
    const bpm = {
      attract: 132,
      halo: 150,
      rake: 158,
      plate: 164,
      cork: 170,
      split: 176,
      drift: 154,
      throat: 182,
    };
    const drive = {
      attract: 0,
      halo: 1,
      rake: 2,
      plate: 2,
      cork: 3,
      split: 3,
      drift: 2,
      throat: 3,
    };
    const rate = hot ? 196 : bpm[phase] || 156;
    tick = 15 / rate;
    energy = hot ? 3 : drive[phase] == null ? 2 : drive[phase];
  }

  return {
    arm,
    mood,
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.58;
      return muted;
    },
    get muted() {
      return muted;
    },
    shot() {
      tone(1680, 0.045, "square", 0.05, 420);
      tone(2420, 0.03, "sawtooth", 0.022, 760);
      noise(0.035, 0.09, 3200, "highpass");
    },
    explode() {
      noise(0.34, 0.42, 280);
      tone(360, 0.16, "sawtooth", 0.07, 52);
      tone(96, 0.28, "sine", 0.11, 34);
      tone(1960, 0.04, "square", 0.03, 480);
    },
    boom() {
      noise(0.72, 0.5, 160);
      tone(78, 0.5, "sine", 0.16, 28);
      tone(196, 0.34, "sawtooth", 0.06, 70);
      tone(740, 0.18, "triangle", 0.04, 220);
    },
    hit() {
      noise(0.26, 0.46, 120);
      tone(64, 0.3, "sawtooth", 0.16, 32);
      tone(180, 0.08, "square", 0.04, 60);
    },
    chip() {
      tone(720, 0.04, "square", 0.04, 980);
      tone(1240, 0.05, "square", 0.03, 1560);
    },
    crown() {
      [660, 880, 1174, 1568].forEach((f, i) => {
        setTimeout(() => tone(f, 0.09, i === 3 ? "triangle" : "square", 0.045, f), i * 42);
      });
    },
    charge() {
      tone(180, 0.42, "sawtooth", 0.045, 1280);
      tone(360, 0.42, "square", 0.02, 1760);
    },
    warn() {
      tone(640, 0.09, "square", 0.06, 640);
      setTimeout(() => tone(420, 0.14, "square", 0.06, 280), 110);
    },
    ui() {
      tone(880, 0.035, "square", 0.035, 1320);
    },
    motif() {
      [330, 494, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.1, "triangle", 0.04, f * 1.01), i * 70));
    },
    pass() {
      noise(0.12, 0.08, 900, "highpass");
      tone(520, 0.1, "sine", 0.025, 180);
    },
  };
})();
