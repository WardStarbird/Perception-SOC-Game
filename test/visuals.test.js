import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getFrameDelta, createIsometricCamera, positionIsometricCamera, resizeIsometricCamera, createCombatEffects, createAgentVisual, animateAgent, createThreatVisual, animateThreat, disposeVisual } from '../src/visuals.js';
import { createDatacenter } from '../src/datacenter.js';
import { ASSET_DEFINITIONS, CORE_DEFINITION, OBSTACLES, ROLES, THREATS } from '../src/game.js';
import { createDuelChamber } from '../src/duel-chamber.js';
import { createAttackTell, updateAttackTell } from '../src/attack-tells.js';

function snapshotPose(object) {
  const values = [];
  object.traverse((part) => {
    values.push(...part.position.toArray(), part.rotation.x, part.rotation.y, part.rotation.z, ...part.scale.toArray());
    if (part.isInstancedMesh) values.push(...part.instanceMatrix.array);
  });
  return values;
}

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse((object) => {
    if (object.geometry) resources.add(object.geometry);
    for (const material of object.material ? [].concat(object.material) : []) {
      resources.add(material);
      if (material.map) resources.add(material.map);
    }
  });
  for (const resource of resources) resource.dispose();
  scene.clear();
}

function standardDatacenter() {
  const scene = new THREE.Scene();
  // Deliberately has no WebGL context, extensions, or HDR renderer methods.
  const renderer = { shadowMap: {}, capabilities: { getMaxAnisotropy: () => 1 } };
  const environment = createDatacenter(scene, renderer, false);
  scene.updateMatrixWorld(true);
  return { scene, environment, renderer };
}

test('attack tells visibly connect each archetype to its attacked resource and distinguish cables from sprays', () => {
  for (const type of Object.keys(THREATS)) {
    const tell = createAttackTell(type);
    const enemy = { type, x: -8, z: -14, attacking: true, targetId: 'identity' };
    const target = { x: -8, z: -7, height: 2.6 };
    updateAttackTell(tell, enemy, target, 0.7, 0.1);
    assert.ok(tell.visible);
    for (const path of tell.userData.paths) {
      assert.deepEqual(path.getPoint(0).toArray(), [-8, 1.3, -14]);
      assert.ok(path.getPoint(1).distanceTo(new THREE.Vector3(-8, 1.3, -7)) < 0.81);
    }
    if (type === 'shell') assert.equal(tell.userData.cable.geometry.type, 'TubeGeometry');
    if (type === 'ioc') {
      assert.equal(tell.userData.paths.length, 3);
      assert.equal(new Set(tell.userData.paths.map((path) => path.getPoint(1).toArray().join())).size, 3);
    }
    const pose = snapshotPose(tell);
    updateAttackTell(tell, enemy, target, 0.7, 0);
    assert.deepEqual(snapshotPose(tell), pose);
    updateAttackTell(tell, enemy, target, 0.7, 0.2);
    assert.notDeepEqual(snapshotPose(tell), pose);
    updateAttackTell(tell, enemy, target, 0.7, 1, true);
    const reduced = snapshotPose(tell);
    updateAttackTell(tell, enemy, target, 0.7, 3, true);
    assert.deepEqual(snapshotPose(tell), reduced);
    enemy.attacking = false;
    updateAttackTell(tell, enemy, target, 0, 0.1);
    assert.equal(tell.visible, false);
    disposeVisual(tell);
  }
});

test('retargeting a web-shell cable releases its previous tube geometry', () => {
  const tell = createAttackTell('shell');
  const attacker = { x: 8, z: -15, attacking: true, targetId: 'app' };
  updateAttackTell(tell, attacker, { x: 8, z: -7, height: 2.6 }, 0.5, 0.1);
  let released = 0;
  const previous = tell.userData.cable.geometry;
  previous.addEventListener('dispose', () => released++);
  updateAttackTell(tell, attacker, { x: 0, z: 0, height: 3.2 }, 0.5, 0.1);
  assert.equal(released, 1);
  assert.notEqual(tell.userData.cable.geometry, previous);
  disposeVisual(tell);
});

test('Blue and Green rendered signals have strongly separated saturated hues', () => {
  const blue = createAgentVisual('blue');
  const green = createAgentVisual('green');
  const a = blue.userData.halo.material.color.getHSL({});
  const b = green.userData.halo.material.color.getHSL({});
  const hueDistance = Math.min(Math.abs(a.h - b.h), 1 - Math.abs(a.h - b.h));
  assert.ok(hueDistance > 0.3 && a.s > 0.65 && b.s > 0.65);
  disposeVisual(blue); disposeVisual(green);
});

