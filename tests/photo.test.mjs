import test from 'node:test';
import assert from 'node:assert/strict';
import { startCrop, moveCrop } from '../js/photo.js';

const mid = { x: 0.5, y: 0.5 };

test('Startausschnitt: größtes Quadrat, im Hochformat etwas über der Mitte', () => {
  assert.deepEqual(startCrop(400, 300), { x: 50, y: 0, side: 300 });
  assert.deepEqual(startCrop(300, 400), { x: 0, y: 35, side: 300 });
});

test('Schieben: das Foto folgt dem Finger, aber nicht über den Rand', () => {
  const crop = { x: 100, y: 100, side: 100 };
  assert.deepEqual(moveCrop(400, 400, crop, mid, { x: 0.7, y: 0.4 }), { x: 80, y: 110, side: 100 });
  assert.deepEqual(moveCrop(400, 400, crop, mid, { x: 9, y: -9 }), { x: 0, y: 300, side: 100 });
});

test('Zoomen: die Stelle unter den Fingern bleibt stehen', () => {
  const at = { x: 0.25, y: 0.75 };
  const next = moveCrop(400, 400, { x: 100, y: 100, side: 200 }, at, at, 2);
  assert.deepEqual(next, { x: 125, y: 175, side: 100 });
});

test('Zoomen: höchstens vierfach und nie kleiner als die Ansicht', () => {
  const crop = startCrop(400, 400);
  assert.equal(moveCrop(400, 400, crop, mid, mid, 99).side, 100);
  assert.deepEqual(moveCrop(400, 400, { x: 300, y: 300, side: 100 }, mid, mid, 0.01), { x: 0, y: 0, side: 400 });
});
