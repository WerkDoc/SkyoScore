// Kleine Szenen auf den Karten der Rangliste, je Situation eine (siehe situation() in logic.js), dazu der Tipp-Effekt der Sprüche.
// Alles liegt über der Karte, nimmt keine Eingaben an und verschwindet danach wieder.
import { calm, animate, shake, sparkle, confetti } from './fx.js';
import { EXCITING, situation } from './logic.js';
import { sceneSound } from './sound.js';

export const LENGTH = 4600; // so lange dauert eine Szene (ms)
const GAP = 4200;           // Abstand zwischen zwei Szenen
const MOST = 3;             // mehr Szenen gibt es beim Öffnen nicht

const rnd = (a, b) => a + Math.random() * (b - a);
const times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

/** Teil der Szene über die ganze Länge bewegen; Zeiten in den Bildern als offset von 0 bis 1 */
// (easing gilt je Abschnitt: auf die ganze Länge angewendet würde es die offsets verschieben)
const move = (el, frames, { easing = 'ease-in-out', fill = 'both' } = {}) => animate(el, frames.map((f) => ({ easing, ...f })), { duration: LENGTH, fill });
/** Sanft hin und her */
const sway = (el, deg, count, options) => animate(el, [{ rotate: `${-deg}deg` }, { rotate: `${deg}deg` }], { duration: LENGTH / count, iterations: count, direction: 'alternate', easing: 'ease-in-out', ...options });

function crown(s, wobble) {
  const el = s.on('👑', 'sc-crown');
  move(el, [
    { transform: 'translateY(-90px) rotate(-50deg)', opacity: 0, easing: 'ease-in' },
    { transform: 'translateY(4px) rotate(8deg)', opacity: 1, offset: 0.14 },
    { transform: 'translateY(-10px) rotate(-10deg)', offset: 0.2 },
    { transform: 'none', offset: 0.26 },
    { transform: 'none', opacity: 1, offset: 0.9 },
    { transform: 'translateY(-26px)', opacity: 0 },
  ]);
  sway(el, wobble, 7, { delay: LENGTH * 0.26, duration: LENGTH * 0.09 });
  animate(s.face, [{ transform: 'none' }, { transform: 'scale(1.06, .88)' }, { transform: 'none' }], { duration: 300, delay: LENGTH * 0.13 });
}

