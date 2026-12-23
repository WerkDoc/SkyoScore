import { MAX_SCORE, MIN_SCORE, parseScore, hasMalus, makeRound, totals, ranking, isOver, winners, leaderboard } from './logic.js';
import { icon } from './icons.js';
import { lockGestures, haptic } from './native.js';
import { calm, animate, press, pop, plop, appear, shake, countUp, sparkle, confetti, fireworks } from './fx.js';
import { makePhoto } from './photo.js';
import { VERSION, BUILD } from './version.js';

// ---------- Speicher ----------
// Alle Apps unter werkdoc.github.io teilen sich den localStorage → immer mit eigenem Präfix
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`skyo-${key}`)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`skyo-${key}`, JSON.stringify(value)); return true; } catch { toast('Speichern nicht möglich – Speicher voll?'); return false; }
  },
};

const COLORS = ['#2ecc71', '#3498db', '#f1c40f', '#e74c3c', '#9b59b6', '#e67e22', '#1abc9c', '#e84393'];

const state = {
  active: store.get('active', null),   // laufendes Spiel
  games: store.get('games', []),       // beendete Spiele, neuestes zuerst
  config: store.get('config', { count: 2, names: [], target: 100 }),
  settings: { theme: 'auto', haptics: true, malus: true, ...store.get('settings', {}) },
  photos: store.get('photos', {}),     // Profilfotos je Name, gelten so auch im Verlauf und in der Rangliste
  photoSlot: null,                     // Spielerplatz, für den gerade ein Foto gewählt wird
  screen: 'home',
  selected: null,                      // Spieler, dessen Punkte gerade eingetippt werden
};
const saveActive = () => store.set('active', state.active);
const saveGames = () => store.set('games', state.games);
const saveConfig = () => store.set('config', state.config);

// ---------- Hilfen ----------
const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const color = (p) => `--c:${COLORS[p.color % COLORS.length]}`;
const signed = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const num = (n) => String(n).replace('-', '−');
const date = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const photoKey = (name) => `@${name.trim().toLocaleLowerCase('de')}`;
const face = (photo) => (photo ? `<img src="${esc(photo)}" alt="" decoding="sync">` : icon('user'));
const avatar = (name, extra = '') => `<span class="avatar">${face(state.photos[photoKey(name)])}${extra}</span>`;
// Wer die Runde beendet hat, zählt nur, wenn mit Malus gespielt wird
const finisherOf = (g) => (state.settings.malus ? g.draft.finisher : null);
const newDraft = (n) => ({ finisher: null, raw: Array(n).fill('') });