test('compact server signals use the same unique colors as their numbered health controls', () => {
  const { scene, environment } = standardDatacenter();
  const colors = new Set();
  for (const asset of [CORE_DEFINITION, ...ASSET_DEFINITIONS]) {
    const signal = environment.serviceSignals.get(asset.id);
    assert.equal(signal.material.color.getHexString(), asset.color.slice(1));
    assert.ok(signal.label.scale.x < 1, 'markers must not become large floating cards');
    colors.add(signal.material.color.getHexString());
  }
  assert.equal(colors.size, 5);
  environment.update(0, 0, [], 100, { wave: 1 });
  assert.ok(environment.serviceSignals.get('data').material.opacity < 0.2);
  environment.update(0, 0, [], 100, { wave: 2 });
  assert.ok(environment.serviceSignals.get('data').material.opacity > 0.8);
  disposeScene(scene);
});

test('the duel chamber has its own arena and only the Core as an interactive resource', () => {
  const chamber = createDuelChamber();
  assert.equal(chamber.group.visible, false);
  assert.deepEqual(chamber.blockers.map((object) => object.userData.assetId), ['core']);
  const bounds = new THREE.Box3().setFromObject(chamber.group);
  assert.ok(bounds.max.x >= 16 && bounds.min.x <= -16);
  const scene = new THREE.Scene();
  scene.add(chamber.group);
  disposeScene(scene);
});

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
  assert.throws(() => getFrameDelta(NaN, null), TypeError);
  assert.throws(() => getFrameDelta(1, Infinity), TypeError);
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
  const before = snapshotPose(actor);
  animateAgent(actor, 1, 0, false, 0.4, false);
  assert.deepEqual(snapshotPose(actor), before);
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

test('operator rigs retain casting and recoil controls while the hero has a larger friendly silhouette', () => {
  const hero = createAgentVisual('red', true);
  const ally = createAgentVisual('red');
  const parented = (object) => {
    while (object && object !== hero) object = object.parent;
    return object === hero;
  };
  hero.userData.casting = 0.5;
  hero.userData.recoil = 1;
  animateAgent(hero, 1, 0.016, false, 0, false);
  animateAgent(ally, 1, 1, false, 0, false);
  for (const part of [hero.userData.torso, hero.userData.tool, hero.userData.cape, ...hero.userData.legs, ...hero.userData.arms]) {
    assert.ok(parented(part), 'controller-driven and animated parts stay in the rendered rig');
  }
  assert.ok(hero.userData.castRing.visible);
  assert.ok(hero.userData.tool.position.z < 0.32);
  const heroBounds = new THREE.Box3().setFromObject(hero).getSize(new THREE.Vector3());
  const allyBounds = new THREE.Box3().setFromObject(ally).getSize(new THREE.Vector3());
  assert.ok(heroBounds.x > allyBounds.x * 1.2);
  assert.ok(heroBounds.y > allyBounds.y * 1.2);
  const castOpacity = hero.userData.castRing.material.opacity;
  animateAgent(hero, 100, 0, true, 2, false);
  assert.equal(hero.userData.castRing.material.opacity, castOpacity);
  animateAgent(hero, 2, 1, false, 0, false);
  assert.equal(hero.userData.castRing.visible, false);
  assert.equal(hero.userData.recoil, 0);
  disposeVisual(hero);
  disposeVisual(ally);
});

test('reduced motion removes gait, cape flutter and arrival scaling without hiding support commands', () => {
  for (const role of Object.keys(ROLES)) {
    const actor = createAgentVisual(role, true);
    actor.userData.casting = 0.5;
    animateAgent(actor, 11, 0.016, true, 0.8, true);
    assert.ok(actor.userData.castRing.visible);
    assert.ok(actor.userData.arms[0].rotation.x < -0.5);
    assert.ok(actor.userData.legs.every((leg) => leg.rotation.x === 0));
    assert.equal(actor.userData.torso.rotation.z, 0);
    assert.equal(actor.userData.tool.rotation.x, 0);
    const positions = actor.userData.cape.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) assert.equal(positions.getZ(i), 0);
    disposeVisual(actor);
  }
  const ally = createAgentVisual('blue');
  animateAgent(ally, 1, 0.016, true, 0, true);
  assert.equal(ally.scale.y, ally.userData.scale);
  disposeVisual(ally);
});

