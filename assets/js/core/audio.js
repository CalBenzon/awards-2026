/* Звуки эфира — синтезированы в браузере (Web Audio), без чужих записей. */
(function () {
  "use strict";
  let ctx = null, master = null, muted = false, noiseBuf = null;

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    // Мягкий компрессор, чтобы фанфары и салют не «рвали» колонки
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const ok = () => ctx && !muted;
  const now = () => ctx.currentTime;

  function env(g, t, a, peak, dec, sus = 0, rel = 0.1, hold = 0) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    if (sus > 0) {
      g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0002), t + a + dec);
      g.gain.setValueAtTime(Math.max(sus, 0.0002), t + a + dec + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec + hold + rel);
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
  }
  function noise(t, dur, { type = "bandpass", freq = 2000, q = 0.8, gain = 0.3, attack = 0.005 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    env(g, t, attack, gain, dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random()); src.stop(t + dur + 0.1);
    return { src, f, g };
  }
  function tone(t, freq, dur, { type = "sine", gain = 0.2, attack = 0.01, sus = 0, rel = 0.15, detune = 0, filter = 0 } = {}) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    const g = ctx.createGain();
    let out = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass"; f.Q.value = 0.7;
      f.frequency.setValueAtTime(filter * 0.4, t);
      f.frequency.exponentialRampToValueAtTime(filter, t + attack + 0.05);
      f.frequency.exponentialRampToValueAtTime(filter * 0.5, t + dur);
      out = o.connect(f);
    }
    out.connect(g).connect(master);
    if (sus) env(g, t, attack, gain, 0.08, sus, rel, Math.max(0, dur - attack - 0.08));
    else env(g, t, attack, gain, dur);
    o.start(t); o.stop(t + dur + rel + 0.2);
    return o;
  }

  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Гц

  /* Медные «трубы»: несколько расстроенных пил через фильтр */
  function brass(t, midi, dur, gain = 0.09) {
    for (const det of [-8, 0, 7]) {
      tone(t, N(midi), dur, { type: "sawtooth", gain, attack: 0.03, sus: gain * 0.7, rel: 0.25, detune: det, filter: 2600 });
    }
    tone(t, N(midi - 12), dur, { type: "triangle", gain: gain * 0.9, attack: 0.03, sus: gain * 0.6, rel: 0.25 });
  }

  const sfx = {
    /** Помехи при переключении канала */
    static(dur = 0.35) {
      if (!ok()) return;
      const t = now();
      noise(t, dur, { type: "highpass", freq: 900, q: 0.3, gain: 0.16, attack: 0.002 });
      tone(t, 15600, dur * 0.8, { type: "sine", gain: 0.012 }); // «писк» кинескопа
    },
    /** Включение телевизора */
    powerOn() {
      if (!ok()) return;
      const t = now();
      const o = tone(t, 60, 0.9, { type: "sawtooth", gain: 0.05, filter: 400 });
      o.frequency.exponentialRampToValueAtTime(900, t + 0.6);
      noise(t + 0.15, 0.5, { type: "highpass", freq: 1200, gain: 0.08 });
    },
    /** Короткий «вжух» появления */
    whoosh() {
      if (!ok()) return;
      const t = now();
      const n = noise(t, 0.45, { type: "bandpass", freq: 600, q: 1.2, gain: 0.12, attack: 0.12 });
      n.f.frequency.exponentialRampToValueAtTime(3200, t + 0.4);
    },
    /** Удар печати / появление карточки */
    stamp() {
      if (!ok()) return;
      const t = now();
      const o = tone(t, 140, 0.18, { type: "sine", gain: 0.35 });
      o.frequency.exponentialRampToValueAtTime(48, t + 0.16);
      noise(t, 0.08, { type: "lowpass", freq: 1800, gain: 0.25 });
    },
    /** Барабанная дробь: dur секунд, в конце — тарелка */
    drumroll(dur = 2.6) {
      if (!ok()) return;
      const t = now();
      let x = 0, i = 0;
      while (x < dur) {
        const k = x / dur;
        const g = 0.04 + 0.16 * k * k;
        noise(t + x, 0.06, { type: "bandpass", freq: 2400 + 600 * Math.random(), q: 0.7, gain: g });
        tone(t + x, 180 + 20 * (i % 2), 0.05, { type: "triangle", gain: g * 0.5 });
        x += 0.045 - 0.012 * k;
        i++;
      }
      sfx.crash(dur);
    },
    crash(at = 0) {
      if (!ok()) return;
      const t = now() + at;
      noise(t, 1.8, { type: "highpass", freq: 4500, q: 0.2, gain: 0.32, attack: 0.002 });
      noise(t, 0.6, { type: "bandpass", freq: 800, q: 0.5, gain: 0.15, attack: 0.002 });
      const o = tone(t, 70, 0.5, { type: "sine", gain: 0.45 });
      o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
    },
    /** Торжественная фанфара (мажор, «та-та-та-тааам») */
    fanfare(big = false) {
      if (!ok()) return;
      const t = now() + 0.02;
      const seq = big
        ? [[0, 60, 0.18], [0.2, 60, 0.18], [0.4, 60, 0.18], [0.6, 67, 0.55], [1.2, 65, 0.18], [1.4, 64, 0.18], [1.6, 65, 0.18], [1.8, 72, 1.4]]
        : [[0, 60, 0.16], [0.18, 64, 0.16], [0.36, 67, 0.16], [0.56, 72, 1.1]];
      for (const [dt, n, d] of seq) brass(t + dt, n, d);
      const last = seq[seq.length - 1];
      // Аккорд-подкладка под финальную ноту
      for (const n of [64, 67]) brass(t + last[0], n + (last[1] - 72), last[2], 0.06);
      tone(t + last[0], N(last[1] - 24), last[2] + 0.3, { type: "triangle", gain: 0.2, attack: 0.02 });
    },
    /** Колокол курантов (FM-синтез) */
    bell(midi = 57, gain = 0.5, dur = 3.2) {
      if (!ok()) return;
      const t = now();
      const f = N(midi);
      const car = ctx.createOscillator(), mod = ctx.createOscillator();
      const mg = ctx.createGain(), g = ctx.createGain();
      car.frequency.value = f; mod.frequency.value = f * 1.41;
      mg.gain.setValueAtTime(f * 3, t);
      mg.gain.exponentialRampToValueAtTime(f * 0.2, t + dur);
      mod.connect(mg).connect(car.frequency);
      car.connect(g).connect(master);
      env(g, t, 0.004, gain, dur);
      car.start(t); mod.start(t); car.stop(t + dur + 0.1); mod.stop(t + dur + 0.1);
      tone(t, f * 2.76, dur * 0.4, { type: "sine", gain: gain * 0.15 });
      tone(t, f * 0.5, dur, { type: "sine", gain: gain * 0.35 });
    },
    /** Мелодия перед боем курантов (своя, не цитата) */
    chimes() {
      if (!ok()) return 0;
      const seq = [64, 62, 60, 55, 60, 62, 64, 60];
      seq.forEach((m, i) => setTimeout(() => sfx.bell(m + 12, 0.22, 1.8), i * 520));
      return seq.length * 520 + 600;
    },
    tick() {
      if (!ok()) return;
      const t = now();
      noise(t, 0.025, { type: "bandpass", freq: 3500, q: 4, gain: 0.25, attack: 0.001 });
    },
    /** Хлопок шампанского + шипение */
    pop() {
      if (!ok()) return;
      const t = now();
      const o = tone(t, 520, 0.08, { type: "sine", gain: 0.5 });
      o.frequency.exponentialRampToValueAtTime(90, t + 0.07);
      noise(t, 0.04, { type: "highpass", freq: 1500, gain: 0.4, attack: 0.001 });
      noise(t + 0.06, 1.6, { type: "highpass", freq: 6000, gain: 0.05, attack: 0.1 });
    },
    /** Выстрел салюта (с задержкой взрыва) */
    firework(delay = 0) {
      if (!ok()) return;
      const t = now() + delay;
      const n = noise(t, 0.5, { type: "bandpass", freq: 800, q: 2, gain: 0.04, attack: 0.3 });
      n.f.frequency.exponentialRampToValueAtTime(3000, t + 0.5);
      const b = noise(t + 0.55, 0.9, { type: "lowpass", freq: 700, gain: 0.35, attack: 0.002 });
      b.f.frequency.exponentialRampToValueAtTime(200, t + 1.4);
      for (let i = 0; i < 8; i++) noise(t + 0.7 + Math.random() * 0.8, 0.03, { type: "highpass", freq: 5000, gain: 0.08, attack: 0.001 });
    },
    /** «Динь» — лотерейный шар выпал */
    ding() {
      if (!ok()) return;
      const t = now();
      tone(t, N(84), 0.8, { type: "sine", gain: 0.18 });
      tone(t, N(91), 0.6, { type: "sine", gain: 0.08 });
    },
    /** Перестук шаров в лотерейном барабане */
    rattle(dur = 1.6) {
      if (!ok()) return;
      const t = now();
      for (let x = 0; x < dur; x += 0.03 + Math.random() * 0.05) {
        noise(t + x, 0.02, { type: "bandpass", freq: 1800 + Math.random() * 2500, q: 6, gain: 0.08 + Math.random() * 0.08, attack: 0.001 });
      }
    },
    /** Проектор кинохроники */
    projector(on) {
      if (!ctx) return;
      if (sfx._proj) { try { sfx._proj.src.stop(); } catch (e) {} sfx._proj = null; }
      if (!on || muted) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 1.5;
      const g = ctx.createGain(); g.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 24;
      const lg = ctx.createGain(); lg.gain.value = 0.035;
      lfo.connect(lg).connect(g.gain);
      src.connect(f).connect(g).connect(master);
      src.start(); lfo.start();
      sfx._proj = { src };
    },
  };

  window.OG.audio = {
    init, sfx,
    get muted() { return muted; },
    setMuted(v) {
      muted = !!v;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
      if (muted) sfx.projector(false);
    },
    get ctx() { return ctx; },
  };
})();
