import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTitleScene } from '../src/title-scene.js';
import { createAgentVisual, disposeVisual } from '../src/visuals.js';

function snapshot(scene) {
  const values = [];
  scene.traverse((object) => {
    values.push(...object.position.toArray(), ...object.quaternion.toArray(), ...object.scale.toArray());
    if (object.geometry?.attributes.position) values.push(...object.geometry.attributes.position.array);
    if (object.geometry?.attributes.normal) values.push(...object.geometry.attributes.normal.array);
  });
  return values;
}

function projectedBounds(object, camera) {
  const bounds = new THREE.Box3();
  object.traverseVisible((part) => {
    if (!part.geometry) return;
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    const { min, max } = part.geometry.boundingBox;
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          bounds.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(part.matrixWorld).project(camera));
        }
      }
    }
  });
  return bounds;
}

test('the real hero, supports and opposing construct frame the fracture to the right of the menu', () => {
  const title = createTitleScene({ aspect: 16 / 9 });
  try {
    assert.ok(title.scene.isScene);
    assert.ok(title.camera.isPerspectiveCamera);
    const actors = [
      title.scene.getObjectByName('kadji-signal-knight'),
      title.scene.getObjectByName('glasshouse-blue-operator'),
      title.scene.getObjectByName('glasshouse-green-operator'),
      title.scene.getObjectByName('signal-war-boss-construct'),
    ];
    assert.ok(actors.every(Boolean));
    assert.equal(actors[0].userData.hero, true);
    const fracture = title.scene.getObjectByName('fractured-signal-boundary');
    assert.ok(fracture.children.length >= 3);
    for (const aspect of [16 / 9, 4 / 3, 21 / 9, 9 / 16]) {
      title.resize(aspect);
      title.scene.updateMatrixWorld(true);
      for (const subject of [...actors, fracture]) {
        const bounds = projectedBounds(subject, title.camera);
        assert.ok(bounds.min.x > -0.1, `${subject.name} intrudes into the left 45% at ${aspect}`);
        assert.ok(bounds.max.x < 1.05, `${subject.name} is cropped at ${aspect}`);
        assert.ok(bounds.min.y > -1 && bounds.max.y < 1, `${subject.name} is vertically cropped`);
        assert.ok(bounds.min.z > -1 && bounds.max.z < 1, 'subjects remain inside camera clipping planes');
      }
    }
    title.resize(16 / 9);
    const hero = projectedBounds(actors[0], title.camera);
    assert.ok(hero.max.y - hero.min.y > 0.7, 'the hero reads as a close-up, not a distant gameplay unit');
    assert.ok(actors[3].position.z < actors[0].position.z, 'the adversary looms across the glass in a deeper layer');
    title.resize(0);
    assert.ok(title.camera.projectionMatrix.elements.every(Number.isFinite));
  } finally {
    title.dispose();
  }
});

test('zero or invalid deltas freeze the entire animated tableau, including its pooled geometry', () => {
  const title = createTitleScene({ aspect: 16 / 9 });
  try {
    const first = snapshot(title.scene);
    title.update(0, 0);
    title.update(-100, -0.016);
    assert.deepEqual(snapshot(title.scene), first, 'startup and backwards timestamps cannot move the first frame');
    for (let i = 0; i < 10; i++) title.update(i / 60, 1 / 60);
    const advanced = snapshot(title.scene);
    assert.notDeepEqual(advanced, first, 'positive deltas animate the authored pose');
    const dust = title.scene.getObjectByName('suspended-signal-dust');
    const dustArray = dust.geometry.attributes.position.array;
    for (const [time, dt] of [[1000, 0], [-1000, 0], [NaN, NaN], [Infinity, Infinity]]) title.update(time, dt);
    assert.deepEqual(snapshot(title.scene), advanced);
    title.update(-1000, 1 / 60);
    title.update(NaN, 1 / 60);
    assert.ok(snapshot(title.scene).every(Number.isFinite));
    assert.equal(dust.geometry.attributes.position.array, dustArray, 'the particle pool is never reallocated');
  } finally {
    title.dispose();
  }
});

test('Blue stands in clear view rather than behind Kadji or the cape', () => {
  const title = createTitleScene({ aspect: 16 / 9 });
  try {
    title.scene.updateMatrixWorld(true);
    const blue = title.scene.getObjectByName('glasshouse-blue-operator');
    const hero = title.scene.getObjectByName('kadji-signal-knight');
    const ray = new THREE.Raycaster();
    for (const height of [0.6, 1.15, 1.65]) {
      const point = blue.localToWorld(new THREE.Vector3(0, height, 0));
      const direction = point.clone().sub(title.camera.position);
      ray.set(title.camera.position, direction.clone().normalize());
      ray.far = direction.length() - 0.1;
      assert.equal(ray.intersectObject(hero, true).length, 0, `Blue is occluded at height ${height}`);
    }
  } finally { title.dispose(); }
});

test('reduced motion is a complete static composition, not a collapsed support arrival pose', () => {
  const title = createTitleScene({ aspect: 16 / 9, reducedMotion: true });
  try {
    const before = snapshot(title.scene);
    for (let i = 0; i < 20; i++) title.update(100 + i, 0.05);
    assert.deepEqual(snapshot(title.scene), before);
    for (const role of ['blue', 'green']) {
      const operator = title.scene.getObjectByName(`glasshouse-${role}-operator`);
      assert.equal(operator.scale.y, operator.scale.x);
      assert.ok(operator.visible);
    }
  } finally {
    title.dispose();
  }
});

test('disposal releases private resources once, without touching gameplay materials or the borrowed HDR map', () => {
  const environmentMap = new THREE.Texture();
  const gameplayHero = createAgentVisual('red', true);
  const sharedMaterials = new Set();
  gameplayHero.traverse((object) => {
    for (const material of object.material ? [].concat(object.material) : []) sharedMaterials.add(material);
  });
  let borrowedDisposals = 0;
  environmentMap.addEventListener('dispose', () => borrowedDisposals++);
  for (const material of sharedMaterials) material.addEventListener('dispose', () => borrowedDisposals++);
  const title = createTitleScene({ aspect: 16 / 9, environmentMap });
  const resources = new Set();
  const geometries = new Set();
  const materials = new Set();
  title.scene.traverse((object) => {
    if (object.geometry) {
      resources.add(object.geometry);
      geometries.add(object.geometry);
    }
    for (const material of object.material ? [].concat(object.material) : []) {
      assert.ok(!sharedMaterials.has(material), 'the title never owns gameplay materials');
      resources.add(material);
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  assert.equal(title.scene.environment, environmentMap);
  assert.ok(geometries.size < 120, 'architecture and particles share geometry');
  assert.ok(materials.size < 60, 'the tableau has a bounded material budget');
  const disposals = new Map();
  for (const resource of resources) {
    disposals.set(resource, 0);
    resource.addEventListener('dispose', () => disposals.set(resource, disposals.get(resource) + 1));
  }
  title.dispose();
  title.dispose();
  assert.equal(title.scene.children.length, 0);
  assert.equal(title.scene.environment, null);
  for (const count of disposals.values()) assert.equal(count, 1);
  assert.equal(borrowedDisposals, 0);
  assert.doesNotThrow(() => { title.update(1, 0.016); title.resize(2); });
  disposeVisual(gameplayHero);
  environmentMap.dispose();
});