test('attack charge fills toward impact, stays legible in reduced motion, and freezes on pause', () => {
  for (const type of Object.keys(THREATS)) {
    const visual = createThreatVisual(type);
    const enemy = { type, attacking: true, attackTimer: 1.8 };
    animateThreat(visual, enemy, 0, 0.016, true);
    const earlyCount = visual.userData.chargeArc.geometry.drawRange.count;
    enemy.attackTimer = 0.1;
    animateThreat(visual, enemy, 0, 0.016, true);
    assert.ok(visual.userData.chargeArc.visible);
    assert.ok(visual.userData.chargeArc.geometry.drawRange.count > earlyCount);
    const pose = snapshotPose(visual);
    const opacity = visual.userData.warning.material.opacity;
    const drawCount = visual.userData.chargeArc.geometry.drawRange.count;
    enemy.attacking = false;
    animateThreat(visual, enemy, 20, 0, false);
    assert.deepEqual(snapshotPose(visual), pose);
    assert.equal(visual.userData.warning.material.opacity, opacity);
    assert.equal(visual.userData.chargeArc.geometry.drawRange.count, drawCount);
    assert.ok(visual.userData.warning.visible);
    animateThreat(visual, enemy, 20, 0.016, true);
    assert.equal(visual.userData.warning.visible, false);
    assert.equal(visual.userData.chargeArc.visible, false);
    disposeVisual(visual);
  }
});

test('legacy controller tints produce distinct hostile and friendly Red fire without HDR', () => {
  const scene = new THREE.Scene();
  const effects = createCombatEffects(scene, true);
  const action = { from: { x: 0, y: 1, z: 0 }, to: { x: 4, y: 1, z: 0 } };
  effects.shot(action, ROLES.red.color, 'red');
  effects.shot(action, THREATS.ttp.color);
  effects.update(0);
  const tracers = scene.getObjectByName('signal-tracers');
  const friendly = new THREE.Color();
  const hostile = new THREE.Color();
  tracers.getColorAt(0, friendly);
  tracers.getColorAt(1, hostile);
  assert.ok(hostile.b > friendly.b * 1.4, 'hostile fire shifts to magenta, not friendly coral');
  assert.ok(friendly.g > hostile.g * 1.4);
  assert.ok([friendly.r, friendly.g, friendly.b, hostile.r, hostile.g, hostile.b].every((value) => value >= 0 && value <= 1));
  effects.dispose();
});

test('combat pools remain bounded under swarm load, preserve pause matrices, and clear every effect', () => {
  const scene = new THREE.Scene();
  const effects = createCombatEffects(scene);
  const objects = [...scene.children];
  const action = { from: { x: 0, z: 0 }, to: { x: 5, z: 3 } };
  for (let i = 0; i < 250; i++) {
    effects.shot(action, ROLES.green.color, 'green');
    effects.hit(action.to, THREATS.shell.color, true);
    effects.arrival(action.to, ROLES.blue.color);
  }
  effects.update(0.016);
  assert.deepEqual(scene.children, objects);
  assert.ok(effects.activeCount() > 0);
  const pose = snapshotPose(scene);
  effects.update(0);
  assert.deepEqual(snapshotPose(scene), pose);
  for (const object of scene.children) if (object.isInstancedMesh) {
    assert.ok([...object.instanceMatrix.array].every(Number.isFinite));
  }
  effects.clear();
  assert.equal(effects.activeCount(), 0);
  for (const object of scene.children) if (object.isInstancedMesh) {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      assert.ok(matrix.elements[0] === 0);
      assert.ok(matrix.elements[5] === 0);
      assert.ok(matrix.elements[10] === 0);
    }
  }
  effects.dispose();
  assert.equal(scene.children.length, 0);
});

test('reduced-motion repair and arrival keep static visual confirmation instead of particle motion', () => {
  const scene = new THREE.Scene();
  const effects = createCombatEffects(scene, true);
  effects.arrival({ x: 1, z: 2 }, ROLES.blue.color);
  effects.shot({ from: { x: 0, z: 0 }, to: { x: 1, z: 2 } }, ROLES.green.color, 'green');
  effects.update(0.1);
  const mote = scene.children.find((object) => object.isSprite && object.visible);
  assert.ok(mote, 'a visible repair cross remains available without motion');
  const position = mote.position.clone();
  effects.update(0.1);
  assert.deepEqual(mote.position, position);
  effects.update(2);
  assert.equal(effects.activeCount(), 0);
  effects.dispose();
});

