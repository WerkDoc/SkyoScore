// Glücksrad „Wer beginnt?“: Aufbau, Dreh-Physik und Tick-Ton. Welcher Spieler gewinnt, rechnet logic.js aus.
import { calm } from './fx.js';
import { segmentAt, spinTarget } from './logic.js';

const SPIN_MS = 4200;
const LIGHTS = 16;

const pen = document.createElement('canvas').getContext('2d');
/** Textbreite bei Schriftgröße 1 */
function textWidth(text) {
  pen.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  return pen.measureText(text).width / 20;
}

/** players: { name, label (HTML-sicher), face (HTML), color, pale (helles Feld, dunkle Schrift) }. Feld 0 liegt oben, weiter geht es im Uhrzeigersinn. */
export function wheelHtml(players) {
  const n = players.length;
  const half = Math.PI / n;
  const x = (100 * Math.sin(half)).toFixed(3);
  const y = (-100 * Math.cos(half)).toFixed(3);
  // Bei vielen Spielern ist nur außen genug Platz für den Namen. Angaben als Anteil am Radius bzw. an der Radbreite
  const many = n > 4;
  const nameAt = many ? 0.85 : 0.46;
  const faceAt = many ? 0.6 : 0.75;
  const faceSize = [0.18, 0.18, 0.18, 0.16, 0.15, 0.14, 0.13][n - 2];
  const room = Math.min(0.55, (nameAt - 0.05) * Math.tan(Math.min(half, 1.2))) * 0.86;
  const field = (p, i) => {
    const size = Math.min(many ? 0.062 : 0.078, room / textWidth(p.name));
    return `<div class="field ${p.pale ? 'pale' : ''}" style="--turn:${(i * 360) / n}deg"><span class="wface" style="--at:${faceAt};--s:${faceSize}">${p.face}</span><b style="--at:${nameAt};--s:${size.toFixed(4)}">${p.label}</b></div>`;
  };
  return `<div class="disc">
    <div class="rim">${Array.from({ length: LIGHTS }, (_, i) => `<i style="--turn:${((i + 0.5) * 360) / LIGHTS}deg;--wait:${(i * 0.07).toFixed(2)}s"></i>`).join('')}</div>
    <div class="wheel" data-turn="0"><svg viewBox="-100 -100 200 200" aria-hidden="true">${players.map((p, i) => `<path d="M0 0L-${x} ${y}A100 100 0 0 1 ${x} ${y}Z" fill="${p.color}" transform="rotate(${(i * 360) / n})"/>`).join('')}</svg>${players.map(field).join('')}</div>
    <button class="hub" data-act="spin">DREHEN</button>
    <svg class="arrow" viewBox="0 0 60 74" aria-hidden="true"><path class="edge" d="M12 8H48L30 62Z"/><path d="M15 11H45L30 56Z"/><path class="shine" d="M19 14H40L38 19H21Z"/></svg>
  </div>`;
}

/** Drehen und danach done(Feld) aufrufen; tick() bei jeder Feldgrenze unter dem Pfeil */
export function spinWheel(root, n, { tick, done }) {
  const wheel = root.querySelector('.wheel');
  const arrow = root.querySelector('.arrow');
  const from = Number(wheel.dataset.turn);
  const to = spinTarget(from, n);
  const border = (turn) => Math.floor((turn * n) / 360 + 0.5);
  const turnTo = (turn) => { wheel.style.transform = `rotate(${turn}deg)`; };
  const finish = () => {
    // Ergebnis aus der Stellung ablesen, die wirklich zu sehen ist
    wheel.dataset.turn = to % 360;
    turnTo(to % 360);
    done(segmentAt(to, n));
  };
  if (calm.matches) return finish();

  let start = null;
  let last = 0;
  let passed = border(from);
  let bend = 0;   // Auslenkung des Pfeils in Grad, schwingt wie eine Feder zurück
  let speed = 0;
  let running = true;
  const frame = (t) => {
    if (!wheel.isConnected) return;
    start ??= t;
    const dt = Math.min(0.034, (t - last) / 1000 || 0.016);
    last = t;
    if (running) {
      const p = Math.min(1, (t - start) / SPIN_MS);
      const turn = from + (to - from) * (1 - (1 - p) ** 3.6);
      turnTo(turn);
      if (border(turn) !== passed) {
        passed = border(turn);
        bend = -24;
        speed = 0;
        tick();
      }
      if (p === 1) { running = false; finish(); }
    }
    for (let i = 0; i < 4; i++) { // kleine Schritte, damit die Feder auch bei Rucklern stabil bleibt
      speed += (-900 * bend - 22 * speed) * (dt / 4);
      bend += speed * (dt / 4);
    }
    const still = !running && Math.abs(bend) < 0.2 && Math.abs(speed) < 4;
    arrow.style.transform = still ? '' : `rotate(${bend.toFixed(2)}deg)`;
    if (!still) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ---------- Tick-Ton ----------
let audio = null;
/** Muss direkt beim Tippen aufgerufen werden, sonst bleibt iOS stumm */
export function soundOn() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // laufende Musik nicht unterbrechen
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch { audio = null; }
}
export const soundOff = () => { audio?.suspend().catch(() => {}); };
export function tickSound() {
  if (audio?.state !== 'running') return;
  const t = audio.currentTime;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(1300, t);
  tone.frequency.exponentialRampToValueAtTime(520, t + 0.03);
  gain.gain.setValueAtTime(0.09, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
  tone.connect(gain).connect(audio.destination);
  tone.start(t);
  tone.stop(t + 0.05);
}
