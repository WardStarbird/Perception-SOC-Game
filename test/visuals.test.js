import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getFrameDelta, createIsometricCamera, positionIsometricCamera, resizeIsometricCamera, createCombatEffects, createAgentVisual, animateAgent, createThreatVisual, animateThreat, disposeVisual } from '../src/visuals.js';
import { THREATS } from '../src/game.js';

test('startup and backwards frame timestamps cannot drive data paths outside their valid range', () => {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(8, 0, 0), new THREE.Vector3(8, 0, -7),
  ]);
  let time = 0;
  for (const [timestamp, previous] of [[0, null], [0, 20], [16, 0], [10000, 16]]) {
    const dt = getFrameDelta(timestamp, previous);
    assert.ok(dt >= 0 && dt <= 0.05);
    time += dt;
    assert.ok(path.getPoint((time * 0.12) % 1).toArray().every(Number.isFinite));
  }
  assert.equal(getFrameDelta(0, null), 0);
  assert.equal(getFrameDelta(0, 20), 0);
});

test('the game camera projects all three world axes with equal scale and 120-degree separation', () => {
  const camera = createIsometricCamera(16 / 9);
  const target = new THREE.Vector3(4.5, 0, 10);
  positionIsometricCamera(camera, target);
  const origin = target.clone().project(camera);
  const vectors = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map((axis) => {
    const point = target.clone().add(axis).project(camera).sub(origin);
    return new THREE.Vector2(point.x * 16 / 9, point.y);
  });
  const lengths = vectors.map((vector) => vector.length());
  assert.ok(Math.max(...lengths) / Math.min(...lengths) < 1.000001);
  for (let i = 0; i < 3; i++) {
    const cosine = vectors[i].dot(vectors[(i + 1) % 3]) / (lengths[i] * lengths[(i + 1) % 3]);
    assert.ok(Math.abs(cosine + 0.5) < 0.000001);
  }
  resizeIsometricCamera(camera, 4 / 3, 11);
  const projected = target.clone().project(camera);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(projected.x, projected.y), camera);
  const picked = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  assert.ok(picked.distanceTo(target) < 0.000001);
});

test('pooled combat effects freeze when paused, expire, and release their scene resources', () => {
  const scene = new THREE.Scene();
  const effects = createCombatEffects(scene);
  effects.shot({ from: { x: 0, y: 1, z: 0 }, to: { x: 3, y: 1, z: 0 } }, 0xff776d);
  effects.pulse({ x: 0, z: 0 }, 0x76b9ff, 3);
  effects.shot({ from: { x: 0, y: 1, z: 0 }, to: { x: 2, y: 1, z: 0 } }, 0x8edaae, 'green');
  const count = effects.activeCount();
  assert.ok(count > 0);
  effects.update(0);
  assert.equal(effects.activeCount(), count);
  effects.update(2);
  assert.equal(effects.activeCount(), 0);
  effects.dispose();
  assert.equal(scene.children.length, 0);
});

test('pausing preserves a walking character pose rather than snapping it to idle', () => {
  const actor = createAgentVisual('red', true);
  animateAgent(actor, 1, 0.1, true, 0.4, false);
  const pose = () => {
    const values = [];
    actor.traverse((part) => values.push(...part.position.toArray(), part.rotation.x, part.rotation.y, part.rotation.z, ...part.scale.toArray()));
    return values;
  };
  const before = pose();
  animateAgent(actor, 1, 0, false, 0.4, false);
  assert.deepEqual(pose(), before);
  disposeVisual(actor);
});

test('every threat profile has a valid animated silhouette and an attack-intent visual', () => {
  for (const type of Object.keys(THREATS)) {
    const visual = createThreatVisual(type);
    animateThreat(visual, { type, attacking: true, attackTimer: 1 }, 2, 0.1, false);
    assert.equal(visual.userData.warning.visible, true);
    const bounds = new THREE.Box3().setFromObject(visual);
    assert.ok(!bounds.isEmpty());
    assert.ok([...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite));
    assert.ok(visual.userData.rotors.length > 0);
    disposeVisual(visual);
  }
});
