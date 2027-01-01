// Töne für Glücksrad und Szenen. Alles wird live erzeugt, es gibt keine Audiodateien (klein, offline, keine fremden Rechte).
let audio = null;
let bus = null;    // Töne der laufenden Szenen, damit sie sich zusammen ausblenden lassen
let sleep = 0;

/** Muss direkt beim Tippen aufgerufen werden, sonst bleibt iOS stumm */
export function soundOn() {
  clearTimeout(sleep);
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // laufende Musik nicht unterbrechen, Stummschalter beachten
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
  } catch { audio = null; }
}
export const soundOff = () => { audio?.suspend().catch(() => {}); };

/** Laufende Szenen-Töne kurz ausblenden, z. B. wenn die Rangliste geschlossen wird */
export function hush() {
  if (!bus) return;
  const old = bus;
  bus = null;
  old.gain.setTargetAtTime(0, audio.currentTime, 0.03);
  clearTimeout(sleep);
  sleep = setTimeout(() => { old.disconnect(); soundOff(); }, 200);
}

export function tickSound() {
  if (audio?.state === 'running') instruments(audio, audio.destination, audio.currentTime).tone(0, 1300, 0.04, { to: 520, type: 'triangle', vol: 0.09, attack: 0.001 });
}

/** Laut genug für Handylautsprecher, Spitzen werden abgefangen */
export function mixer(ctx) {
  const gain = ctx.createGain();
  gain.gain.value = 2.2;
  const limit = ctx.createDynamicsCompressor();
  Object.entries({ threshold: -14, knee: 8, ratio: 12, attack: 0.002, release: 0.15 }).forEach(([k, v]) => { limit[k].value = v; });
  gain.connect(limit).connect(ctx.destination);
  return gain;
}

export function sceneSound(kind) {
  if (audio?.state !== 'running') return;
  if (!bus) {
    bus = mixer(audio);
  }
  compose(kind, audio, bus, audio.currentTime + 0.02);
}

let hiss = null; // eine Sekunde Rauschen, wird wiederverwendet
function instruments(ctx, out, start) {
  const envelope = (at, length, vol, attack) => {
    const g = ctx.createGain();
    const t = start + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, length / 2));
    if (attack > 0.004) g.gain.exponentialRampToValueAtTime(vol * 0.7, t + length * 0.65); // gehalten; Anschläge klingen sofort aus
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(out);
    return g;
  };
  const run = (node, at, length) => { node.start(start + at); node.stop(start + at + length + 0.02); };
  /** Ton ab at Sekunden; to = gleitet zu dieser Höhe, wobble = Vibrato in Hz Auslenkung */
  const tone = (at, from, length, { to = from, type = 'sine', vol = 0.2, attack = 0.008, wobble = 0, rate = 6, cut = 0 } = {}) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start + at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, start + at + length);
    if (wobble) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = rate;
      depth.gain.value = wobble;
      lfo.connect(depth).connect(osc.frequency);
      run(lfo, at, length);
    }
    let last = osc;
    if (cut) { // dumpfer, damit Säge und Rechteck nicht schnarren
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cut;
      last = osc.connect(f);
    }
    last.connect(envelope(at, length, vol, attack));
    run(osc, at, length);
  };
  /** Rauschen: Wind, Regen, Zischen, Aufprall */
  const noise = (at, length, { from = 1000, to = from, q = 1, vol = 0.2, attack = 0.005, type = 'bandpass' } = {}) => {
    if (!hiss) {
      hiss = new AudioBuffer({ length: 44100, sampleRate: 44100 });
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = hiss;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, start + at);
    if (to !== from) f.frequency.exponentialRampToValueAtTime(to, start + at + length);
    src.connect(f).connect(envelope(at, length, vol, attack));
    run(src, at, length);
  };
  const melody = (at, step, notes, length, options) => notes.forEach((n, i) => { if (n) tone(at + i * step, n, length, options); });
  const chime = (at) => melody(at, 0.06, [1568, 2093, 2637, 3136], 0.4, { vol: 0.07 });
  const thump = (at, vol = 0.5) => {
    tone(at, 240, 0.28, { to: 55, type: 'triangle', vol, attack: 0.002 });
    noise(at, 0.12, { from: 900, to: 200, q: 0.5, vol: vol * 0.8, attack: 0.001 });
  };
  const bell = (at, f, vol = 0.16) => [[1, 1], [2.01, 0.5], [2.99, 0.3], [4.2, 0.15]].forEach(([m, v]) => tone(at, f * m, 1.1 / m ** 0.4, { vol: vol * v, attack: 0.002 }));
  return { tone, noise, melody, chime, thump, bell };
}

