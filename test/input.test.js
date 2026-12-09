import test from 'node:test';
import assert from 'node:assert/strict';
import { getKeyAction, getMovementInput } from '../src/input.js';

test('1 deploys Swarm, E remains Pulse, and S is no longer an ability key', () => {
  assert.equal(getKeyAction('Digit1'), 'swarm');
  assert.equal(getKeyAction('Numpad1'), 'swarm');
  assert.equal(getKeyAction('KeyE'), 'pulse');
  assert.equal(getKeyAction('KeyS'), null);
});

test('WASD and arrows move consistently, with X preserved only as a backward alias', () => {
  assert.deepEqual(getMovementInput(new Set(['KeyS'])), { forward: -1, strafe: 0 });
  assert.deepEqual(getMovementInput(new Set(['KeyS', 'KeyD'])), { forward: -1, strafe: 1 });
  assert.deepEqual(getMovementInput(new Set(['KeyW', 'KeyS'])), { forward: 0, strafe: 0 });
  assert.deepEqual(getMovementInput(new Set(['KeyS', 'KeyX', 'ArrowDown'])), { forward: -1, strafe: 0 });
  assert.deepEqual(getMovementInput(new Set(['ArrowUp', 'ArrowLeft'])), { forward: 1, strafe: -1 });
});
