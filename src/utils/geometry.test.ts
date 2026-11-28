import test from 'node:test';
import assert from 'node:assert/strict';
import { alignBoxes, computeSmartSnap, distributeBoxes, snapValueToGrid } from './geometry';

test('alignBoxes aligns multiple boxes to left, center, and bottom', () => {
  const boxes = [
    { id: 'a', x: 50, y: 20, width: 100, height: 40 },
    { id: 'b', x: 150, y: 100, width: 200, height: 60 },
  ];

  const leftAligned = alignBoxes(boxes, 'left');
  assert.equal(leftAligned.a.x, 50);
  assert.equal(leftAligned.b.x, 50);

  const centerAligned = alignBoxes(boxes, 'center');
  // span is 50..350 -> center 200
  assert.equal(centerAligned.a.x, 150);
  assert.equal(centerAligned.b.x, 100);

  const bottomAligned = alignBoxes(boxes, 'bottom');
  // maxY = 160
  assert.equal(bottomAligned.a.y, 120);
  assert.equal(bottomAligned.b.y, 100);
});

test('alignBoxes centers a single box within canvas dimensions', () => {
  const res = alignBoxes([{ id: 'solo', x: 10, y: 10, width: 200, height: 100 }], 'center', 960, 540);
  assert.equal(res.solo.x, 380);
});

test('distributeBoxes spaces 3+ boxes evenly horizontally', () => {
  const boxes = [
    { id: '1', x: 0, y: 10, width: 100, height: 50 },
    { id: '2', x: 120, y: 10, width: 100, height: 50 },
    { id: '3', x: 400, y: 10, width: 100, height: 50 },
  ];
  const dist = distributeBoxes(boxes, 'horizontal');
  assert.equal(dist['1'].x, 0);
  assert.equal(dist['2'].x, 200);
  assert.equal(dist['3'].x, 400);
});

test('snapValueToGrid and computeSmartSnap snap accurately', () => {
  assert.equal(snapValueToGrid(37, 20), 40);
  const snap = computeSmartSnap(
    { id: 'm', x: 432, y: 100, width: 100, height: 50 },
    [],
    960,
    540,
    6
  );
  // center of m is 432 + 50 = 482, within 6px of canvas center 480
  assert.equal(snap.x, 430);
  assert.equal(snap.guides.length, 1);
  assert.equal(snap.guides[0].orientation, 'vertical');
  assert.equal(snap.guides[0].position, 480);
});