let toastTimer = 0;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ---------- Fenster von unten ----------
let sheetDone = null;
function openSheet(html, { full = false } = {}) {
  closeSheet();
  $('#layer').insertAdjacentHTML('beforeend', `<div><div class="backdrop" data-act="close-sheet"></div><section class="sheet ${full ? 'full' : ''}" role="dialog" aria-modal="true">${html}</section></div>`);
  app.inert = true;
}
const openedSheet = () => $('#layer > :not(.closing)');
/** Element mit Animation verschwinden lassen; bedienbar ist es ab sofort nicht mehr */
function leave(el, cls, ms) {
  if (calm.matches) return el.remove();
  el.inert = true;
  el.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  el.classList.add(cls);
  setTimeout(() => el.remove(), ms);
}
function closeSheet(result = false) {
  const layer = openedSheet();
  if (!layer) return;
  // Wird mitten im Öffnen geschlossen, geht es von der aktuellen Stelle aus zurück
  layer.style.setProperty('--from', getComputedStyle($('.sheet', layer)).transform);
  layer.style.setProperty('--dim', getComputedStyle($('.backdrop', layer)).opacity);
  leave(layer, 'closing', 460);
  app.inert = false;
  const done = sheetDone;
  sheetDone = null;
  done?.(result);
}
function ask(title, text, ok, danger = false) {
  openSheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p>
    <button class="btn ${danger ? 'danger' : 'primary'}" data-act="sheet-ok">${esc(ok)}</button>
    <button class="btn plain" data-act="close-sheet">Abbrechen</button>`);
  return new Promise((resolve) => { sheetDone = resolve; });
}

// ---------- Ansichten ----------
/** Seitenwechsel wie am iPhone: vorwärts schiebt sich die neue Seite von rechts darüber, zurück geht es umgekehrt */
function go(screen, back = screen === 'home') {
  const old = app.lastElementChild;
  state.screen = screen;
  state.selected = null;
  if (!old || calm.matches) return render();
  for (const el of [...app.children]) if (el !== old) el.remove(); // Rest eines noch laufenden Wechsels
  // Bei schnellem Tippen von der aktuellen Stelle aus weitergleiten statt zu springen
  old.style.setProperty('--from', getComputedStyle(old).transform);
  old.classList.remove('in-next', 'in-back');
  old.classList.add(back ? 'out-back' : 'out-next');
  old.inert = true;
  old.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  app.insertAdjacentHTML('beforeend', page(back ? 'in-back' : 'in-next'));
  const fresh = app.lastElementChild;
  const done = (e) => {
    if (e && e.target !== old) return;
    old.remove();
    fresh.classList.remove('in-next', 'in-back');
  };
  old.addEventListener('animationend', done);
  setTimeout(done, 900); // falls das Ereignis ausbleibt (App im Hintergrund)
}

const page = (motion = '') => `<main class="screen ${state.screen} ${motion}">${screens[state.screen]()}</main>`;
function render() { app.innerHTML = page(); }

const topbar = (title, left, right = '') => `<header class="topbar"><div class="side">${left}</div><h1>${title}</h1><div class="side end">${right}</div></header>`;
const round = (act, ic, label) => `<button class="round" data-act="${act}" aria-label="${label}">${icon(ic)}</button>`;
const empty = (ic, title, text) => `<div class="empty">${icon(ic)}<b>${title}</b><span>${text}</span></div>`;

const screens = {
  home() {
    const last = state.games[0];
    const g = state.active;
    const main = g
      ? `<button class="btn primary hero" data-act="resume">SPIEL FORTSETZEN<small>Runde ${g.rounds.length + 1} · ${plural(g.players.length, 'Spieler', 'Spieler')}</small></button>
         <button class="btn card" data-act="config">${icon('play')}Neues Spiel</button>`
      : '<button class="btn primary hero" data-act="config">NEUES SPIEL</button>';
    return `<div class="side">${round('settings', 'gear', 'Einstellungen')}</div>
      <div class="brand"><img src="./icons/icon-512.png" alt="" width="132" height="132"><h1>SKYO<span>SCORE</span></h1><p>Einfache Punkterfassung &amp; Echtzeit-Rangliste</p></div>
      <div class="tiles">
        <div class="tile"><span>Letzter Gewinner</span><b class="red">${last ? esc(winners(last).join(' & ')) : '–'}</b></div>
        <div class="tile"><span>Gesamtpartien</span><b>${state.games.length}</b></div>
      </div>
      ${main}
      <button class="btn card" data-act="history"><i class="blue">${icon('history')}</i>Spielverlauf</button>
      <button class="btn card" data-act="board"><i class="gold">${icon('trophy')}</i>Rangliste</button>`;
  },

  config() {
    const { count, names, target } = state.config;
    return `${topbar('Konfiguration', round('home', 'x', 'Schließen'))}
      <div class="scroll">
        <div class="label">Anzahl Spieler <span class="pill">2–8 Spieler</span></div>
        <div class="counts">${[2, 3, 4, 5, 6, 7, 8].map((n) => `<button class="${n === count ? 'on' : ''}" aria-pressed="${n === count}" data-act="count" data-n="${n}">${n}</button>`).join('')}</div>
        <div class="label">Spielernamen</div>
        ${Array.from({ length: count }, (_, i) => `<div class="name" style="${color({ color: i })}"><button class="avatar" data-act="photo" data-i="${i}" aria-label="Foto für Spieler ${i + 1}">${slotFace(i)}</button>
          <label><input data-name="${i}" value="${esc(names[i] || '')}" placeholder="Spieler ${i + 1}" aria-label="Name Spieler ${i + 1}" maxlength="14" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i < count - 1 ? 'next' : 'done'}">${icon('pencil')}</label></div>`).join('')}
        <div class="label">Spiel-Einstellungen</div>
        <div class="panel">
          <div class="target"><div><b>Zielpunktzahl</b><span>Wer die Punktzahl erreicht, beendet das Spiel</span></div><output id="target">${target}</output></div>
          <input type="range" min="50" max="200" step="10" value="${target}" data-target aria-label="Zielpunktzahl" style="--p:${(target - 50) / 1.5}%">
          <div class="scale"><span>50 Pkt</span><span>100 Pkt</span><span>150 Pkt</span><span>200 Pkt</span></div>
        </div>
      </div>
      <footer><button class="btn primary" data-act="start">SPIEL STARTEN ${icon('play')}</button></footer>`;
  },

  game() {
    const g = state.active;
    const n = g.rounds.length + 1;
    return `${topbar(`Runde ${n}`, round('home', 'home', 'Startseite') + (n > 1 ? round('undo', 'left', 'Vorherige Runde korrigieren') : ''), round('ranking', 'trophy', 'Aktuelle Rangliste'))}
      ${state.settings.malus ? `<div class="finish"><span>Wer hat die Runde beendet?</span><div class="chips" id="chips">${chips()}</div></div>` : ''}
      <div class="scroll" id="cards">${startCards()}</div>
      <div id="foot">${foot()}</div>`;
  },

  end() {
    const g = state.games[0];
    const names = winners(g);
    return `<div class="scroll">
        <div class="win">${icon('trophy')}<h1>${esc(names.join(' & '))}</h1><p>${names.length > 1 ? 'teilen sich den Sieg!' : 'gewinnt das Spiel!'}</p></div>
        ${rankRows(g)}
        <div class="label">Alle Runden</div>${roundTable(g)}
      </div>
      <footer><button class="btn primary" data-act="again">NOCHMAL SPIELEN ${icon('play')}</button>
        <div class="two"><button class="btn plain" data-act="reopen">Runde korrigieren</button><button class="btn plain" data-act="home">Startseite</button></div></footer>`;
  },

  history() {
    return `${topbar('Spielverlauf', round('home', 'left', 'Zurück'))}<div class="scroll">${state.games.length
      ? state.games.map((g) => `<button class="item" data-act="detail" data-id="${g.id}"><i class="gold">${icon('trophy')}</i><span><b>${esc(winners(g).join(' & '))}</b><small>${date(g.endedAt)} · ${plural(g.rounds.length, 'Runde', 'Runden')} · ${esc(g.players.map((p) => p.name).join(', '))}</small></span>${icon('right')}</button>`).join('')
      : empty('history', 'Noch keine Spiele', 'Beendete Spiele erscheinen hier.')}</div>`;
  },

  board() {
    const people = leaderboard(state.games);
    return `${topbar('Rangliste', round('home', 'left', 'Zurück'))}<div class="scroll">${people.length
      ? people.map((p, i) => `<div class="rank ${i === 0 ? 'first' : ''}" style="${color(p)}">${avatar(p.name, `<em>${i + 1}</em>`)}<div class="grow"><div class="line"><b>${esc(p.name)}</b><strong>${plural(p.wins, 'Sieg', 'Siege')}</strong></div>
          <div class="bar"><i style="transform:scaleX(${p.wins / p.games})"></i></div>
          <small>${plural(p.games, 'Spiel', 'Spiele')} · Ø ${num(p.average.toLocaleString('de-DE', { maximumFractionDigits: 1 }))} Pkt · Bestwert ${num(p.best)}</small></div></div>`).join('')
      : empty('trophy', 'Noch keine Rangliste', 'Spielt eine Partie zu Ende, dann geht es hier los.')}</div>`;
  },
};

// ---------- Profilfotos ----------
const defaultName = (i) => `Spieler ${i + 1}`;
const slotName = (i) => (state.config.names[i] || '').trim() || defaultName(i);
// Wer erst das Foto und dann den Namen eingibt, soll das Foto dabei nicht verlieren
const slotPhoto = (i) => state.photos[photoKey(slotName(i))] || state.photos[photoKey(defaultName(i))];
const slotFace = (i) => `${face(slotPhoto(i))}<i class="cam">${icon('camera')}</i>`;
const updateFace = (i) => { const el = $(`[data-act="photo"][data-i="${i}"]`); if (el) el.innerHTML = slotFace(i); };

/** Fotos von „Spieler 1“ usw. auf den eingegebenen Namen übertragen */
function adoptPhotos() {
  for (let i = 0; i < state.config.count; i++) {
    const from = photoKey(defaultName(i));
    const to = photoKey(slotName(i));
    if (from === to || !state.photos[from] || state.photos[to]) continue;
    state.photos[to] = state.photos[from];
    delete state.photos[from];
    store.set('photos', state.photos);
  }
}

async function savePhoto(file, i) {
  const key = photoKey(slotName(i));
  let photo;
  try { photo = await makePhoto(file); } catch { return toast('Dieses Bild lässt sich nicht öffnen'); }
  const before = state.photos[key];
  state.photos[key] = photo;
  if (!store.set('photos', state.photos)) {
    if (before) state.photos[key] = before; else delete state.photos[key];
  }
  updateFace(i);
}

// ---------- Teile der Spielrunde ----------
function chips() {
  const { players, draft } = state.active;
  return players.map((p, i) => `<button class="chip ${draft.finisher === i ? 'on' : ''}" aria-pressed="${draft.finisher === i}" style="${color(p)}" data-act="finisher" data-i="${i}">${avatar(p.name)}${esc(p.name)}</button>`).join('');
}

function cards() {
  const g = state.active;
  const sums = totals(g);
  const raw = g.draft.raw.map(parseScore);
  const malus = hasMalus(raw, finisherOf(g));
  return g.players.map((p, i) => {
    const bad = malus && g.draft.finisher === i;
    const text = g.draft.raw[i];
    return `<button class="player ${bad ? 'malus' : ''}" style="${color(p)}" data-act="score" data-i="${i}" aria-label="Punkte für ${esc(p.name)}: ${text || 'leer'}">${avatar(p.name)}
      <span class="grow"><b>${esc(p.name)}</b><span class="sum">Gesamt <strong>${num(sums[i])}</strong></span>${bad ? `<small>Malus x2 angewendet!<br>Angepasst: <strong>${raw[i] * 2}</strong></small>` : ''}</span>
      <span class="box ${state.selected === i ? 'sel' : ''} ${text ? '' : 'none'}"><span>${text ? num(text) : '0'}</span></span></button>`;
  });
}

function foot() {
  const g = state.active;
  if (state.selected == null) {
    return `<footer>${g.rounds.length === 0 ? `<div class="hint">${icon('info')} Tippen zum Punkte eintragen</div>` : ''}<button class="btn primary" data-act="confirm">Runde bestätigen ${icon('check')}</button></footer>`;
  }
  const key = (k, label = k, cls = '') => `<button class="key ${cls}" data-act="key" data-k="${k}"${label === k ? '' : ` aria-label="${k === 'sign' ? 'Vorzeichen wechseln' : 'Löschen'}"`}>${label}</button>`;
  return `<div class="pad"><div class="nav"><button data-act="step" data-d="-1" id="prev">${icon('left')} Zurück</button><button data-act="step" data-d="1" id="next">Weiter ${icon('right')}</button><button class="ok" data-act="pad-ok">OK</button></div>
    <div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => key(k)).join('')}${key('sign', icon('sign'), 'alt')}${key('0')}${key('del', icon('back'), 'alt')}</div></div>`;
}

let drawn = [];       // zuletzt gezeichnete Karten
let malusSeen = '';   // Malus, dessen Effekt schon gezeigt wurde
let textBefore = '';  // Eingabe beim Antippen der Karte
const cardAt = (i) => $('#cards').children[i];
/** Nur geänderte Karten ersetzen, damit Effekte auf den anderen weiterlaufen */
function updateCards() {
  const next = cards();
  next.forEach((html, i) => { if (html !== drawn[i]) cardAt(i).outerHTML = html; });
  drawn = next;
}
function startCards() {
  drawn = cards();
  malusSeen = malusKey();
  return drawn.join('');
}
function malusKey() {
  const { draft } = state.active;
  const raw = draft.raw.map(parseScore);
  return hasMalus(raw, finisherOf(state.active)) ? `${draft.finisher}:${raw[draft.finisher]}` : '';
}
/** Karte wackelt, Punkte zählen aufs Doppelte hoch – einmal je Malus und erst, wenn die Zahl fertig eingetippt ist */
function showMalus() {
  const key = malusKey();
  if (key && key !== malusSeen) {
    const [i, points] = key.split(':').map(Number);
    const el = $('small strong', cardAt(i));
    shake(cardAt(i));
    countUp(el, points, points * 2, num, 500);
    animate(el, [{ transform: 'none' }, { transform: 'scale(1.7)', offset: 0.3 }, { transform: 'scale(1.7)', offset: 0.75 }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' });
  }
  malusSeen = key;
}

function select(i) {
  const { raw } = state.active.draft;
  const from = state.selected;
  const toggled = (state.selected == null) !== (i == null);
  state.selected = i;
  updateCards();
  if (toggled) {
    const pad = $('#foot .pad');
    $('.pad-out')?.remove();
    $('#foot').innerHTML = foot();
    if (pad) { $('#foot').after(pad); leave(pad, 'pad-out', 400); }
  }
  if (from !== i) {
    const value = from == null ? null : parseScore(raw[from]);
    if (value != null && value <= 0 && raw[from] !== textBefore) sparkle($('.box', cardAt(from)));
    textBefore = i == null ? '' : raw[i];
    showMalus();
  }
  if (i == null) return;
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === state.active.players.length - 1;
  cardAt(i).scrollIntoView({ block: 'nearest' });
}

function typeKey(k) {
  if (state.selected == null) return;
  const { raw } = state.active.draft;
  let text = raw[state.selected];
  if (k === 'del') text = text.slice(0, -1);
  else if (k === 'sign') text = text.startsWith('-') ? text.slice(1) : `-${text === '0' ? '' : text}`;
  else text = text === '0' ? k : text + k;
  if (text === '-0') text = '0';
  const value = parseScore(text);
  if (value != null && (value > MAX_SCORE || value < MIN_SCORE)) {
    toast(`Möglich sind ${num(MIN_SCORE)} bis ${MAX_SCORE} Punkte`);
    return;
  }
  raw[state.selected] = text;
  saveActive();
  updateCards();
  plop($('.box > span', cardAt(state.selected)));
}

// ---------- Ranglisten und Tabellen ----------
const share = (points, g) => Math.min(1, Math.max(0, points / g.target)); // Anteil an der Zielpunktzahl
function rankRows(g, live = false) {
  return ranking(g).map((r) => `<div class="rank ${r.rank === 1 ? 'first' : ''}" style="${color(r)}">${avatar(r.name, `<em>${r.rank}</em>`)}<div class="grow"><div class="line"><b>${esc(r.name)}</b><strong>${num(r.total)}</strong></div>
    <div class="bar ${live && r.total >= g.target * 0.8 ? 'hot' : ''}"><i style="transform:scaleX(${share(r.total, g)})"></i></div>
    <small>${g.rounds.length ? `${signed(r.last)} letzte Runde` : 'Noch keine Runde gespielt'}</small></div></div>`).join('');
}

/** Vom Stand vor der letzten Runde auf den neuen: Balken wachsen, Punkte zählen, Karten tauschen die Plätze */
function playRanking(root, g, delay) {
  if (calm.matches || !g.rounds.length) return;
  const before = ranking({ ...g, rounds: g.rounds.slice(0, -1) });
  const rows = [...root.querySelectorAll('.rank')];
  const tops = rows.map((row) => row.offsetTop);
  const swap = delay + 350;
  ranking(g).forEach((r, i) => {
    const row = rows[i];
    const place = before.findIndex((b) => b.index === r.index);
    const old = before[place];
    const badge = $('em', row);
    countUp($('.line strong', row), old.total, r.total, num, 600, delay);
    animate($('.bar i', row), [{ transform: `scaleX(${share(old.total, g)})` }, { transform: `scaleX(${share(r.total, g)})` }], { duration: 600, delay, easing: 'ease-out', fill: 'backwards' });
    if (place !== i) {
      row.style.zIndex = place > i ? 2 : 1; // wer aufsteigt, gleitet obendrüber
      animate(row, [{ transform: `translateY(${tops[place] - tops[i]}px)` }, { transform: 'none' }], { duration: 550, delay: swap, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'backwards' });
    }
    // Platznummer erst beim Tausch umschalten
    badge.textContent = old.rank;
    row.classList.toggle('first', old.rank === 1);
    setTimeout(() => {
      badge.textContent = r.rank;
      row.classList.toggle('first', r.rank === 1);
      if (r.rank !== 1 || (old.rank === 1 && g.rounds.length > 1)) return;
      animate(badge, [
        { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(241, 196, 15, .8)' },
        { transform: 'scale(1.6) rotate(-12deg)', boxShadow: '0 0 0 7px rgba(241, 196, 15, .35)', offset: 0.45 },
        { transform: 'scale(1)', boxShadow: '0 0 0 12px rgba(241, 196, 15, 0)' },
      ], { duration: 520, easing: 'ease-out' });
    }, swap + 330);
  });
}

function roundTable(g) {
  return `<div class="panel table"><table><thead><tr><th></th>${g.players.map((p) => `<th style="${color(p)}">${esc(p.name)}</th>`).join('')}</tr></thead>
    <tbody>${g.rounds.map((r, n) => `<tr><td>${n + 1}</td>${r.scores.map((s, i) => `<td class="${i === r.finisher ? 'fin' : ''} ${i === r.finisher && r.malus ? 'bad' : ''}">${num(s)}</td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><td>Σ</td>${totals(g).map((t) => `<td>${num(t)}</td>`).join('')}</tr></tfoot></table>
    ${g.rounds.some((r) => r.finisher != null) ? '<small>Unterstrichen = Runde beendet, rot = Malus ×2</small>' : ''}</div>`;
}

function settingsSheet() {
  const { theme, haptics, malus } = state.settings;
  openSheet(`<h2>Einstellungen</h2>
    <div class="label">Erscheinungsbild</div>
    <div class="segment">${[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, t]) => `<button class="${k === theme ? 'on' : ''}" aria-pressed="${k === theme}" data-act="theme" data-t="${k}">${t}</button>`).join('')}</div>
    <button class="row" data-act="malus" role="switch" aria-checked="${malus}"><span>Malus ×2<small>Wer die Runde beendet und nicht allein die wenigsten Punkte hat, bekommt Pluspunkte doppelt. Gilt ab der nächsten bestätigten Runde.</small></span><i class="switch ${malus ? 'on' : ''}"></i></button>
    <button class="row" data-act="haptics" role="switch" aria-checked="${haptics}">Haptik beim Tippen<i class="switch ${haptics ? 'on' : ''}"></i></button>
    <button class="row red" data-act="wipe">Alle Spiele löschen</button>
    <button class="btn plain" data-act="close-sheet">Fertig</button>
    <p class="version">SkyoScore ${VERSION} · Inoffizielle App, alle Daten bleiben auf diesem Gerät</p>`);
}

/** Nur Schalter und Auswahl nachziehen – das Fenster selbst bleibt ruhig stehen */
function updateSettings() {
  store.set('settings', state.settings);
  for (const key of ['malus', 'haptics']) {
    const row = $(`[data-act="${key}"]`, openedSheet());
    row.setAttribute('aria-checked', state.settings[key]);
    $('.switch', row).classList.toggle('on', state.settings[key]);
  }
  for (const b of openedSheet().querySelectorAll('[data-act="theme"]')) {
    const on = b.dataset.t === state.settings.theme;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  }
}

function applyTheme() {
  const { theme } = state.settings;
  const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (!$('#splash:not(.gone)')) $('meta[name=theme-color]').content = dark ? '#12161d' : '#ffffff';
}

// ---------- Splashscreen ----------
const SPLASH_MS = 3200; // dazu kommen 0,35 s Ausblenden
let splashTimer = 0;
function hideSplash() {
  clearTimeout(splashTimer);
  const el = $('#splash:not(.gone)');
  if (!el) return;
  leave(el, 'gone', 380);
  applyTheme();
}
function runSplash() {
  $('#sp-version').textContent = `Version ${VERSION}`;
  // Die Zeit zählt ab dem ersten Bild, das Laden der App ist also schon eingerechnet
  splashTimer = setTimeout(hideSplash, Math.max(0, window.splashStart + (calm.matches ? 700 : SPLASH_MS) - performance.now()));
}

// ---------- Spielablauf ----------
function startGame(players, target) {
  state.active = { id: Date.now().toString(36), startedAt: Date.now(), target, players, rounds: [], draft: newDraft(players.length) };
  saveActive();
  go('game');
}

/** Letzte Runde wieder zum Bearbeiten öffnen */
function reopenLastRound(g) {
  const last = g.rounds.pop();
  g.draft = { finisher: last.finisher, raw: last.raw.map(String) };
}

const actions = {
  home: () => go('home'),
  resume: () => go('game'),
  history: () => go('history'),
  board: () => go('board'),
  config: () => go('config'),
  settings: settingsSheet,
  'skip-splash': hideSplash,
  'close-sheet': () => closeSheet(),
  'sheet-ok': () => closeSheet(true),

  count(d) {
    const before = state.config.count;
    state.config.count = Number(d.n);
    saveConfig();
    const top = $('.scroll').scrollTop;
    render();
    $('.scroll').scrollTop = top;
    pop($('.counts .on'), 1.16);
    document.querySelectorAll('.name').forEach((el, i) => { if (i >= before) appear(el, (i - before) * 50); });
  },

  photo(d) {
    state.photoSlot = Number(d.i);
    if (!slotPhoto(state.photoSlot)) return $('#photo').click();
    openSheet(`<h2>Profilfoto</h2><p>${esc(slotName(state.photoSlot))}</p>
      <button class="btn primary" data-act="photo-pick">Anderes Foto wählen</button>
      <button class="btn plain red" data-act="photo-remove">Foto entfernen</button>
      <button class="btn plain" data-act="close-sheet">Abbrechen</button>`);
  },
  'photo-pick'() {
    $('#photo').click(); // muss direkt beim Tippen passieren, sonst blockiert iOS die Auswahl
    closeSheet();
  },
  'photo-remove'() {
    const i = state.photoSlot;
    delete state.photos[photoKey(slotName(i))];
    delete state.photos[photoKey(defaultName(i))];
    store.set('photos', state.photos);
    updateFace(i);
    closeSheet();
  },

  async start() {
    const { count, target } = state.config;
    adoptPhotos();
    const players = Array.from({ length: count }, (_, i) => ({ name: slotName(i), color: i }));
    if (new Set(players.map((p) => p.name.toLocaleLowerCase('de'))).size < count) return toast('Jeder Name darf nur einmal vorkommen');
    if (state.active && !(await ask('Neues Spiel starten?', 'Das laufende Spiel wird dabei verworfen.', 'Neu starten', true))) return;
    startGame(players, target);
  },

  finisher(d) {
    state.active.draft.finisher = Number(d.i);
    saveActive();
    $('#chips').innerHTML = chips();
    updateCards();
    pop($('#chips .on'));
    showMalus();
  },
  score: (d) => select(Number(d.i)),
  step: (d) => select(state.selected + Number(d.d)),
  'pad-ok': () => select(null),
  key: (d) => typeKey(d.k),

  confirm() {
    const g = state.active;
    if (state.settings.malus && g.draft.finisher == null) return toast('Wer hat die Runde beendet?');
    const raw = g.draft.raw.map(parseScore);
    const missing = raw.indexOf(null);
    if (missing >= 0) {
      select(missing);
      return toast(`Punkte für ${g.players[missing].name} fehlen`);
    }
    g.rounds.push(makeRound(raw, finisherOf(g)));
    g.draft = newDraft(g.players.length);
    haptic(state.settings.haptics, true);
    if (!isOver(g)) {
      saveActive();
      confetti(COLORS);
      return go('game');
    }
    const { draft, ...finished } = g;
    // Erst ins Archiv, dann das laufende Spiel entfernen – so geht bei einem Abbruch nichts verloren
    state.games.unshift({ ...finished, endedAt: Date.now() });
    saveGames();
    state.active = null;
    saveActive();
    go('end');
    playRanking(app.lastElementChild, state.games[0], 450);
    fireworks($('.win h1', app.lastElementChild), COLORS);
  },

  async undo() {
    const g = state.active;
    const dirty = finisherOf(g) != null || g.draft.raw.some(Boolean);
    if (dirty && !(await ask('Zur vorherigen Runde?', 'Die Eingaben dieser Runde gehen dabei verloren.', 'Vorherige Runde korrigieren'))) return;
    reopenLastRound(g);
    saveActive();
    go('game', true);
  },

  ranking() {
    const g = state.active;
    openSheet(`<div class="sheet-head"><h2>Aktuelle Rangliste</h2><span class="pill">Runde ${g.rounds.length + 1}</span></div><div class="scroll">${rankRows(g, true)}${g.rounds.length ? `<div class="label">Alle Runden</div>${roundTable(g)}` : ''}</div>
      <footer><button class="btn teal" data-act="close-sheet">${icon('left')} ZURÜCK</button></footer>`, { full: true });
    playRanking(openedSheet(), g, 280);
  },

  again() {
    const g = state.games[0];
    startGame(g.players, g.target);
  },
  reopen() {
    const { endedAt, ...g } = state.games[0];
    reopenLastRound(g);
    state.active = g;
    saveActive();
    state.games.shift();
    saveGames();
    go('game', true);
  },

  detail(d) {
    const g = state.games.find((x) => x.id === d.id);
    openSheet(`<div class="sheet-head"><h2>${date(g.endedAt)}</h2><span class="pill">Ziel ${g.target}</span></div><div class="scroll">${rankRows(g)}<div class="label">Alle Runden</div>${roundTable(g)}
      <button class="btn plain red" data-act="delete" data-id="${g.id}">Spiel löschen</button></div>
      <footer><button class="btn teal" data-act="close-sheet">${icon('left')} ZURÜCK</button></footer>`, { full: true });
  },
  async delete(d) {
    if (!(await ask('Spiel löschen?', 'Es zählt dann auch nicht mehr für die Rangliste.', 'Löschen', true))) return;
    state.games = state.games.filter((g) => g.id !== d.id);
    saveGames();
    render();
  },

  theme(d) {
    state.settings.theme = d.t;
    applyTheme();
    updateSettings();
  },
  malus() {
    state.settings.malus = !state.settings.malus;
    updateSettings();
  },
  haptics() {
    state.settings.haptics = !state.settings.haptics;
    updateSettings();
  },
  async wipe() {
    if (!(await ask('Alle Spiele löschen?', 'Spielverlauf, Rangliste und das laufende Spiel werden endgültig gelöscht.', 'Alles löschen', true))) return;
    state.games = [];
    state.active = null;
    saveGames();
    saveActive();
    render();
    toast('Alles gelöscht');
  },
};

// ---------- Ereignisse ----------
// Schon beim Aufsetzen des Fingers, nicht erst beim Loslassen
document.addEventListener('pointerdown', (e) => press(e.target.closest?.('.key, .nav button')), { passive: true });
document.addEventListener('focusin', (e) => {
  if (e.target.dataset?.name != null) pop(e.target.closest('.name'), 1.03);
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  haptic(state.settings.haptics);
  actions[el.dataset.act](el.dataset);
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.name != null) {
    state.config.names[el.dataset.name] = el.value;
    saveConfig();
    updateFace(Number(el.dataset.name));
  } else if (el.dataset.target != null) {
    state.config.target = Number(el.value);
    el.style.setProperty('--p', `${(el.value - 50) / 1.5}%`);
    $('#target').textContent = el.value;
    saveConfig();
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.name != null) adoptPhotos();
  if (el.id !== 'photo') return;
  const file = el.files[0];
  el.value = ''; // sonst löst dasselbe Foto beim nächsten Mal nichts aus
  if (file) savePhoto(file, state.photoSlot);
});

document.addEventListener('keydown', (e) => {
  if (e.target.dataset?.name != null) {
    if (e.key !== 'Enter') return;
    const next = $(`[data-name="${Number(e.target.dataset.name) + 1}"]`);
    if (next) next.focus(); else e.target.blur();
    return;
  }
  if (e.key === 'Escape' && openedSheet()) return closeSheet();
  if (state.screen !== 'game' || state.selected == null || openedSheet() || e.ctrlKey || e.metaKey) return;
  if (/^\d$/.test(e.key)) typeKey(e.key);
  else if (e.key === '-') typeKey('sign');
  else if (e.key === 'Backspace') typeKey('del');
  else if (e.key === 'Enter') select(state.selected < state.active.players.length - 1 ? state.selected + 1 : null);
  else return;
  e.preventDefault();
});

// iOS schiebt die Seite für die Tastatur hoch und lässt sie manchmal so stehen
document.addEventListener('focusout', () => setTimeout(() => {
  if (document.activeElement?.dataset.name == null) window.scrollTo(0, 0);
}, 60));

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

lockGestures();
applyTheme();
render();
runSplash();

// Nur in der veröffentlichten Version (dort ist BUILD ersetzt). Updates gelten ab dem nächsten Start.
if (!BUILD.startsWith('__') && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
