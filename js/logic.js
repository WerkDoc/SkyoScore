// Spielregeln und Auswertung – ohne DOM, damit alles testbar ist (tests/logic.test.mjs)
import { pick } from './sayings.js';

// 12 Karten: höchstens 12 × 12 Punkte, mindestens 5 × −2 und 7 × −1
export const MAX_SCORE = 144;
export const MIN_SCORE = -17;

/** Eingabetext ('', '-', '-3', '24') → Zahl oder null, wenn noch nichts Gültiges dasteht */
export function parseScore(text) {
  return /^-?\d+$/.test(text) ? Number(text) : null;
}

/**
 * Wird die Punktzahl des Beenders verdoppelt?
 * Ja, wenn er nicht ALLEIN die wenigsten Punkte hat – aber nur bei positiven Punkten.
 * finisher ist null, wenn ohne Malus gespielt wird.
 * raw darf null enthalten (noch nicht eingetragen), diese Werte zählen dann nicht mit.
 */
export function hasMalus(raw, finisher) {
  if (finisher == null) return false;
  const own = raw[finisher];
  if (own == null || own <= 0) return false;
  return raw.some((v, i) => i !== finisher && v != null && v <= own);
}

export function makeRound(raw, finisher) {
  const malus = hasMalus(raw, finisher);
  return { finisher, malus, raw: [...raw], scores: raw.map((v, i) => (i === finisher && malus ? v * 2 : v)) };
}

export function totals(game) {
  return game.players.map((_, i) => game.rounds.reduce((sum, r) => sum + r.scores[i], 0));
}

/** Rangliste, wenigste Punkte zuerst; bei Gleichstand gleicher Platz (1, 1, 3) */
export function ranking(game) {
  const sums = totals(game);
  const last = game.rounds[game.rounds.length - 1];
  return game.players
    .map((p, index) => ({
      index, name: p.name, color: p.color, total: sums[index],
      last: last ? last.scores[index] : 0,
      rank: 1 + sums.filter((s) => s < sums[index]).length,
    }))
    .sort((a, b) => a.total - b.total || a.index - b.index);
}

export function isOver(game) {
  return game.rounds.length > 0 && totals(game).some((t) => t >= game.target);
}

export function winners(game) {
  return ranking(game).filter((r) => r.rank === 1).map((r) => r.name);
}

const personKey = (name) => name.trim().toLocaleLowerCase('de');
const minus = (n) => String(n).replace('-', '−');

/** Ewige Rangliste und Rekorde aus allen beendeten Spielen, neuestes zuerst (gleicher Name = gleiche Person) */
export function leaderboard(games) {
  const people = new Map();
  for (const game of games) {
    for (const r of ranking(game)) {
      const key = personKey(r.name);
      const p = people.get(key) || { key, name: r.name, color: r.color, games: 0, wins: 0, points: 0, best: Infinity, bestRound: Infinity, bestWin: null, streak: 0, longest: 0, run: 0 };
      p.games += 1;
      p.points += r.total;
      p.best = Math.min(p.best, r.total);
      p.bestRound = Math.min(p.bestRound, ...game.rounds.map((x) => x.scores[r.index]));
      if (r.rank === 1) {
        p.wins += 1;
        p.run += 1;
        p.bestWin = p.bestWin == null ? r.total : Math.min(p.bestWin, r.total);
        p.longest = Math.max(p.longest, p.run);
        if (p.wins === p.games) p.streak = p.wins; // seit dem neuesten Spiel noch nie verloren
      } else p.run = 0;
      people.set(key, p);
    }
  }
  return [...people.values()]
    .map(({ run, ...p }) => ({ ...p, average: p.points / p.games }))
    .sort((a, b) => b.wins - a.wins || a.average - b.average || a.name.localeCompare(b.name, 'de'));
}

/**
 * Persönliche Rekorde je Spieler als kurze Texte. Wer noch kein Spiel beendet hat, hat nichts zu überbieten.
 * Laufendes Spiel: nur was die letzte Runde geschafft hat. Beendetes Spiel: das ganze Spiel.
 */
export function records(games, game) {
  const others = games.filter((g) => g.id !== game.id);
  const before = new Map(leaderboard(others).map((p) => [p.key, p]));
  const over = isOver(game);
  const after = over ? new Map(leaderboard([game, ...others]).map((p) => [p.key, p])) : null;
  const won = over ? ranking(game).filter((r) => r.rank === 1) : [];
  return game.players.map((p, i) => {
    const old = before.get(personKey(p.name));
    if (!old || !game.rounds.length) return [];
    const list = [];
    const scores = game.rounds.map((r) => r.scores[i]);
    const now = over ? Math.min(...scores) : scores[scores.length - 1];
    const goal = over ? old.bestRound : Math.min(old.bestRound, ...scores.slice(0, -1));
    if (now < goal) list.push(`Beste Runde: ${minus(now)}`);
    const win = won.find((r) => r.index === i);
    if (win && old.bestWin != null && win.total < old.bestWin) list.push(`Bestes Endergebnis: ${minus(win.total)}`);
    const streak = after?.get(personKey(p.name)).streak ?? 0;
    if (streak > 1 && streak > old.longest) list.push(`${streak} Siege in Folge`);
    return list;
  });
}

