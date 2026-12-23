import test from 'node:test';
import assert from 'node:assert/strict';
import { parseScore, hasMalus, makeRound, totals, ranking, isOver, winners, leaderboard } from '../js/logic.js';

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
