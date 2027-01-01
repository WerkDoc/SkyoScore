import test from 'node:test';
import assert from 'node:assert/strict';
import { parseScore, hasMalus, makeRound, totals, ranking, isOver, winners, leaderboard, records, comment, situation, EXCITING, funBadges, segmentAt, spinTarget } from '../js/logic.js';
import { SAYINGS } from '../js/sayings.js';

const game = (names, rounds, target = 100) => ({
  target, players: names.map((name, color) => ({ name, color })), rounds: rounds.map(([raw, f]) => makeRound(raw, f)),
});

test('Eingabe lesen', () => {
  assert.equal(parseScore(''), null);
  assert.equal(parseScore('-'), null);
  assert.equal(parseScore('0'), 0);
  assert.equal(parseScore('-3'), -3);
});

test('Malus: Beender hat nicht die wenigsten Punkte', () => {
  assert.deepEqual(makeRound([20, 5, 10], 0).scores, [40, 5, 10]);
});
test('kein Malus: Beender hat allein die wenigsten Punkte', () => {
  assert.deepEqual(makeRound([24, 12], 1).scores, [24, 12]);
});
test('Malus bei Gleichstand', () => assert.equal(hasMalus([8, 8], 0), true));
test('0 und negative Punkte werden nie verdoppelt', () => {
  assert.deepEqual(makeRound([0, -2], 0).scores, [0, -2]);
  assert.deepEqual(makeRound([-1, -4], 0).scores, [-1, -4]);
});
test('ohne Malus gespielt (kein Beender)', () => {
  assert.deepEqual(makeRound([20, 5], null), { finisher: null, malus: false, raw: [20, 5], scores: [20, 5] });
});
test('fehlende Eingaben lösen keinen Malus aus', () => assert.equal(hasMalus([20, null], 0), false));

test('Summen, Rangliste und Gleichstand', () => {
  const g = game(['A', 'B', 'C'], [[[20, 5, 5], 1], [[10, 4, 9], 1]]);
  assert.deepEqual(totals(g), [30, 14, 14]); // B: 5×2 + 4
  assert.deepEqual(ranking(g).map((r) => [r.name, r.rank]), [['B', 1], ['C', 1], ['A', 3]]);
  assert.deepEqual(winners(g), ['B', 'C']);
});

test('Spielende genau bei der Zielpunktzahl', () => {
  assert.equal(isOver(game(['A', 'B'], [])), false);
  assert.equal(isOver(game(['A', 'B'], [[[99, 1], 1]])), false);
  assert.equal(isOver(game(['A', 'B'], [[[100, 1], 1]])), true);
});

test('Ewige Rangliste fasst gleiche Namen zusammen', () => {
  const board = leaderboard([game(['Anna', 'Ben'], [[[1, 100], 0]]), game(['anna', 'Ben'], [[[100, 3], 1]]), game(['Ben', 'Cem'], [[[5, 120], 0]])]);
  assert.deepEqual(board.map((p) => [p.name, p.wins, p.games]), [['Ben', 2, 3], ['Anna', 1, 2], ['Cem', 0, 1]]);
  assert.equal(board[0].average, 36);
});

// Runden als [Punkte je Spieler, Beender, Malus]
const play = (id, names, rounds, target = 100) => ({ id, target, players: names.map((name, color) => ({ name, color })), rounds: rounds.map(([scores, finisher = null, malus = false]) => ({ finisher, malus, raw: scores, scores })) });

test('Rekorde und Serien aus alten Spielen, neuestes zuerst', () => {
  const games = [
    play('d', ['Ann', 'Bob'], [[[10, 100]]]), play('c', ['ann', 'Bob'], [[[-2, 101]]]),
    play('b', ['Ann', 'Bob'], [[[100, 5]]]), play('a', ['Ann', 'Bob'], [[[4, 100]]]),
  ];
  const ann = leaderboard(games).find((p) => p.key === 'ann');
  assert.deepEqual([ann.games, ann.wins, ann.streak, ann.longest, ann.bestRound, ann.bestWin], [4, 3, 2, 2, -2, -2]);
  const bob = leaderboard(games).find((p) => p.key === 'bob');
  assert.deepEqual([bob.streak, bob.longest, bob.bestWin], [0, 1, 5]);
  assert.equal(leaderboard([play('x', ['Cem', 'Bob'], [[[100, 2]]])]).find((p) => p.key === 'cem').bestWin, null);
});

test('Neue Rekorde', () => {
  const old = [play('a', ['Ann', 'Bob'], [[[5, 60]], [[9, 50]]])];
  assert.deepEqual(records([], play('z', ['Ann', 'Bob'], [[[-5, 3]]])), [[], []]); // erstes Spiel
  assert.deepEqual(records(old, play('b', ['Ann', 'Neu'], [[[3, -9]]])), [['Beste Runde: 3'], []]);
  assert.deepEqual(records(old, play('b', ['Ann', 'Bob'], [[[3, 60]], [[4, 9]]])), [[], ['Beste Runde: 9']]); // nur die letzte Runde
  const done = play('b', ['Ann', 'Bob'], [[[-2, 60]], [[8, 55]]]);
  const all = [['Beste Runde: −2', 'Bestes Endergebnis: 6', '2 Siege in Folge'], []];
  assert.deepEqual(records(old, done), all);
  assert.deepEqual(records([done, ...old], done), all); // schon im Archiv: zählt nicht gegen sich selbst
});