test('standard-lighting diorama preserves every asset and blocker coordinate without requiring HDR', () => {
  const { scene, environment, renderer } = standardDatacenter();
  assert.equal(scene.environment, null);
  assert.ok(Number.isFinite(renderer.shadowMap.type), 'shadow configuration must not reference a removed Three.js constant');
  assert.equal(environment.blockers.length, OBSTACLES.length + 1);
  for (const [index, obstacle] of OBSTACLES.entries()) {
    const blocker = environment.blockers[index];
    assert.deepEqual(blocker.position.toArray(), [obstacle.x, obstacle.height / 2, obstacle.z]);
    assert.deepEqual([
      blocker.geometry.parameters.width, blocker.geometry.parameters.height, blocker.geometry.parameters.depth,
    ], [obstacle.width, obstacle.height, obstacle.depth]);
    const asset = ASSET_DEFINITIONS.find((entry) => entry.x === obstacle.x && entry.z === obstacle.z);
    assert.equal(blocker.userData.assetId, asset?.id);
  }
  const core = environment.blockers.at(-1);
  assert.equal(core.userData.assetId, 'core');
  assert.deepEqual(core.position.toArray(), [0, 1.7, 0]);
  assert.equal(core.geometry.parameters.radiusTop, 1.85);
  assert.equal(core.geometry.parameters.height, 3.4);
  environment.update(0, getFrameDelta(0, null), ASSET_DEFINITIONS.map((asset) => ({ ...asset, health: 100 })), 100, {});
  assert.ok(snapshotPose(scene).every(Number.isFinite));
  disposeScene(scene);
});

test('vault roof surfaces stay dark satin while narrow signal windows retain their light', () => {
  const { scene } = standardDatacenter();
  const luminance = (color) => color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  for (const [index, obstacle] of OBSTACLES.entries()) {
    const meshes = scene.children.filter((object) =>
      object.isInstancedMesh && object.name.startsWith(`glasshouse-${index}-`));
    const finishes = [];
    for (const mesh of meshes) for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.decompose(position, rotation, scale);
      if (position.y > obstacle.height - 0.12 && scale.x > obstacle.width - 0.4 && scale.z > obstacle.depth - 0.6) {
        finishes.push(mesh.material);
      }
    }
    assert.ok(finishes.length >= 2, 'both the broad lid and its inset retain controlled finishes');
    const frameLuminance = Math.max(...meshes.map((mesh) =>
      mesh.material.isMeshStandardMaterial ? luminance(mesh.material.color) : 0));
    for (const material of finishes) {
      assert.ok(material.isMeshStandardMaterial);
      assert.equal(material.emissive.getHex(), 0);
      assert.ok(material.roughness >= 0.6);
      assert.ok(luminance(material.color) < frameLuminance * 0.2, 'broad roofs must not compete with ivory trim');
    }
    assert.ok(meshes.some((mesh) => mesh.material.isMeshBasicMaterial && luminance(mesh.material.color) > 0.3),
      'signal strips stay visible independently of lighting and HDR');
  }
  disposeScene(scene);
});

test('prism and signal paths remain frozen for pause or reduced motion and tolerate backwards timestamps', () => {
  const { scene, environment } = standardDatacenter();
  const assets = ASSET_DEFINITIONS.map((asset) => ({ ...asset, health: 100 }));
  const packet = scene.getObjectByName('signal-packets');
  const before = snapshotPose(scene);
  environment.update(10, 0, assets, 100, {});
  assert.deepEqual(snapshotPose(scene), before);
  environment.update(-10, getFrameDelta(0, 20), assets, 100, {});
  assert.deepEqual(snapshotPose(scene), before);
  environment.update(0.05, 0.05, assets, 80, {});
  assert.notDeepEqual(snapshotPose(scene), before);
  assert.ok([...packet.instanceMatrix.array].every(Number.isFinite));
  const advancing = snapshotPose(scene);
  environment.update(1000, 0, assets, 20, {});
  assert.deepEqual(snapshotPose(scene), advancing);
  disposeScene(scene);
});

test('hero occlusion fades whole vaults and restores their original glass transparency', () => {
  const { scene, environment } = standardDatacenter();
  const hero = new THREE.Vector3(6, 0, 5);
  const camera = createIsometricCamera(16 / 9);
  positionIsometricCamera(camera, hero);
  const vaultMaterials = scene.children
    .filter((object) => object.isInstancedMesh && object.name.startsWith('glasshouse-3-'))
    .map((object) => object.material);
  const original = vaultMaterials.map((material) => material.opacity);
  environment.revealHero(camera, hero, 1);
  vaultMaterials.forEach((material, index) => {
    assert.ok(material.opacity < original[index] * 0.3);
    assert.equal(material.depthWrite, false);
  });
  const paused = vaultMaterials.map((material) => material.opacity);
  camera.position.copy(hero).add(new THREE.Vector3(-30, 30, -30));
  camera.lookAt(hero);
  environment.revealHero(camera, hero, 0);
  assert.deepEqual(vaultMaterials.map((material) => material.opacity), paused);
  environment.revealHero(camera, hero, 1);
  vaultMaterials.forEach((material, index) => assert.ok(Math.abs(material.opacity - original[index]) < 0.001));
  disposeScene(scene);
});
