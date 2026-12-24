/* All sound is made in the browser with Web Audio, except the rain, which is a recording if audio/rain.mp3 is there.
   Sound.play(name, { x, far, muffled }): x is -1 (left) to 1 (right), far is 0 (here) to 1 (barely heard). */
const Sound = (() => {
  let A = null, master, beds, world, tone, rev, rain, hum, buf, volume, on = true, vol = .8, ring = 0, place = true, dread = false;
  try { const s = JSON.parse(localStorage.getItem('kcb-sound')); if (s) { on = s.on; vol = s.vol; } } catch (e) {}
  const keep = () => { try { localStorage.setItem('kcb-sound', JSON.stringify({ on, vol })); } catch (e) {} };
  function start() {
    if (A) { if (!here) listen(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; A = new X();
    buf = A.createBuffer(1, A.sampleRate * 4, A.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const out = A.createGain(); out.gain.value = on && here ? vol : 0; out.connect(A.destination); volume = out.gain;
    const limit = A.createDynamicsCompressor(); limit.threshold.value = -10; limit.connect(out); master = A.createGain(); master.connect(limit);   // effects
    beds = A.createGain(); beds.gain.value = 0; beds.gain.setTargetAtTime(1, A.currentTime, .6); beds.connect(out);                              // rain and house hum: past the limiter, so no effect can duck them
    tone = A.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 900; tone.connect(master); world = A.createGain(); world.connect(tone);
    const ir = A.createBuffer(2, A.sampleRate * 1.1, A.sampleRate); for (let c = 0; c < 2; c++) { const r = ir.getChannelData(c); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 5; } rev = A.createConvolver(); rev.buffer = ir; const wet = A.createGain(); wet.gain.value = .35; rev.connect(wet); wet.connect(world);
    // One rainfall from start to end. Nothing in the game may touch it: not turns, orders, floors or effects.
    rain = A.createGain(); rain.gain.value = .5; rain.connect(beds); pour(); hum = loop('lowpass', 110, .7, .14);
    for (const f of [41, 61.7]) { const o = A.createOscillator(), g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); o.frequency.value = f; g.gain.value = .035; l.frequency.value = .07 + f / 900; lg.gain.value = .025; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(beds); o.start(); l.start(); }
    setInterval(idle, 4000); if (!here) A.suspend();
  }
  // Sound only while the game has the player's attention: not in another tab, nor behind another window. It fades out, then the
  // clock stops, so the rain carries on later from the very drop it stopped at.
  const attention = () => !document.hidden && document.hasFocus(); let here = attention(), pause = 0;
  const level = s => volume.setTargetAtTime(on && here ? vol : 0, A.currentTime, s);
  function listen() { const now = attention(); if (now === here && !(now && A && A.state === 'suspended')) return; here = now; clearTimeout(pause); if (!A) return;
    if (here) A.resume().then(() => level(.15)); else { level(.06); pause = setTimeout(() => A.suspend(), 350); } }
  for (const e of ['focus', 'blur', 'pageshow']) addEventListener(e, () => setTimeout(listen)); document.addEventListener('visibilitychange', listen);
  // The recording in audio/rain.mp3: one minute that joins up with itself, with a spare second each side of the loop.
  // Without the file (or when the page is opened straight from disk, where it can't be read), the rain is generated.
  const file = location.protocol === 'file:' ? Promise.resolve(null) : fetch('game/audio/rain.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  async function pour() {
    try { const b = await A.decodeAudioData(await file), s = A.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = 60.5; s.connect(rain); s.start(0, .5 + Math.random() * 50); return; } catch (e) {}
    rain.gain.value = .1; for (const [f, q, v, side, len] of [[2600, .4, 1, -.6, 7.3], [3100, .4, 1, .6, 8.9], [700, .5, .55, 0, 5.7]]) shower(f, q, v, side, len);
  }
  // Rain layers loop at different lengths, so the pattern never lines up and repeats
  function shower(f, q, v, side, len) { const n = Math.floor(A.sampleRate * len), nb = A.createBuffer(1, n, A.sampleRate), d = nb.getChannelData(0), s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), p = A.createStereoPanner(); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; p.pan.value = side; s.connect(b); b.connect(g); g.connect(p); p.connect(rain); s.start(); }
  function loop(type, f, q, v) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(beds); s.start(); return g; }
  const chain = o => { const p = A.createStereoPanner(), f = A.createBiquadFilter(), g = A.createGain(); p.pan.value = Math.max(-1, Math.min(1, o.x || 0)) * .8; f.type = 'lowpass'; f.frequency.value = o.muffled ? 420 : 14000 - 11000 * (o.far || 0); g.gain.value = (o.v || 1) * (1 - .8 * (o.far || 0)); f.connect(g); g.connect(p); p.connect(o.dry ? master : world); if (!o.dry) p.connect(rev); return f; };
  function burst(out, t, len, type, f, q, v, f2) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 3); s.stop(t + len); }
  function beep(out, t, len, f, v, type = 'sine', f2) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len); }
  // A voice without words: a buzzing tone shaped by two moving resonances
  function voice(out, t, beats, pitch, v, loud) { for (let i = 0; i < beats; i++) { const len = .1 + Math.random() * .1, o = A.createOscillator(), g = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * (1.05 + Math.random() * .2), t); o.frequency.linearRampToValueAtTime(pitch * (loud ? .85 : .95), t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + len); for (const [f, q] of [[400 + Math.random() * 400, 5], [1100 + Math.random() * 900, 7]]) { const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b); b.connect(g); } g.connect(out); o.start(t); o.stop(t + len + .02); t += len + .02 + Math.random() * .05; } }
  const MAKE = {
    step: (o, t) => { burst(o, t, .07, 'lowpass', 260, 1, .5); burst(o, t + .02, .03, 'bandpass', 1800, 2, .05); },
    creak: (o, t) => { for (let i = 0; i < 9; i++) beep(o, t + i * .045 + Math.random() * .02, .05, 190 + i * 22 + Math.random() * 30, .07, 'sawtooth'); burst(o, t + .45, .06, 'lowpass', 500, 1, .4); },
    kick: (o, t) => { beep(o, t, .25, 120, 1, 'sine', 38); burst(o, t, .16, 'lowpass', 1400, 1, 1); burst(o, t + .05, .3, 'bandpass', 2600, 1, .3); }, latch: (o, t) => { for (let i = 0; i < 4; i++) burst(o, t + i * .13 + Math.random() * .05, .025, 'bandpass', 3800, 6, .4); },
    rifle: (o, t) => { burst(o, t, .32, 'lowpass', 5200, .7, 2, 300); beep(o, t, .13, 190, 1.2, 'triangle', 45); }, smg: (o, t) => { burst(o, t, .17, 'lowpass', 4200, .7, 1.4, 500); beep(o, t, .08, 230, .7, 'triangle', 70); }, pistol: (o, t) => { burst(o, t, .22, 'lowpass', 4600, .7, 1.5, 400); beep(o, t, .09, 260, .8, 'triangle', 60); }, shotgun: (o, t) => { burst(o, t, .5, 'lowpass', 3000, .7, 2.2, 160); beep(o, t, .22, 120, 1.5, 'triangle', 34); },
    flash: (o, t) => { burst(o, t, .7, 'lowpass', 9000, .5, 2.6, 200); beep(o, t, .3, 140, 1.6, 'triangle', 30); deafen(2.6); }, blast: (o, t) => { burst(o, t, 1.3, 'lowpass', 2600, .5, 3, 60); beep(o, t, .7, 80, 2, 'sine', 24); deafen(1.8); },
    pin: (o, t) => { beep(o, t, .06, 3100, .12); beep(o, t + .09, .1, 2300, .1); }, body: (o, t) => { beep(o, t, .2, 85, .9, 'sine', 40); burst(o, t + .03, .15, 'lowpass', 500, 1, .6); }, cuff: (o, t) => { for (let i = 0; i < 7; i++) burst(o, t + i * .03, .018, 'bandpass', 4600, 5, .5); },
    knock: (o, t) => { for (let i = 0; i < 3; i++) { beep(o, t + i * .19, .07, 190, .7, 'sine', 120); burst(o, t + i * .19, .04, 'lowpass', 1200, 1, .5); } }, shout: (o, t) => voice(o, t, 4, 150, 1.3, true), murmur: (o, t) => voice(o, t, 5 + Math.random() * 5 | 0, 105 + Math.random() * 40, .5), cry: (o, t) => voice(o, t, 3, 290, .8, true),
    radio: (o, t) => { beep(o, t, .045, 1250, .09, 'square'); beep(o, t + .07, .06, 940, .07, 'square'); }, tick: (o, t) => beep(o, t, .04, 900, .06, 'triangle'),
    go: (o, t) => { beep(o, t, .05, 520, .1); beep(o, t + .07, .08, 780, .1); }, stop: (o, t) => beep(o, t, .09, 520, .08), heart: (o, t) => { beep(o, t, .14, 62, .9, 'sine', 40); beep(o, t + .22, .16, 55, .6, 'sine', 36); }, thunder: (o, t) => burst(o, t, 3.6, 'lowpass', 190, .6, .9, 50),
    good: (o, t) => { for (const [i, f] of [196, 247, 294].entries()) beep(o, t + i * .12, 1.4, f, .12); }, bad: (o, t) => { for (const [i, f] of [147, 139, 110].entries()) beep(o, t + i * .25, 1.8, f, .16, 'triangle'); } };
  function play(name, o = {}) { if (!A || !on || !here || !MAKE[name]) return; MAKE[name](chain(o), A.currentTime + .005); }
  function deafen(s) { if (A.currentTime < ring) return; ring = A.currentTime + s; tone.frequency.cancelScheduledValues(A.currentTime); tone.frequency.setTargetAtTime(280, A.currentTime + .15, .05); tone.frequency.setTargetAtTime(live ? 15000 : 900, A.currentTime + s * .6, .5); beep(master, A.currentTime + .1, s, 4300, .05); }
  // Time stopped: the world sounds far away. Running: it snaps back.
  let live = false, beat = 0;
  function time(run) { live = run; if (!A) return; tone.frequency.cancelScheduledValues(A.currentTime); tone.frequency.setTargetAtTime(run ? 15000 : 900, A.currentTime, run ? .06 : .35); }
  function scene(outside, threat) { place = outside; dread = threat; }
  function idle() { if (!here || !on) return; beat++; if (dread) play('heart', { dry: true, v: .5 }); if (beat % 9 === 0 && Math.random() < .6) play('thunder', { dry: true, v: place ? .5 : .25, x: Math.random() * 2 - 1 }); if (!place && beat % 5 === 0) play('creak', { muffled: true, far: .75, x: Math.random() * 2 - 1, v: .5 }); }
  return { start, play, time, scene, get on() { return on; }, get vol() { return vol; }, toggle() { on = !on; keep(); if (A) level(.05); return on; }, volume(v) { vol = v; on = v > 0; keep(); if (A) level(.05); } };
})();
