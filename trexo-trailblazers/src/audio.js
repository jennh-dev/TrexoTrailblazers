// Trexo Trailblazers: all sound is made live with Web Audio (no sound files, no licensed or copyrighted music).
// Buses: master -> { music, effects (sound effects + ambience) }. Audio only starts after a tap or key press (autoplay rules).
export function createAudio(getS) {
  const AU = { ctx: null, master: null, music: null, fx: null, noise: null, voices: 0 };
  const MAX_VOICES = 48; const last = {};
  function init() {
    try {
      if (!AU.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        AU.ctx = new C();
        AU.master = AU.ctx.createGain(); AU.master.connect(AU.ctx.destination);
        AU.music = AU.ctx.createGain(); AU.music.connect(AU.master);
        AU.fx = AU.ctx.createGain(); AU.fx.connect(AU.master);
        const len = AU.ctx.sampleRate * 2, b = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        AU.noise = b; ambienceInit();
      }
      volumes();
      if (AU.ctx.state !== 'running') AU.ctx.resume();
    } catch (e) {}
  }
  function volumes() {
    if (!AU.ctx) return; const S = getS(), t = AU.ctx.currentTime;
    AU.master.gain.setTargetAtTime(S.muted ? 0 : (S.volMaster ?? 0.9), t, 0.05);
    AU.music.gain.setTargetAtTime((S.volMusic ?? 0.5) * 0.55, t, 0.05);
    AU.fx.gain.setTargetAtTime(S.volFx ?? 0.9, t, 0.05);
  }
  const ok = v => AU.ctx && AU.ctx.state === 'running' && !getS().muted && v > 0.01 && AU.voices < MAX_VOICES;
  const track = (node, end) => { AU.voices++; node.onended = () => { AU.voices--; }; };
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function burst(vol, { dt = 0, dur = 0.1, type = 'bandpass', f = 1000, q = 1, a = 0.004, f2, bus } = {}) {
    if (!ok(vol)) return; const t = AU.ctx.currentTime + dt;
    const s = AU.ctx.createBufferSource(); s.buffer = AU.noise;
    const fl = AU.ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
    const g = AU.ctx.createGain(); s.connect(fl).connect(g).connect(bus || AU.fx); env(g, t, a, vol, dur);
    s.start(t, Math.random() * 1.5); s.stop(t + a + dur + 0.05); track(s);
  }
  function tone(vol, { dt = 0, f = 440, f2, dur = 0.3, type = 'sine', a = 0.01, lp, bus, at } = {}) {
    if (!ok(vol)) return; const t = at ?? AU.ctx.currentTime + dt;
    const o = AU.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
    const g = AU.ctx.createGain(); let n = o;
    if (lp) { const fl = AU.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g).connect(bus || AU.fx); env(g, t, a, vol, dur); o.start(t); o.stop(t + a + dur + 0.05); track(o);
  }
  function voice(vol, { dt = 0, f = 220, f2, dur = 0.12, formants = [800, 1200] } = {}) { // a short "ha"/"quack"/"yay" syllable
    if (!ok(vol)) return; const t = AU.ctx.currentTime + dt;
    const o = AU.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = AU.ctx.createGain(); g.connect(AU.fx); env(g, t, 0.015, vol, dur);
    for (const ff of formants) { const fl = AU.ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = ff; fl.Q.value = 5; o.connect(fl).connect(g); }
    o.start(t); o.stop(t + dur + 0.1); track(o);
  }
  // minimum gap (seconds) between repeats of the same sound, so nothing piles up
  const GAP = { alert: 1.5, clap: 0.02, quack: 0.35, splash: 0.12, water: 0.06, pop: 0.04, cheer: 0.6, laugh: 0.5, star: 0.08, whistle: 1.2, horn: 1.5, fanfare: 0.8, whoosh: 0.8, step: 0.12, firework: 0.08, boom: 0.15, coin: 0.06 };
  const raw = {
    chug: v => { burst(v * 0.9, { dur: 0.13, f: 520, q: 0.8 }); burst(v * 0.3, { dur: 0.05, type: 'highpass', f: 3000 }); },
    whistle: v => { tone(v * 0.22, { f: 840, f2: 880, dur: 1.0, a: 0.06 }); tone(v * 0.16, { f: 1060, f2: 1110, dur: 1.0, a: 0.06 }); },
    bell: v => { tone(v * 0.25, { f: 1320, dur: 0.6, type: 'triangle' }); tone(v * 0.12, { f: 1980, dur: 0.4 }); },
    whoosh: v => burst(v * 0.8, { dur: 1.3, f: 300, f2: 1600, q: 0.7, a: 0.5 }),
    hum: v => tone(v * 0.08, { f: 110, f2: 140, dur: 0.6, type: 'sawtooth', lp: 400, a: 0.2 }),
    chime: v => { tone(v * 0.25, { f: 659, dur: 0.45 }); tone(v * 0.25, { f: 523, dur: 0.6, dt: 0.38 }); },
    horn: v => { tone(v * 0.3, { f: 98, dur: 1.4, type: 'sawtooth', lp: 520, a: 0.08 }); tone(v * 0.22, { f: 147, dur: 1.4, type: 'sawtooth', lp: 520, a: 0.08 }); },
    splash: v => burst(v * 0.7, { dur: 0.28, type: 'lowpass', f: 1300 }),
    shutter: v => { burst(v, { dur: 0.03, type: 'highpass', f: 2500 }); burst(v * 0.8, { dt: 0.07, dur: 0.05, type: 'highpass', f: 1800 }); },
    quack: v => { voice(v * 0.5, { f: 480, f2: 360, dur: 0.13, formants: [900, 1400] }); voice(v * 0.45, { dt: 0.2, f: 470, f2: 340, dur: 0.12, formants: [900, 1400] }); },
    clap: v => burst(v * (0.5 + Math.random() * 0.5), { dur: 0.035 + Math.random() * 0.02, f: 1500 + Math.random() * 1200, q: 1.4 }),
    cheer: v => { burst(v * 0.45, { dur: 1.4, f: 850, f2: 1000, q: 2, a: 0.35 }); burst(v * 0.3, { dur: 1.3, f: 2300, q: 3, a: 0.35 }); },
    kidsCheer: v => { for (let i = 0; i < 4; i++) voice(v * 0.22, { dt: Math.random() * 0.25, f: 380 + Math.random() * 160, f2: 520 + Math.random() * 200, dur: 0.35, formants: [1000, 2400] }); },
    laugh: v => { const f0 = 200 + Math.random() * 140, d = Math.random() * 0.3; for (let i = 0; i < 5; i++) voice(v * 0.32, { dt: d + i * 0.14, f: f0 * (1 - i * 0.05), f2: f0 * (0.9 - i * 0.05), dur: 0.09, formants: [780, 1180] }); },
    hello: v => voice(v * 0.3, { f: 260 + Math.random() * 120, f2: 330 + Math.random() * 120, dur: 0.22, formants: [700, 1600] }),
    fanfare: v => { [523, 659, 784].forEach((f, i) => tone(v * 0.16, { f, dur: 0.22, type: 'sawtooth', lp: 2400, dt: i * 0.13 })); tone(v * 0.2, { f: 1047, dur: 0.9, type: 'sawtooth', lp: 2400, dt: 0.42 }); tone(v * 0.12, { f: 784, dur: 0.9, type: 'sawtooth', lp: 2400, dt: 0.42 }); },
    musicNote: (v, f) => { tone(v * 0.16, { f, dur: 0.55, a: 0.005 }); tone(v * 0.05, { f: f * 2, dur: 0.3, a: 0.005 }); },
    water: v => burst(v * 0.35, { dur: 0.3, type: 'lowpass', f: 1500 + Math.random() * 900 }),
    pop: v => burst(v * 0.8, { dur: 0.02, f: 1800 + Math.random() * 900, q: 5 }),
    jingle: v => [1047, 1319, 1568].forEach((f, i) => tone(v * 0.18, { f, dur: 0.3, type: 'triangle', dt: i * 0.12 })),
    fizz: v => burst(v * 0.5, { dur: 0.8, type: 'highpass', f: 4500 }),
    squeak: v => tone(v * 0.15, { f: 600, f2: 950, dur: 0.18, type: 'triangle' }),
    star: v => [988, 1319, 1976].forEach((f, i) => tone(v * 0.15, { f, dur: 0.25, type: 'triangle', dt: i * 0.07 })),
    coin: v => { tone(v * 0.14, { f: 1568, dur: 0.08, type: 'square', lp: 4000 }); tone(v * 0.14, { f: 2093, dur: 0.25, type: 'square', lp: 4000, dt: 0.07 }); },
    reward: v => [784, 988, 1175, 1568].forEach((f, i) => tone(v * 0.14, { f, dur: 0.35, type: 'triangle', dt: i * 0.09 })),
    step: v => burst(v * 0.22, { dur: 0.05, type: 'lowpass', f: 380 + Math.random() * 120 }),
    tick: v => tone(v * 0.12, { f: 1200, dur: 0.05, type: 'square', lp: 3000 }),
    launch: v => burst(v * 0.35, { dur: 0.9, f: 500, f2: 2600, q: 1.5, a: 0.05 }),
    boom: v => { burst(v * 0.9, { dur: 0.9, type: 'lowpass', f: 300, f2: 80, a: 0.005 }); burst(v * 0.3, { dur: 0.6, type: 'highpass', f: 3000, dt: 0.05 }); },
    crackle: v => { for (let i = 0; i < 8; i++) burst(v * 0.25, { dt: 0.25 + Math.random() * 0.6, dur: 0.02, type: 'highpass', f: 4000 }); },
    click: v => tone(v * 0.12, { f: 900, dur: 0.04, type: 'triangle' }),
    alert: v => { tone(v * 0.16, { f: 880, dur: 0.16, type: 'square', lp: 2200 }); tone(v * 0.16, { f: 660, dur: 0.22, type: 'square', lp: 2200, dt: 0.2 }); },
    crumb: v => burst(v * 0.4, { dur: 0.06, type: 'bandpass', f: 2600, q: 3 })
  };
  const SFX = {};
  for (const [k, fn] of Object.entries(raw)) SFX[k] = (v = 1, ...rest) => {
    if (!AU.ctx) return; const now = AU.ctx.currentTime;
    if (GAP[k] && last[k] && now - last[k] < GAP[k]) return; last[k] = now; fn(v, ...rest);
  };

  // ---------- ambience: continuous loops whose level follows where the player is ----------
  const amb = {};
  function loop(type, f, q) {
    const s = AU.ctx.createBufferSource(); s.buffer = AU.noise; s.loop = true;
    const fl = AU.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = AU.ctx.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(AU.fx); s.start(); return { g, fl };
  }
  function ambienceInit() { amb.crowd = loop('bandpass', 520, 0.9); amb.water = loop('lowpass', 900, 0.7); amb.wind = loop('lowpass', 300, 0.5); }
  let birdT = 2;
  function ambience(dt, { crowd = 0, water = 0, day = true, quiet = false }) {
    if (!AU.ctx || AU.ctx.state !== 'running') return; const t = AU.ctx.currentTime, k = quiet ? 0.3 : 1;
    amb.crowd.g.gain.setTargetAtTime(0.05 * crowd * k, t, 0.4);
    amb.water.g.gain.setTargetAtTime(0.08 * water * k, t, 0.4);
    amb.wind.g.gain.setTargetAtTime(0.018 * k, t, 1);
    amb.crowd.fl.frequency.setTargetAtTime(480 + Math.sin(t * 0.7) * 90, t, 0.3);
    birdT -= dt; if (birdT <= 0) { birdT = 2 + Math.random() * 5; if (day && !quiet) { const f = 2200 + Math.random() * 1400; for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(0.03, { f, f2: f * 1.25, dur: 0.07, dt: i * 0.11, type: 'sine' }); } else if (!day) tone(0.02, { f: 4200, dur: 0.04, type: 'sine' }); }
  }

  // ---------- original background music: a small sequencer, written for this game ----------
  // F major, 104 bpm. Chords I - vi - IV - V with a simple bouncy melody. 'celebrate' plays faster and brighter.
  const CH = [[65.41 * 2.67, [0, 4, 7]], [65.41 * 2.67 * 1.68, [0, 3, 7]], [65.41 * 2.67 * 1.335, [0, 4, 7]], [65.41 * 2.67 * 1.5, [0, 4, 7]]]; // F, Dm, Bb, C (roots)
  const MEL = [[0, 7, 9, 7, 4, -1, 2, 4], [2, 4, 5, 4, 2, 0, -1, 0], [5, 4, 2, 4, 5, 7, 9, 7], [4, 2, 0, 2, 4, -1, 7, -1]];
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
  const mu = { on: false, style: 'park', next: 0, step: 0 };
  const semi = (f, n) => f * Math.pow(2, n / 12);
  function music(style) { mu.style = style; if (style && !mu.on) { mu.on = true; if (AU.ctx) mu.next = AU.ctx.currentTime + 0.1; mu.step = 0; } if (!style) mu.on = false; }
  function musicTick() {
    if (!mu.on || !AU.ctx || AU.ctx.state !== 'running' || getS().muted || (getS().volMusic ?? 0.5) < 0.01) { if (AU.ctx) mu.next = Math.max(mu.next, AU.ctx.currentTime); return; }
    const fast = mu.style === 'celebrate', night = mu.style === 'night', beat = 60 / (fast ? 132 : night ? 88 : 104) / 2;
    while (mu.next < AU.ctx.currentTime + 0.25) {
      const s = mu.step, bar = Math.floor(s / 8) % 4, i = s % 8, at = mu.next; const [root, triad] = CH[bar];
      if (i % 4 === 0) tone(0.11, { at, f: root / 2, dur: beat * 3, type: 'triangle', lp: 600, bus: AU.music });
      if (i % 2 === 1 && !night) triad.forEach(n => tone(0.035, { at, f: semi(root, n), dur: beat * 0.8, type: 'triangle', lp: 1800, bus: AU.music }));
      if (night && i === 0) triad.forEach(n => tone(0.03, { at, f: semi(root, n), dur: beat * 7, type: 'sine', a: 0.3, bus: AU.music }));
      const m = MEL[bar][i]; if (m >= 0 && (!night || i % 2 === 0)) tone(fast ? 0.07 : 0.055, { at, f: semi(349.23, SCALE[m]), dur: beat * (night ? 1.6 : 0.9), type: night ? 'sine' : 'square', lp: night ? 1500 : 2200, bus: AU.music });
      if (fast && i % 2 === 0) burst(0.05, { dt: at - AU.ctx.currentTime, dur: 0.03, type: 'highpass', f: 6000, bus: AU.music });
      mu.step++; mu.next += beat;
    }
  }
  return { AU, init, volumes, SFX, burst, tone, voice, ambience, music, musicTick, get musicStyle() { return mu.on ? mu.style : null; } };
}
