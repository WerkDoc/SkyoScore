// Spielregeln und Auswertung – ohne DOM, damit alles testbar ist (tests/logic.test.mjs)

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

/** Ewige Rangliste über alle beendeten Spiele (gleicher Name = gleiche Person) */
export function leaderboard(games) {
  const people = new Map();
  for (const game of games) {
    for (const r of ranking(game)) {
      const key = r.name.toLocaleLowerCase('de');
      const p = people.get(key) || { name: r.name, color: r.color, games: 0, wins: 0, points: 0, best: Infinity };
      p.games += 1;
      if (r.rank === 1) p.wins += 1;
      p.points += r.total;
      p.best = Math.min(p.best, r.total);
      people.set(key, p);
    }
  }
  return [...people.values()]
    .map((p) => ({ ...p, average: p.points / p.games }))
    .sort((a, b) => b.wins - a.wins || a.average - b.average || a.name.localeCompare(b.name, 'de'));
}