/** Platz jedes Spielers nach jeder Runde */
function places(game) {
  return game.rounds.map((_, n) => {
    const sums = totals({ ...game, rounds: game.rounds.slice(0, n + 1) });
    return sums.map((s) => 1 + sums.filter((x) => x < s).length);
  });
}

/** Welche Situation beschreibt die letzte Runde am besten? Das Besondere zuerst. */
export function situation(game, i) {
  const n = game.rounds.length;
  if (!n) return null;
  const last = game.rounds[n - 1];
  const score = last.scores[i];
  const sums = totals(game);
  const others = sums.filter((_, k) => k !== i);
  const next = Math.min(...others);
  if (score < 0) return 'minus';
  if (score === 0) return 'zero';
  if (last.malus && last.finisher === i) return 'malus';
  if (isOver(game)) return sums[i] <= next ? 'won' : 'lost';
  if (sums[i] >= game.target * 0.8) return 'danger';
  const place = places(game);
  const moved = n > 1 ? place[n - 1][i] - place[n - 2][i] : 0;
  if (moved < 0) return 'up';
  if (next - sums[i] >= game.target * 0.15) return 'ahead';
  if (score >= 30) return 'big';
  if (last.finisher === i) return 'closed';
  if (score <= 5) return 'low';
  if (moved > 0) return 'down';
  if (others.includes(sums[i])) return 'tie';
  if (sums[i] < next) return 'first';
  if (sums[i] > Math.max(...others)) return 'last';
  return 'middle';
}

/** Alle Situationen, die spannendste zuerst: In dieser Reihenfolge laufen die Szenen in der Rangliste */
export const EXCITING = ['won', 'malus', 'minus', 'zero', 'danger', 'up', 'down', 'ahead', 'big', 'tie', 'last', 'closed', 'first', 'low', 'lost', 'middle'];

/** Kurzer Spruch zur letzten Runde, '' vor der ersten */
export function comment(game, i) {
  const kind = situation(game, i);
  return kind ? pick(kind, game, i) : '';
}

/** Spaß-Abzeichen am Spielende: bei Gleichstand für alle Besten, und niemand geht leer aus */
export function funBadges(game) {
  const n = game.rounds.length;
  if (!n) return [];
  const place = places(game);
  const people = game.players.map((_, i) => {
    const s = game.rounds.map((r) => r.scores[i]);
    const jump = { by: 0, from: 0, to: 0 };
    let worst = 0;
    for (const row of place) {
      worst = Math.max(worst, row[i]);
      if (worst - row[i] > jump.by) Object.assign(jump, { by: worst - row[i], from: worst, to: row[i] });
    }
    return {
      i, jump, low: Math.min(...s), high: Math.max(...s),
      cool: s.filter((x) => x <= 0).length, zeros: s.filter((x) => x === 0).length,
      malus: game.rounds.filter((r) => r.malus && r.finisher === i).length,
    };
  });
  const badges = [];
  const award = (icon, title, value, reason, allowed) => {
    const list = people.filter(allowed);
    const top = Math.max(...list.map(value));
    for (const p of list) if (value(p) === top) badges.push({ player: p.i, icon, title, reason: reason(p) });
  };
  // Anzahl entscheidet, bei gleicher Anzahl die niedrigste Runde
  award('👑', 'Minus-König', (p) => p.cool * 1000 - p.low, (p) => (p.zeros ? `${p.cool}× 0 Punkte oder weniger!` : `${p.cool}× Minuspunkte!`), (p) => p.cool > 0);
  award('🎲', 'Zocker des Abends', (p) => p.malus, (p) => `${p.malus}× den Malus ×2 kassiert!`, (p) => p.malus > 0);
  award('🛡️', 'Sicherheits-Profi', (p) => -p.high, (p) => `Nie mehr als ${minus(p.high)} Punkte!`, () => n > 1);
  award('🚀', 'Aufholjagd', (p) => p.jump.by, (p) => `Von Platz ${p.jump.from} auf Platz ${p.jump.to}!`, (p) => p.jump.by > 0);
  award('🎯', 'Konstant-Meister', (p) => p.low - p.high, (p) => (p.high === p.low ? 'Jede Runde gleich viele Punkte!' : `Nur ${p.high - p.low} Punkte Unterschied!`), () => n > 1);
  for (const p of people) {
    if (!badges.some((b) => b.player === p.i)) badges.push({ player: p.i, icon: '💪', title: 'Kämpferherz', reason: `Beste Runde: ${minus(p.low)} ${p.low === 1 ? 'Punkt' : 'Punkte'}` });
  }
  return badges;
}

// ---------- Glücksrad ----------
// Feld i liegt mit seiner Mitte bei i × 360°/n im Uhrzeigersinn, der Pfeil steht fest oben.

/** Feld unter dem Pfeil, wenn das Rad um turn Grad im Uhrzeigersinn gedreht ist */
export function segmentAt(turn, n) {
  const under = ((-turn % 360) + 360) % 360;
  return Math.round((under * n) / 360) % n;
}

/** Zieldrehung: jeder Spieler gleich wahrscheinlich, 5 bis 7 Umdrehungen, nie genau auf einer Grenze */
export function spinTarget(from, n, random = Math.random) {
  const field = Math.floor(random() * n);
  const inside = (random() - 0.5) * 0.8;
  const stop = -((field + inside) * 360) / n;
  const rest = (((stop - from) % 360) + 360) % 360;
  return from + 360 * (5 + Math.floor(random() * 2)) + rest;
}