// s.face = Profilbild, s.on() legt etwas aufs Profilbild, s.add() auf die Karte (dort am Rand abgeschnitten), s.at() = später
export const SCENES = {
  // Sonnenbrille fällt aufs Gesicht, es glitzert
  minus(s) {
    const el = s.on('🕶️', 'sc-shades');
    move(el, [
      { transform: 'translateY(-110px) rotate(-200deg)', opacity: 0, easing: 'ease-in' },
      { transform: 'translateY(3px) rotate(0)', opacity: 1, offset: 0.2 },
      { transform: 'translateY(-5px) rotate(5deg)', offset: 0.25 },
      { transform: 'none', offset: 0.3 },
      { transform: 'none', opacity: 1, offset: 0.92 },
      { transform: 'scale(1.4)', opacity: 0 },
    ]);
    animate(s.face, [0, -9, 9, -9, 9, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 2200, delay: 1500, easing: 'ease-in-out' });
    for (const ms of [950, 2200, 3300]) s.at(ms, () => sparkle(s.face));
  },
  // Karte friert ein, Schnee rieselt
  zero(s) {
    move(s.add('', 'sc-ice'), [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }]);
    times(16, (i) => {
      const x = rnd(-25, 25);
      const el = s.add('❄️', 'sc-flake', { left: `${(i * 37) % 96}%`, fontSize: `${rnd(10, 20)}px` });
      animate(el, [{ transform: 'translate(0, -26px)' }, { transform: `translate(${x}px, ${s.h + 10}px) rotate(${x * 8}deg)` }], { duration: rnd(1700, 2500), delay: rnd(0, 2100), fill: 'both' });
    });
    animate(s.face, [-2, 2, -2].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 130, delay: 900, iterations: 20 });
  },
  // Stempel knallt auf die Karte
  malus(s) {
    move(s.add('×2', 'sc-stamp'), [
      { transform: 'scale(6) rotate(20deg)', opacity: 0, easing: 'ease-in' },
      { transform: 'scale(4) rotate(10deg)', opacity: 0.5, offset: 0.14, easing: 'ease-in' },
      { transform: 'scale(.85) rotate(-14deg)', opacity: 1, offset: 0.22 },
      { transform: 'scale(1) rotate(-14deg)', offset: 0.26 },
      { transform: 'scale(1) rotate(-14deg)', offset: 0.5 },
      { transform: 'scale(1.25) rotate(-8deg)', offset: 0.56 },
      { transform: 'scale(1) rotate(-14deg)', offset: 0.62 },
      { transform: 'scale(1) rotate(-14deg)', opacity: 1, offset: 0.9 },
      { transform: 'scale(1) rotate(-14deg)', opacity: 0 },
    ]);
    s.at(LENGTH * 0.21, () => shake(s.row));
    s.at(LENGTH * 0.54, () => shake(s.face));
    times(5, (i) => {
      const a = (i / 5) * Math.PI * 2;
      animate(s.on('💥', 'sc-mid'), [{ transform: 'scale(.2)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: `translate(${Math.cos(a) * 42}px, ${Math.sin(a) * 42}px)`, opacity: 0 }], { duration: 900, delay: LENGTH * 0.21, fill: 'both' });
    });
  },
  // Alarm: Karte pulsiert rot, Sirenen blinken
  danger(s) {
    animate(s.add('', 'sc-alarm'), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: LENGTH / 6, iterations: 6, fill: 'both', easing: 'ease-in-out' });
    for (const side of ['left', 'right']) {
      const el = s.add('🚨', 'sc-siren', { [side]: '8px' });
      move(el, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }]);
      animate(el, [{ scale: 0.85 }, { scale: 1.25 }, { scale: 0.85 }], { duration: LENGTH / 6, iterations: 6 });
    }
    animate(s.face, [-2, 2, -2].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 110, iterations: 38 });
  },
  // Rakete zündet, rüttelt und schießt über die Karte
  up(s) {
    const el = s.add('🚀', 'sc-fly', { left: '4px' });
    const shakes = Array.from({ length: 13 }, (_, i) => ({ transform: `translate(${i % 2 ? 2 : -2}px, ${i % 3}px) rotate(45deg)`, offset: 0.14 + i * 0.03 }));
    move(el, [
      { transform: 'translate(-60px, 0) rotate(45deg)' }, ...shakes,
      { transform: 'translate(-12px, 0) rotate(45deg)', offset: 0.56, easing: 'cubic-bezier(.7, 0, 1, .6)' },
      { transform: `translate(${s.w + 60}px, -12px) rotate(45deg)`, offset: 0.78 },
      { transform: `translate(${s.w + 60}px, -12px) rotate(45deg)` },
    ]);
    times(16, (i) => {
      const flying = i > 7;
      const x = flying ? ((i - 7) / 9) * s.w : rnd(0, 14);
      animate(s.add('', 'sc-smoke', { left: `${x}px` }), [{ transform: 'scale(.3)', opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { transform: `translate(${rnd(-26, -8)}px, ${rnd(-16, 20)}px) scale(1.7)`, opacity: 0 }], { duration: 1000, delay: flying ? LENGTH * (0.6 + (i - 7) * 0.018) : 600 + i * 210, fill: 'both' });
    });
    s.at(LENGTH * 0.76, () => sparkle(s.face));
  },
  // Krone landet, es glitzert
  ahead(s) {
    crown(s, 5);
    for (const ms of [700, 2100, 3300]) s.at(ms, () => sparkle(s.face));
  },
  // Es regnet Spielkarten
  big(s) {
    times(18, (i) => {
      const n = 12 - (i % 4);
      const el = s.add(n, `sc-card ${n > 10 ? 'high' : ''}`, { left: `${(i * 29) % 94}%` });
      const turn = rnd(-200, 200);
      animate(el, [{ transform: `translateY(-40px) rotate(${turn}deg)` }, { transform: `translateY(${s.h + 20}px) rotate(${-turn}deg)` }], { duration: rnd(1300, 2000), delay: (i / 18) * 2600, easing: 'ease-in', fill: 'both' });
    });
    animate(s.face, [0, 5, 0].map((y) => ({ transform: `translateY(${y}px) scale(1, ${1 - y / 50})` })), { duration: 420, delay: 700, iterations: 8 });
  },
  // Feierabend: Glocke läutet, Schallwellen laufen los
  closed(s) {
    const el = s.add('🔔', 'sc-bell');
    move(el, [{ transform: 'translateY(-80px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.14 }, { transform: 'none', opacity: 1, offset: 0.86 }, { transform: 'translateY(-80px)', opacity: 0 }]);
    sway(el, 26, 11, { delay: LENGTH * 0.14, duration: LENGTH * 0.065 });
    times(5, (i) => animate(s.add('', 'sc-ring'), [{ transform: 'scale(.3)', opacity: 0.9 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1000, delay: 750 + i * 620, fill: 'both' }));
  },
  // Feder schaukelt herunter
  low(s) {
    const swing = s.w * 0.2;
    move(s.add('🪶', 'sc-feather'), [0, 1, 2, 3, 4, 5].map((i) => ({
      transform: `translate(${i % 2 ? swing : -swing}px, ${-44 + (i / 5) * (s.h + 20)}px) rotate(${i % 2 ? 35 : -35}deg)`,
    })));
    animate(s.face, [0, -6, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: LENGTH / 3, iterations: 3, easing: 'ease-in-out' });
  },
  // Auf der Banane ausgerutscht
  down(s) {
    move(s.on('🍌', 'sc-banana'), [
      { transform: 'translateX(160px) rotate(300deg)', opacity: 0 },
      { transform: 'none', opacity: 1, offset: 0.24 },
      { transform: 'none', offset: 0.32, easing: 'ease-out' },
      { transform: 'translate(150px, -50px) rotate(620deg)', opacity: 1, offset: 0.5 },
      { transform: 'translate(230px, 60px) rotate(900deg)', opacity: 0, offset: 0.62 },
      { transform: 'translate(230px, 60px)', opacity: 0 },
    ]);
    move(s.face, [
      { transform: 'none' }, { transform: 'none', offset: 0.31, easing: 'ease-out' },
      { transform: 'translate(8px, -24px) rotate(-170deg)', offset: 0.41, easing: 'ease-in' },
      { transform: 'translate(0, 6px) rotate(-360deg) scale(1.1, .85)', offset: 0.51 },
      { transform: 'translate(0, -6px) rotate(-360deg)', offset: 0.56 },
      { transform: 'rotate(-360deg)', offset: 0.61 },
      { transform: 'rotate(-368deg)', offset: 0.7 }, { transform: 'rotate(-352deg)', offset: 0.8 },
      { transform: 'rotate(-365deg)', offset: 0.9 }, { transform: 'rotate(-360deg)' },
    ], { fill: 'none' });
    times(3, (i) => animate(s.on('⭐', 'sc-dizzy'), Array.from({ length: 9 }, (_, k) => {
      const a = (k / 8 + i / 3) * Math.PI * 2;
      return { transform: `translate(${Math.cos(a) * 28}px, ${Math.sin(a) * 7}px)`, opacity: 1 };
    }), { duration: 900, delay: LENGTH * 0.52, iterations: 2.2 }));
  },
  // Kopf-an-Kopf-Rennen (die Pferde schauen nach links)
  tie(s) {
    times(2, (i) => {
      const lead = i ? 16 : -16;
      const el = s.add('🐎', 'sc-horse', { bottom: `${6 + i * 22}px` });
      move(el, [
        { transform: 'translateX(60px)' }, { transform: `translateX(${-s.w * 0.3 - lead}px)`, offset: 0.35 },
        { transform: `translateX(${-s.w * 0.6 + lead}px)`, offset: 0.65 }, { transform: `translateX(${-s.w - 50}px)` },
      ], { easing: 'linear' });
      animate(el, [{ translate: '0 0', rotate: '-6deg' }, { translate: '0 -7px', rotate: '6deg' }], { duration: 190, delay: i * 80, iterations: 24, direction: 'alternate' });
    });
  },
  // Krone sitzt, wackelt aber
  first(s) {
    crown(s, 14);
    s.at(700, () => sparkle(s.face));
  },
  // Schnecke kriecht gemütlich vorbei und hinterlässt eine Spur
  last(s) {
    move(s.add('', 'sc-slime'), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.88 }, { transform: 'scaleX(1)', opacity: 0 }], { easing: 'linear' });
    const el = s.add('🐌', 'sc-snail');
    move(el, [{ transform: 'translateX(34px)' }, { transform: `translateX(${-s.w - 6}px)`, offset: 0.9 }, { transform: `translateX(${-s.w - 40}px)` }], { easing: 'linear' });
    animate(el, [{ scale: '1 1' }, { scale: '1.22 .88' }], { duration: 330, iterations: 14, direction: 'alternate', easing: 'ease-in-out' });
  },
  // Jemand schielt über den unteren Rand
  middle(s) {
    const up = (x, y, offset) => ({ transform: `translate(${x}px, ${y}px)`, offset });
    move(s.add('👀', 'sc-peek'), [up(0, 46, 0), up(0, 0, 0.12), up(0, 0, 0.24), up(-26, 0, 0.34), up(-26, 0, 0.46), up(26, 0, 0.58), up(26, 0, 0.7), up(0, 0, 0.8), up(0, 0, 0.88), up(0, 46, 1)]);
  },
  // Siegertanz im Konfetti
  won(s) {
    crown(s, 12);
    animate(s.face, [
      { transform: 'none' }, { transform: 'translate(-6px, -9px) rotate(-16deg)' }, { transform: 'none' },
      { transform: 'translate(6px, -9px) rotate(16deg)' }, { transform: 'none' },
    ], { duration: 760, delay: LENGTH * 0.2, iterations: 4, easing: 'ease-in-out' });
    times(8, (i) => animate(s.add(i % 2 ? '🎵' : '🎶', 'sc-note', { left: `${6 + ((i * 41) % 84)}%` }), [{ transform: 'translateY(30px)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${i % 2 ? 14 : -14}px, ${-s.h}px) rotate(${i % 2 ? 25 : -25}deg)`, opacity: 0 }], { duration: 1700, delay: 500 + i * 300, fill: 'both' }));
    for (const ms of [700, 2300]) s.at(ms, () => confetti(['#f1c40f', '#2ecc71', '#3498db', '#e74c3c', '#9b59b6']));
  },
  // Regenwolke zieht vorbei, danach kommt der Regenbogen
  lost(s) {
    move(s.on('☁️', 'sc-cloud'), [{ transform: 'translateX(-80px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.16 }, { transform: 'none', opacity: 1, offset: 0.55 }, { transform: 'translateX(90px)', opacity: 0, offset: 0.72 }, { transform: 'translateX(90px)', opacity: 0 }]);
    times(10, (i) => animate(s.on('', 'sc-drop', { left: `${8 + ((i * 31) % 84)}%` }), [{ transform: 'none', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translateY(50px)', opacity: 0 }], { duration: 560, delay: 800 + i * 160, easing: 'ease-in', fill: 'both' }));
    move(s.on('🌈', 'sc-mid'), [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: 0.64 }, { transform: 'translateY(-16px) scale(2)', opacity: 1, offset: 0.74 }, { transform: 'translateY(-16px) scale(1.8)', opacity: 1, offset: 0.92 }, { transform: 'translateY(-16px) scale(1.8)', opacity: 0 }]);
  },
};

export function playScene(row, kind) {
  if (calm.matches) return;
  const face = row.querySelector('.avatar');
  const box = document.createElement('div');
  box.className = 'scene';
  const made = [box];
  const put = (host, text, cls, style) => {
    const el = document.createElement('span');
    el.className = `sc ${cls}`;
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, style);
    host.append(el);
    made.push(el);
    return el;
  };
  row.append(box);
  SCENES[kind]({
    row, face, w: row.offsetWidth, h: row.offsetHeight,
    add: (text, cls, style) => put(box, text, cls, style),
    on: (text, cls, style) => put(face, text, cls, style),
    at: (ms, fn) => setTimeout(() => { if (row.isConnected && !row.closest('[inert]')) fn(); }, ms),
  });
  const emoji = row.querySelector('.say i');
  animate(emoji, [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-14deg) scale(1.2)' }, { transform: 'none' }, { transform: 'translateY(-4px) rotate(12deg)' }, { transform: 'none' }], { duration: 900, delay: 500, iterations: 4, easing: 'ease-in-out' });
  setTimeout(() => made.forEach((el) => el.remove()), LENGTH + 50);
}

/** Nacheinander die spannendsten Szenen zeigen, aber nur auf Karten, die gerade zu sehen sind */
export function playScenes(root, g, rows, delay, sound = false) {
  if (calm.matches || !g.rounds.length) return;
  const waiting = rows.map(({ row, index }) => ({ row, kind: situation(g, index) }))
    .sort((a, b) => EXCITING.indexOf(a.kind) - EXCITING.indexOf(b.kind));
  const view = root.querySelector('.scroll');
  let left = MOST;
  const next = () => {
    if (!root.isConnected || !left || !waiting.length) return;
    const area = view.getBoundingClientRect();
    const k = root.closest('[inert]') || document.hidden ? -1 : waiting.findIndex(({ row }) => {
      const b = row.getBoundingClientRect();
      return b.top > area.top - 20 && b.bottom < area.bottom + 20;
    });
    if (k < 0) return setTimeout(next, 400);
    const [{ row, kind }] = waiting.splice(k, 1);
    left -= 1;
    playScene(row, kind);
    if (sound) sceneSound(kind);
    setTimeout(next, GAP);
  };
  setTimeout(next, delay);
}

/** Spruch Buchstabe für Buchstabe eintippen, das Emoji (steht in <i>) hüpft zum Schluss hinein */
export function typeOut(el, delay) {
  if (!el || calm.matches) return;
  const text = el.firstChild;
  const full = text.textContent;
  const letters = document.createElement('span');
  for (const c of full) letters.append(Object.assign(document.createElement('span'), { textContent: c }));
  text.replaceWith(letters);
  const step = 42;
  [...letters.children].forEach((c, n) => animate(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: delay + n * step, fill: 'backwards' }));
  const end = delay + letters.children.length * step;
  animate(el.querySelector('i'), [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.6) rotate(15deg)', offset: 0.6 }, { transform: 'none' }], { duration: 480, delay: end, easing: 'ease-out', fill: 'backwards' });
  setTimeout(() => letters.replaceWith(full), end + 100); // danach wieder ein normaler Text
}
