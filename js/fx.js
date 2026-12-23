// Spielerische Effekte: Partikel auf einer Zeichenfläche, kleine Hüpfer, Hochzählen.
// Alles läuft nebenher und blockiert keine Eingabe; bei „Bewegung reduzieren“ passiert hier nichts.

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
const BOUNCE = 'cubic-bezier(.34, 1.56, .64, 1)';

export function animate(el, frames, options) {
  if (el && !calm.matches) return el.animate(frames, options);
}

const scales = (...list) => list.map((s) => ({ transform: `scale(${s})` }));
export const press = (el) => animate(el, scales(1, 0.84, 1.06, 1), { duration: 280, easing: 'ease-out' });
export const pop = (el, size = 1.12) => animate(el, scales(0.9, size, 1), { duration: 320, easing: 'ease-out' });
export const plop = (el) => animate(el, scales(0.55, 1.22, 0.95, 1), { duration: 300, easing: 'ease-out' });
export const appear = (el, delay = 0) => animate(el, [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay, easing: BOUNCE, fill: 'backwards' });
export const shake = (el) => animate(el, [0, -7, 6, -5, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x / 9}deg)` })), { duration: 440, easing: 'ease-in-out' });

/** Zahl von from nach to laufen lassen; am Ende steht in jedem Fall to da */
export function countUp(el, from, to, format, ms = 600, delay = 0) {
  if (!el || calm.matches || from === to) return;
  let start = null;
  let ended = false;
  const finish = () => { ended = true; el.textContent = format(to); };
  const step = (t) => {
    if (ended) return;
    start ??= t;
    const p = Math.min(1, Math.max(0, (t - start - delay) / ms));
    if (p === 1) return finish();
    el.textContent = format(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
    requestAnimationFrame(step);
  };
  el.textContent = format(from);
  requestAnimationFrame(step);
  setTimeout(finish, ms + delay + 400); // falls der Browser zwischendurch keine Bilder zeichnet
}

// ---------- Partikel ----------
const MAX = 220;
let canvas = null;
let ctx = null;
let parts = [];
let last = 0;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const star = new Path2D();
for (let i = 0; i < 10; i++) {
  const a = (i * Math.PI) / 5 - Math.PI / 2;
  const d = i % 2 ? 0.46 : 1;
  star.lineTo(Math.cos(a) * d, Math.sin(a) * d);
}
star.closePath();

const shapes = {
  star() { ctx.fill(star); },
  dot() { ctx.beginPath(); ctx.arc(0, 0, 0.5, 0, 7); ctx.fill(); },
  // Kleine Spielkarte mit weißem Rand
  card(p) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(-0.7, -1, 1.4, 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(-0.52, -0.82, 1.04, 1.64);
  },
};

function frame(t) {
  const dt = Math.min(0.034, (t - last) / 1000 || 0.016);
  last = t;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const r = canvas.ratio;
  parts = parts.filter((p) => (p.age += dt) < p.life);
  for (const p of parts) {
    const slow = Math.exp(-p.drag * dt);
    p.vx *= slow;
    p.vy = p.vy * slow + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
    const s = p.size * r * Math.min(1, p.age * 12);
    const flip = p.shape === 'card' ? Math.cos(p.age * p.flip) : 1; // Karten trudeln im Fallen
    const cos = Math.cos(p.rot);
    const sin = Math.sin(p.rot);
    ctx.setTransform(cos * s, sin * s, -sin * s * flip, cos * s * flip, p.x * r, p.y * r);
    ctx.globalAlpha = Math.min(1, (p.life - p.age) * 3);
    ctx.fillStyle = p.color;
    shapes[p.shape](p);
  }
  if (parts.length) return requestAnimationFrame(frame);
  canvas.remove();
  canvas.width = canvas.height = 0; // Speicher freigeben
  canvas = ctx = null;
}

function emit(count, make) {
  if (calm.matches || document.hidden) return;
  for (let i = 0; i < count && parts.length < MAX; i++) {
    parts.push({ age: 0, life: 1, drag: 1.6, gravity: 700, rot: rnd(0, 6), spin: rnd(-6, 6), flip: rnd(5, 11), ...make(i) });
  }
  if (canvas || !parts.length) return;
  canvas = document.createElement('canvas');
  canvas.id = 'fx';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * canvas.ratio;
  canvas.height = innerHeight * canvas.ratio;
  ctx = canvas.getContext('2d');
  document.body.append(canvas);
  last = 0;
  requestAnimationFrame(frame);
}

const burst = (speed, from = 0, to = Math.PI * 2) => {
  const a = rnd(from, to);
  const v = rnd(speed * 0.45, speed);
  return { vx: Math.cos(a) * v, vy: Math.sin(a) * v };
};

/** Goldene und blaue Sterne sprühen rundum aus einem Element */
export function sparkle(el) {
  if (!el) return;
  const b = el.getBoundingClientRect();
  emit(26, (i) => {
    const v = burst(330);
    return {
      ...v, vy: v.vy - 90, x: b.left + b.width / 2 + v.vx * 0.09, y: b.top + b.height / 2 + v.vy * 0.06,
      shape: i % 3 ? 'star' : 'dot', size: i % 3 ? rnd(5, 10) : rnd(4, 7), color: pick(['#f9c513', '#ffd84d', '#5ab6ff', '#3498db']),
      life: rnd(0.6, 1), gravity: 420, drag: 2.4,
    };
  });
}

/** Ein paar Karten-Schnipsel fliegen vom unteren Rand über den Bildschirm */
export function confetti(colors) {
  const w = innerWidth;
  const h = innerHeight;
  emit(34, () => ({
    x: w / 2 + rnd(-0.3, 0.3) * Math.min(w, 520), y: h - 60, vx: rnd(-300, 300), vy: -rnd(0.9, 1.7) * h,
    shape: 'card', size: rnd(5, 9), color: pick(colors), life: rnd(1, 1.6), gravity: 1.5 * h, drag: 1.3,
  }));
}

/** Kurzes Feuerwerk rund um ein Element (Name des Gewinners) */
export function fireworks(el, colors) {
  const spots = [[0.5, 0], [0.1, -0.6], [0.9, -0.4], [0.25, 0.9], [0.75, 0.7]];
  spots.forEach(([fx, fy], n) => setTimeout(() => {
    if (!el.isConnected || el.closest('[inert]')) return;
    const b = el.getBoundingClientRect();
    emit(n ? 30 : 46, (i) => ({
      ...burst(n ? 380 : 520), x: b.left + b.width * fx, y: b.top + b.height * fy,
      shape: ['card', 'star', 'dot'][i % 3], size: i % 3 === 2 ? rnd(5, 8) : rnd(5, 10), color: pick(colors),
      life: rnd(0.9, 1.6), gravity: 360, drag: 1.9,
    }));
  }, 450 + n * 260));
}