const C4 = 262, D4 = 294, E4 = 330, F4 = 349, G4 = 392, C5 = 523, E5 = 659, G5 = 784, C6 = 1047;
const BRASS = { type: 'sawtooth', cut: 1800, vol: 0.14, attack: 0.02 };
const fall = ({ tone }, end) => tone(0.05, 1500, end - 0.05, { to: 420, vol: 0.1, attack: 0.1 });

// Zeiten in Sekunden, passend zu den Bewegungen in scenes.js; nach 4,4 s ist alles still
const SOUNDS = {
  // Brille pfeift herunter, lässige Basslinie
  minus(s) {
    fall(s, 0.9);
    s.tone(0.92, 300, 0.12, { to: 700, vol: 0.25 });
    for (const t of [0.95, 2.2, 3.3]) s.chime(t);
    s.melody(1.4, 0.2, [C4, 0, C4, 311, 0, F4, 0, 370, F4, 311, 0, C4], 0.24, { type: 'triangle', vol: 0.24 });
  },
  // Klirrendes Eis und Wind
  zero(s) {
    s.noise(0, 4, { from: 500, to: 1100, q: 3, vol: 0.16, attack: 1.4 });
    [2093, 2489, 3136, 2794, 3520, 2349, 3136, 2637, 3729, 2093, 2794, 3136].forEach((f, i) => s.tone(0.4 + i * 0.26, f, 0.6, { vol: 0.13, attack: 0.002 }));
    s.noise(0.9, 0.25, { from: 5000, q: 2, vol: 0.14 });
  },
  // Stempel knallt, danach die traurige Posaune
  malus(s) {
    s.noise(0.3, 0.7, { from: 300, to: 2500, vol: 0.2, attack: 0.6 });
    s.thump(1.01, 0.6);
    [311, 294, 277].forEach((f, i) => s.tone(1.6 + i * 0.42, f, 0.38, { ...BRASS, to: f * 0.97, vol: 0.2 }));
    s.tone(2.86, 262, 1.4, { ...BRASS, to: 220, vol: 0.22, wobble: 9, rate: 5.5 });
  },
  // Tatütata
  danger(s) {
    for (let i = 0; i < 12; i++) s.tone(0.05 + i * 0.36, i % 2 ? 440 : 587, 0.36, { type: 'square', cut: 1500, vol: 0.09, attack: 0.03 });
  },
  // Triebwerk grummelt, Rakete zischt davon
  up(s) {
    s.noise(0.5, 2.2, { from: 180, to: 500, q: 0.7, vol: 0.4, attack: 0.8 });
    [0.7, 1.2, 1.7].forEach((t) => s.tone(t, 660, 0.14, { vol: 0.14 }));
    s.noise(2.5, 1.3, { from: 500, to: 5000, q: 0.8, vol: 0.45, attack: 0.5 });
    s.tone(2.5, 200, 1.1, { to: 1800, type: 'triangle', vol: 0.13, attack: 0.2 });
    s.chime(3.5);
  },
  // Krone landet mit Tusch
  ahead(s) {
    fall(s, 0.62);
    s.thump(0.64, 0.25);
    [C4, E4, G4].forEach((f) => { s.tone(0.8, f, 0.16, BRASS); s.tone(1.02, f * 1.335, 1, { ...BRASS, wobble: 3 }); });
    for (const t of [2.1, 3.3]) s.chime(t);
  },
  // Karten prasseln, die Töne purzeln mit
  big(s) {
    for (let i = 0; i < 18; i++) {
      s.noise(0.35 + i * 0.145, 0.07, { from: 2600 - i * 70, q: 1.5, vol: 0.35, attack: 0.001 });
      s.tone(0.35 + i * 0.145, 900 * 0.93 ** i, 0.12, { type: 'triangle', vol: 0.1 });
    }
    s.thump(3.1, 0.45);
    s.tone(3.35, 190, 0.7, { to: 110, type: 'sawtooth', cut: 900, vol: 0.2 });
  },
  // Feierabendglocke
  closed(s) { for (let i = 0; i < 5; i++) s.bell(0.75 + i * 0.62, i % 2 ? G5 : 988); },
  // Die Feder schaukelt: sanftes Auf und Ab
  low(s) {
    [[700, 1050], [980, 620], [590, 880], [820, 520], [490, 740]].forEach(([a, b], i) => s.tone(0.05 + i * 0.86, a, 0.84, { to: b, vol: 0.13, attack: 0.25, wobble: 8 }));
  },
  // Ausgerutscht: Pfiff hoch, Pfiff runter, Plumps, Vögelchen
  down(s) {
    s.noise(0.2, 0.9, { from: 1800, to: 700, q: 2, vol: 0.14, attack: 0.3 });
    s.tone(1.43, 400, 0.45, { to: 1700, vol: 0.18 });
    s.tone(1.89, 1700, 0.45, { to: 300, vol: 0.18 });
    s.thump(2.35, 0.55);
    s.tone(2.4, 160, 0.5, { to: 330, type: 'triangle', vol: 0.22, wobble: 50, rate: 14 });
    for (let i = 0; i < 6; i++) s.tone(2.8 + i * 0.25, i % 2 ? 2500 : 2900, 0.1, { to: i % 2 ? 3300 : 2300, vol: 0.08 });
  },
  // Galopp
  tie(s) {
    for (let i = 0; i < 11; i++) {
      [0, 0.1, 0.2].forEach((d, k) => {
        s.tone(0.1 + i * 0.37 + d, k === 2 ? 620 : 820, 0.06, { to: 300, type: 'triangle', vol: k === 2 ? 0.34 : 0.22, attack: 0.001 });
        s.noise(0.1 + i * 0.37 + d, 0.04, { from: 1500, q: 2, vol: 0.2, attack: 0.001 });
      });
    }
  },
  // Krone landet, kleiner Tusch
  first(s) {
    fall(s, 0.62);
    s.chime(0.7);
    s.melody(1.1, 0.16, [G4, C5, E5, 0, C5, E5], 0.3, { type: 'triangle', vol: 0.2 });
    s.tone(2.06, G5, 0.9, { type: 'triangle', vol: 0.2, wobble: 5 });
  },
  // Die Schnecke zieht schmatzend vorbei, dazu eine gemütliche Tuba
  last(s) {
    [C4, G4 / 2, C4, G4 / 2, D4, G4 / 2, C4].forEach((f, i) => s.tone(0.1 + i * 0.58, f / 1.5, 0.4, { ...BRASS, cut: 900, vol: 0.28 }));
    for (let i = 0; i < 6; i++) s.tone(0.4 + i * 0.58, 260, 0.14, { to: 520, vol: 0.12 });
  },
  // Auf Zehenspitzen
  middle(s) {
    s.melody(0.5, 0.3, [E4, 0, G4, 0, 370, 0, 311, 0, E4, E4, G4], 0.16, { type: 'triangle', vol: 0.3, attack: 0.003 });
    s.tone(0.35, 300, 0.12, { to: 800, vol: 0.18 });
    s.tone(4.1, 800, 0.14, { to: 300, vol: 0.18 });
  },
  // Fanfare und Tanzmusik
  won(s) {
    s.melody(0.1, 0.16, [G4, G4, G4], 0.14, BRASS);
    [C4, E4, G4, C5].forEach((f) => s.tone(0.6, f, 0.8, { ...BRASS, vol: 0.1, wobble: 2 }));
    s.melody(1.5, 0.19, [C5, E5, G5, E5, F4 * 2, D4 * 2, G5, 0, C5, E5, G5, C6], 0.22, { type: 'triangle', vol: 0.2 });
    for (let i = 0; i < 6; i++) { s.thump(1.5 + i * 0.38, 0.3); s.noise(1.69 + i * 0.38, 0.06, { from: 6000, vol: 0.14 }); }
    [C5, E5, G5, C6].forEach((f) => s.tone(3.78, f, 0.6, { type: 'triangle', vol: 0.09 }));
  },
  // Regen, dann geht die Sonne auf
  lost(s) {
    s.noise(0.5, 2.3, { from: 3200, q: 0.4, vol: 0.12, attack: 0.5 });
    s.melody(0.7, 0.5, [G4, 370, F4, E4], 0.5, { type: 'triangle', vol: 0.18, wobble: 4 });
    s.melody(3, 0.1, [C5, E5, G5, C6, 1319], 0.6, { vol: 0.13 });
    s.chime(3.5);
  },
};
export const KINDS = Object.keys(SOUNDS);

/** Töne einer Szene auf einen Ausgang legen (auch zum Prüfen mit OfflineAudioContext) */
export function compose(kind, ctx, out, start = 0) {
  SOUNDS[kind](instruments(ctx, out, start));
}