test('Sprüche: die passende Situation', () => {
  const at = (rounds, i) => situation(play('a', ['A', 'B', 'C'], rounds), i);
  assert.equal(at([], 0), null);
  assert.equal(at([[[-2, 5, 5]]], 0), 'minus');
  assert.equal(at([[[0, 5, 5]]], 0), 'zero');
  assert.equal(at([[[24, 5, 5], 0, true]], 0), 'malus');
  assert.equal(at([[[80, 75, 75]]], 0), 'danger');
  assert.equal(at([[[100, 85, 80]]], 1), 'lost'); // Spiel ist vorbei, keine Warnung mehr
  assert.equal(at([[[100, 85, 80]]], 2), 'won');
  assert.equal(at([[[20, 10, 30]], [[1, 20, 5]]], 0), 'up');
  assert.equal(at([[[20, 10, 30]], [[1, 20, 5]]], 1), 'down');
  assert.equal(at([[[5, 20, 30]]], 0), 'ahead');
  assert.equal(at([[[5, 20, 30]]], 2), 'big');
  assert.equal(at([[[6, 10, 12], 0]], 0), 'closed');
  assert.equal(at([[[5, 4, 12]]], 0), 'low');
  assert.equal(at([[[9, 9, 12]]], 0), 'tie');
  assert.equal(at([[[7, 10, 20]]], 0), 'first');
  assert.equal(at([[[7, 10, 20]]], 1), 'middle');
  assert.equal(at([[[7, 10, 20]]], 2), 'last');
});

test('Sprüche: Listen vollständig und ohne Wiederholung', () => {
  for (const [kind, list] of Object.entries(SAYINGS)) assert.ok(list.length >= 8 && list.length % 3, kind);
  assert.deepEqual([...EXCITING].sort(), Object.keys(SAYINGS).sort());
  const all = Object.values(SAYINGS).flat();
  for (const s of all) assert.match(s, / \p{Extended_Pictographic}\S*$|!$/u); // Emoji steht allein am Ende
  assert.equal(new Set(all).size, all.length);
  const names = [...'ABCDEFGH'];
  const round = [names.map(() => 9)];
  const g = play('a', names, [round]);
  assert.equal(new Set(names.map((_, i) => comment(g, i))).size, 8); // gleiche Lage, trotzdem jeder anders
  assert.equal(comment(g, 0), comment(g, 0)); // bleibt beim erneuten Öffnen gleich
  assert.notEqual(comment(g, 0), comment(play('a', names, [round, round]), 0));
  assert.equal(comment(play('a', names, []), 0), '');
  for (let n = 0; n < 8; n++) assert.ok(!comment(play(`x${n}`, ['A', 'B'], [[[80, 75]]]), 0).includes('{'));
});

test('Spaß-Abzeichen', () => {
  const g = play('a', ['A', 'B', 'C', 'D'], [[[30, 10, 20, 15]], [[-2, 24, 21, 40], 1, true], [[0, 30, 22, 50]]]);
  const list = funBadges(g).map((b) => [b.title, b.player, b.reason]);
  assert.deepEqual(list, [
    ['Minus-König', 0, '2× 0 Punkte oder weniger!'],
    ['Zocker des Abends', 1, '1× den Malus ×2 kassiert!'],
    ['Sicherheits-Profi', 2, 'Nie mehr als 22 Punkte!'],
    ['Aufholjagd', 0, 'Von Platz 4 auf Platz 1!'],
    ['Konstant-Meister', 2, 'Nur 2 Punkte Unterschied!'],
    ['Kämpferherz', 3, 'Beste Runde: 15 Punkte'],
  ]);
  assert.deepEqual(funBadges(play('a', ['A', 'B'], [[[5, 100]]])).map((b) => b.title), ['Kämpferherz', 'Kämpferherz']);
  assert.deepEqual(funBadges(play('a', ['A', 'B'], [])), []);
});

test('Glücksrad: Feld unter dem Pfeil', () => {
  assert.deepEqual([0, 90, 180, 270, 360, 44, 46, -46].map((t) => segmentAt(t, 4)), [0, 3, 2, 1, 0, 0, 3, 1]);
});

test('Glücksrad: gezogenes und angezeigtes Feld stimmen überein, alle gleich oft', () => {
  for (let n = 2; n <= 8; n++) {
    const hits = Array(n).fill(0);
    let from = 0;
    for (let k = 0; k < 4000; k++) {
      const draws = [(k % n + 0.5) / n, Math.random(), Math.random()];
      let i = 0;
      const to = spinTarget(from, n, () => draws[i++]);
      assert.equal(segmentAt(to, n), k % n);
      assert.equal(segmentAt(to % 360, n), k % n);
      assert.ok(to - from >= 1800 && to - from < 2520);
      // Abstand zur nächsten Feldgrenze: mindestens 10 % eines Feldes
      const pos = ((((-to % 360) + 360) % 360) * n) / 360;
      assert.ok(Math.abs(pos - Math.round(pos)) < 0.401);
      hits[segmentAt(spinTarget(from, n), n)]++;
      from = to % 360;
    }
    assert.ok(Math.min(...hits) > (4000 / n) * 0.75, `${n} Spieler: ${hits}`);
  }
});
