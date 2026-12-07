(function () {
  let ctx = null;
  let wind = null;
  let windGain = null;
  let musicGain = null;
  let musicOn = false;

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function karplus(data, sr, t0, freq, dur, amp) {
    const period = Math.max(2, Math.round(sr / freq));
    const buf = new Float32Array(period);
    for (let i = 0; i < period; i++) buf[i] = Math.random() * 2 - 1;
    const start = Math.floor(t0 * sr);
    const n = Math.floor(dur * sr);
    let idx = 0;
    for (let i = 0; i < n && start + i < data.length; i++) {
      const next = (idx + 1) % period;
      buf[idx] = (buf[idx] + buf[next]) * 0.498;
      const env = Math.min(1, i / 30) * Math.exp((-i / sr) * 2.1);
      data[start + i] += buf[idx] * amp * env;
      idx = next;
    }
  }

  function fiddle(data, sr, t0, freq, dur, amp) {
    const start = Math.floor(t0 * sr);
    const n = Math.floor(Math.min(dur, data.length / sr - t0) * sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const edge = Math.min(1, t / 0.07) * Math.min(1, (dur - t) / 0.09);
      const vib = freq * (1 + 0.0045 * Math.sin(2 * Math.PI * 4.6 * t));
      const s = Math.sin(2 * Math.PI * vib * t) * 0.72 + Math.sin(2 * Math.PI * vib * 2 * t) * 0.16;
      data[start + i] += s * edge * amp;
    }
  }

  function pad(data, sr, t0, freq, dur, amp) {
    const start = Math.floor(t0 * sr);
    const n = Math.floor(Math.min(dur, data.length / sr - t0) * sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const edge = Math.min(1, t / 0.18) * Math.min(1, (dur - t) / 0.22);
      data[start + i] += Math.sin(2 * Math.PI * freq * t) * edge * amp;
    }
  }

  function writePrairie(data, sr) {
    const bpm = 66;
    const beat = 60 / bpm;
    const melody = [
      [74, 1], [71, 1], [67, 1.5], [69, 0.5],
      [71, 1], [69, 1], [67, 2],
      [64, 1], [67, 1], [71, 1], [74, 1],
      [72, 1.5], [71, 0.5], [69, 2],
      [67, 1], [64, 1], [62, 1], [64, 1],
      [67, 3], [69, 1],
      [71, 1], [67, 1], [64, 1], [62, 1],
      [67, 4]
    ];
    let at = 0;
    melody.forEach((note) => {
      if (note[0]) fiddle(data, sr, at * beat, midi(note[0]), note[1] * beat * 0.94, 0.11);
      at += note[1];
    });
    const chords = [
      { bass: 43, tones: [55, 59, 62] },
      { bass: 43, tones: [55, 59, 62] },
      { bass: 38, tones: [50, 54, 57] },
      { bass: 38, tones: [50, 54, 57] },
      { bass: 40, tones: [52, 55, 59] },
      { bass: 36, tones: [48, 52, 55] },
      { bass: 38, tones: [50, 54, 57] },
      { bass: 43, tones: [55, 59, 62] }
    ];
    chords.forEach((chord, bar) => {
      const t = bar * 4 * beat;
      pad(data, sr, t, midi(chord.bass + 12), 4 * beat, 0.035);
      karplus(data, sr, t, midi(chord.bass), beat * 1.6, 0.2);
      karplus(data, sr, t + beat * 2, midi(chord.bass), beat * 1.4, 0.14);
      chord.tones.forEach((tone, i) => {
        karplus(data, sr, t + beat, midi(tone), beat * 1.3, 0.055 - i * 0.008);
        karplus(data, sr, t + beat * 3, midi(tone), beat * 1.2, 0.045 - i * 0.006);
      });
    });
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    const gain = peak > 0 ? 0.42 / peak : 1;
    const fade = Math.floor(sr * 0.02);
    for (let i = 0; i < data.length; i++) {
      let edge = 1;
      if (i < fade) edge = i / fade;
      else if (i > data.length - fade) edge = (data.length - i) / fade;
      data[i] *= gain * edge;
    }
  }

  const AudioBus = {
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        wind = ctx.createBufferSource();
        wind.buffer = buffer;
        wind.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 400;
        windGain = ctx.createGain();
        windGain.gain.value = 0.0;
        wind.connect(filter);
        filter.connect(windGain);
        windGain.connect(ctx.destination);
        wind.start();
        this.startPrairie();
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    },
    startPrairie() {
      if (!ctx || musicOn) return;
      try {
        const bpm = 66;
        const seconds = (32 * 60) / bpm;
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
        writePrairie(buffer.getChannelData(0), ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 2200;
        musicGain = ctx.createGain();
        musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        musicGain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2.2);
        src.connect(filter);
        filter.connect(musicGain);
        musicGain.connect(ctx.destination);
        src.start();
        musicOn = true;
        this.playing = true;
        const ch = buffer.getChannelData(0);
        let level = 0;
        for (let i = 0; i < ch.length; i += 40) level = Math.max(level, Math.abs(ch[i]));
        this.level = level;
      } catch (err) {
        musicOn = false;
      }
    },
    tone(freq, dur, type, gain) {
      const ac = this.ensure();
      if (!ac) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + dur);
    },
    noise(dur, gain, freq) {
      const ac = this.ensure();
      if (!ac) return;
      const length = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = freq || 800;
      const g = ac.createGain();
      g.gain.setValueAtTime(gain || 0.1, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
    },
    click() { this.tone(520, 0.05, "triangle", 0.04); },
    hoof() { this.noise(0.05, 0.03, 280); },
    shot() { this.noise(0.18, 0.2, 900); this.tone(140, 0.12, "square", 0.03); },
    hit() { this.tone(180, 0.08, "sine", 0.06); },
    splash() { this.noise(0.25, 0.08, 500); },
    death() { this.tone(196, 0.5, "sine", 0.07); this.tone(155, 0.8, "sine", 0.05); },
    win() {
      [262, 330, 392, 523].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, "triangle", 0.06), i * 140));
    },
    mute(on) {
      this.muted = !!on;
      if (!on) {
        const already = musicOn;
        const ac = this.ensure();
        if (already && musicGain && ac) {
          musicGain.gain.cancelScheduledValues(ac.currentTime);
          musicGain.gain.linearRampToValueAtTime(0.9, ac.currentTime + 0.8);
        }
        return;
      }
      if (windGain) windGain.gain.value = 0;
      if (musicGain && ctx) {
        musicGain.gain.cancelScheduledValues(ctx.currentTime);
        musicGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      }
    },
    weather(name) {
      if (!windGain || this.muted) return;
      const loud = name === "a blue norther" || name === "dusty" || name === "stormy" || name === "a gullywasher" ? 0.03 : 0.012;
      windGain.gain.linearRampToValueAtTime(loud, ctx.currentTime + 0.4);
    }
  };
  window.TrailAudio = AudioBus;
  document.addEventListener("visibilitychange", () => {
    if (!ctx || AudioBus.muted) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
})();
