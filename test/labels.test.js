import test from 'node:test';
import assert from 'node:assert/strict';
import { placeWorldLabel } from '../src/labels.js';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test('four incoming markers fit inside the viewport without covering controls, story, or each other', () => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }]) {
    const occupied = [
      { x: 0, y: 0, width: viewport.width, height: 85 },
      { x: viewport.width - 155, y: 145, width: 120, height: 40 },
      { x: 30, y: viewport.height - 280, width: 330, height: 130 },
      { x: viewport.width / 2 - 245, y: viewport.height - 145, width: 490, height: 130 },
    ];
    for (let index = 0; index < 4; index++) {
      const placement = placeWorldLabel({ x: viewport.width + 200, y: 130 }, { width: 190, height: 88 }, viewport, occupied);
      assert.equal(placement.obscured, false);
      assert.ok(placement.x >= 0 && placement.x + placement.width <= viewport.width);
      assert.ok(placement.y >= 0 && placement.y + placement.height <= viewport.height);
      assert.ok(occupied.every((rect) => !overlaps(placement, rect)));
      occupied.push(placement);
    }
  }
});

test('an unobstructed label stays anchored, while an impossible viewport explicitly culls it', () => {
  const anchored = placeWorldLabel({ x: 600, y: 400 }, { width: 160, height: 55 }, { width: 1280, height: 720 }, []);
  assert.equal(anchored.displaced, false);
  assert.deepEqual({ x: anchored.x, y: anchored.y }, { x: 520, y: 345 });
  assert.equal(placeWorldLabel({ x: 10, y: 10 }, { width: 190, height: 88 }, { width: 100, height: 80 }, []).obscured, true);
});
