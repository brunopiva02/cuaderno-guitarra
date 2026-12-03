/* ==========================================================================
   Motor de audio: cuerda pulsada por síntesis física (Karplus-Strong)
   - Sin archivos de audio: cualquier nota, cuerda o traste suena al instante.
   - Un único timbre: guitarra criolla (cuerdas de nylon). Fundamental clara
     y caída corta: las notas seguidas no se pisan y los intervalos se
     distinguen bien de oído.
   - Reloj de Web Audio para metrónomo y loops sin desfasajes.
   ========================================================================== */
(function () {
  const G = (window.G = window.G || {});
  let ctx = null, master = null;
  const bus = {};
  const cache = new Map();
  const live = new Set();


  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.3;
      master = ctx.createGain(); master.gain.value = 0.85;
      master.connect(comp); comp.connect(ctx.destination);

      // Resonancias de la caja + agudos suaves (nylon)
      const c1 = biquad('peaking', 98, 1.1, 5);
      const c2 = biquad('peaking', 205, 1.3, 3);
      const c3 = biquad('peaking', 2600, 0.8, -3);
      const c4 = biquad('lowpass', 4200, 0.6);
      c1.connect(c2); c2.connect(c3); c3.connect(c4); c4.connect(master);
      bus.in = c1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function biquad(type, f, q, gain) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    if (gain !== undefined) b.gain.value = gain;
    return b;
  }

  // Parámetros físicos de la cuerda de nylon
  const P_NYLON = { t60Low: 3.4, t60High: 1.0, bright: 0.32, pluckPos: 0.16, dur: 3.6, level: 0.55 };

  function render(freq) {
    const key = freq.toFixed(3);
    if (cache.has(key)) return cache.get(key);
    const p = P_NYLON;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * p.dur);
    const buf = ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);

    // Retardo total = N + 0.5 (promediador) + d (allpass fraccional) = sr/freq
    const P = sr / freq;
    const N = Math.max(2, Math.floor(P - 0.5));
    const d = P - 0.5 - N;
    const C = (1 - d) / (1 + d);

    // Tiempo de caída según registro (graves duran más)
    const t = Math.min(1, Math.max(0, Math.log2(freq / 82.4) / 3.5));
    const t60 = p.t60Low * (1 - t) + p.t60High * t;
    const rho = Math.pow(0.001, 1 / (freq * t60));

    // Excitación: ruido filtrado (brillo de la pulsación) + filtro peine (punto de ataque)
    const line = new Float32Array(N);
    let lp = 0, mx = 0;
    const raw = new Float32Array(N);
    for (let i = 0; i < N; i++) { lp += p.bright * ((Math.random() * 2 - 1) - lp); raw[i] = lp; }
    const M = Math.max(1, Math.round(N * p.pluckPos));
    for (let i = 0; i < N; i++) { line[i] = raw[i] - (i >= M ? raw[i - M] : 0) * 0.92; mx = Math.max(mx, Math.abs(line[i])); }
    for (let i = 0; i < N; i++) line[i] /= mx || 1;

    let idx = 0, prev = 0, x1 = 0, y1 = 0, dcx = 0, dcy = 0, peak = 0;
    for (let n = 0; n < len; n++) {
      const v = line[idx];
      const avg = rho * 0.5 * (v + prev);
      prev = v;
      const ap = C * avg + x1 - C * y1;
      x1 = avg; y1 = ap;
      line[idx] = ap;
      idx = idx + 1 === N ? 0 : idx + 1;
      // filtro anti-continua
      const y = v - dcx + 0.995 * dcy; dcx = v; dcy = y;
      out[n] = y;
      const a = Math.abs(y); if (a > peak) peak = a;
    }
    const g = p.level / (peak || 1);
    const fade = Math.floor(sr * 0.08);
    for (let n = 0; n < len; n++) {
      out[n] *= g;
      if (n > len - fade) out[n] *= (len - n) / fade;
    }
    cache.set(key, buf);
    return buf;
  }

  G.midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  G.now = () => ensure().currentTime;
  G.unlock = () => ensure();

  /** Toca una nota MIDI. opts: { when (seg desde ahora), vel 0-1, dur (apaga la cuerda) } */
  G.play = (midi, opts = {}) => {
    ensure();
    const src = ctx.createBufferSource();
    src.buffer = render(G.midiToFreq(midi));
    const g = ctx.createGain();
    const at = ctx.currentTime + (opts.when || 0);
    const vel = opts.vel === undefined ? 0.9 : opts.vel;
    g.gain.setValueAtTime(vel, at);
    if (opts.dur) {
      g.gain.setValueAtTime(vel, at + opts.dur);
      g.gain.exponentialRampToValueAtTime(0.0008, at + opts.dur + 0.12);
    }
    src.connect(g); g.connect(bus.in);
    src.start(at);
    src.stop(at + (opts.dur ? opts.dur + 0.15 : src.buffer.duration));
    live.add(src);
    src.onended = () => live.delete(src);
    return src;
  };
  /** Varias notas en sucesión (melódico) */
  G.seq = (midis, gap = 0.5, opts = {}) =>
    midis.forEach((m, i) => G.play(m, { ...opts, when: (opts.when || 0) + i * gap, dur: opts.dur || gap * 1.6 }));
  /** Varias notas juntas (armónico) */
  G.together = (midis, opts = {}) => midis.forEach((m) => G.play(m, { ...opts, vel: (opts.vel || 0.85) * 0.8 }));
  /** Rasgueo: dir 'down' (grave→agudo) o 'up' */
  G.strum = (midis, opts = {}) => {
    const list = opts.dir === 'up' ? [...midis].reverse().slice(0, 4) : midis;
    const spread = opts.spread || 0.026;
    list.forEach((m, i) => G.play(m, {
      when: (opts.when || 0) + i * spread,
      vel: (opts.vel || 0.8) * (opts.dir === 'up' ? 0.7 : 1),
      dur: opts.dur,
    }));
  };
  /** Click de metrónomo */
  G.click = (accent = false, when = 0) => {
    ensure();
    const at = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = accent ? 1560 : 1040;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g); g.connect(master);
    o.start(at); o.stop(at + 0.06);
  };
  G.stopAll = () => { live.forEach((s) => { try { s.stop(); } catch (e) {} }); live.clear(); };

  /**
   * Loop con reloj de audio (programación anticipada).
   * G.loop({ bpm, steps, subdiv, onStep(i, whenSec, delayMs) }) → { start, stop, setBpm, running }
   * subdiv = pasos por pulso (2 = corcheas).
   */
  G.loop = (cfg) => {
    let timer = null, nextTime = 0, step = 0;
    const api = {
      running: false,
      bpm: cfg.bpm,
      setBpm(b) { api.bpm = b; },
      start() {
        ensure();
        if (api.running) return;
        api.running = true; step = 0;
        nextTime = ctx.currentTime + 0.12;
        timer = setInterval(tick, 25);
        tick();
      },
      stop() {
        api.running = false;
        clearInterval(timer); timer = null;
        cfg.onStop && cfg.onStop();
      },
    };
    function tick() {
      const ahead = 0.12;
      while (nextTime < ctx.currentTime + ahead) {
        const when = nextTime - ctx.currentTime;
        cfg.onStep(step % cfg.steps, Math.max(0, when), Math.max(0, when * 1000));
        step++;
        nextTime += 60 / api.bpm / (cfg.subdiv || 1);
      }
    }
    return api;
  };
})();
