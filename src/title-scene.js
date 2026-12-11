import * as THREE from 'three';
import { createAgentVisual, createThreatVisual } from './visuals.js';
import { ROLES } from './game.js';

const COLORS = {
  ink: 0x07111f, ivory: 0xf3eee1, cyan: 0x62ddf3, amber: 0xffcc7b,
  coral: 0xf47564, mint: 0x94f3c5, hostile: 0xf04c9f,
};

/**
 * An independent, off-axis title camera; gameplay's isometric camera is untouched.
 * The environment map is borrowed. All other resources created here belong to dispose().
 * Animation follows positive dt only, including when the caller's clock restarts.
 */
export function createTitleScene({ aspect = 16 / 9, reducedMotion = false, environmentMap = null } = {}) {
  const scene = new THREE.Scene();
  scene.name = 'glasshouse-title-tableau';
  scene.background = new THREE.Color(COLORS.ink);
  scene.fog = new THREE.FogExp2(COLORS.ink, 0.018);
  scene.environment = environmentMap;
  scene.environmentIntensity = 0.24;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const clonedMaterials = new Map();
  let disposed = false;
  let elapsed = 0;
  const geometry = (value) => { geometries.add(value); return value; };
  const material = (value) => { materials.add(value); return value; };
  const standard = (options) => material(new THREE.MeshStandardMaterial(options));
  const basic = (color, brightness = 1, options = {}) => material(new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(brightness), ...options,
  }));
  const cube = geometry(new THREE.BoxGeometry(1, 1, 1));
  const add = (name, shape, surface, parent, x = 0, y = 0, z = 0) => {
    const object = new THREE.Mesh(shape, surface);
    object.name = name;
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const box = (name, width, height, depth, surface, parent, x, y, z) => {
    const object = add(name, cube, surface, parent, x, y, z);
    object.scale.set(width, height, depth);
    return object;
  };
  const composition = new THREE.Group();
  composition.name = 'the-last-unbroken-signal';
  scene.add(composition);

  const basalt = standard({ color: 0x0b1727, metalness: 0.48, roughness: 0.48 });
  const cutMetal = standard({ color: 0x243e50, metalness: 0.65, roughness: 0.36 });
  const blackGlass = standard({ color: 0x141328, metalness: 0.62, roughness: 0.3 });
  const cyan = basic(COLORS.cyan, 1.35);
  const magenta = basic(COLORS.hostile, 1.25);
  const amber = basic(COLORS.amber, 0.85);
  const mint = basic(ROLES.green.color);
  const blueSignal = basic(ROLES.blue.color);
  const cyanEdge = material(new THREE.LineBasicMaterial({
    color: COLORS.cyan, transparent: true, opacity: 0.58,
  }));
  const hostileEdge = material(new THREE.LineBasicMaterial({
    color: COLORS.hostile, transparent: true, opacity: 0.48,
  }));
  const glass = standard({
    color: 0x26546b, metalness: 0.38, roughness: 0.22, transparent: true,
    opacity: 0.2, depthWrite: false, side: THREE.DoubleSide,
  });
  const hostileGlass = standard({
    color: 0x43203d, metalness: 0.48, roughness: 0.3, transparent: true,
    opacity: 0.17, depthWrite: false, side: THREE.DoubleSide,
  });

  // Soft, local atmosphere rather than a lit floor or a full-screen luminous slab.
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const falloff = Math.max(0, 1 - Math.hypot((x - 15.5) / 16, (y - 15.5) / 16));
      const i = (y * 32 + x) * 4;
      pixels.set([255, 255, 255, Math.round(falloff ** 2.8 * 255)], i);
    }
  }
  const glow = new THREE.DataTexture(pixels, 32, 32);
  glow.magFilter = THREE.LinearFilter;
  glow.minFilter = THREE.LinearFilter;
  glow.needsUpdate = true;
  textures.add(glow);
  const glowPlane = geometry(new THREE.PlaneGeometry(1, 1));
  for (const [name, color, x, y, width, height, opacity] of [
    ['cold-air', COLORS.cyan, -1.3, 3.2, 6, 8, 0.085],
    ['hostile-afterimage', COLORS.hostile, 2.7, 4, 6, 7, 0.14],
  ]) {
    const surface = basic(color, 1, {
      map: glow, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    add(name, glowPlane, surface, composition, x, y, -5.2).scale.set(width, height, 1);
  }

  // A severed piece of the Glasshouse, suspended over ink rather than an empty warehouse.
  const ledge = add('severed-defender-ledge',
    geometry(new THREE.CylinderGeometry(2.35, 2.58, 0.28, 6)), basalt, composition, -0.85, -0.12, 0.75);
  ledge.scale.z = 0.7;
  ledge.rotation.y = 0.18;
  const lowerLedge = add('exposed-foundation',
    geometry(new THREE.CylinderGeometry(2.15, 1.65, 0.5, 5)), blackGlass, composition, -0.9, -0.47, 0.35);
  lowerLedge.scale.z = 0.65;
  lowerLedge.rotation.y = -0.12;
  const enemyLedge = add('dislocated-hostile-foundation',
    geometry(new THREE.CylinderGeometry(1.3, 1.7, 0.2, 3)), blackGlass, composition, 2.4, 0.32, -2.35);
  enemyLedge.rotation.y = 0.3;

  function beam(name, start, end, width, depth, surface) {
    const from = new THREE.Vector3(...start);
    const to = new THREE.Vector3(...end);
    const object = box(name, width, from.distanceTo(to), depth, surface, composition, 0, 0, 0);
    object.position.copy(from).add(to).multiplyScalar(0.5);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return object;
  }
  beam('unbroken-jamb', [-3.35, 0.2, -2.8], [-3.35, 5.85, -2.8], 0.16, 0.27, cutMetal);
  beam('jamb-light', [-3.24, 1.4, -2.64], [-3.24, 5.8, -2.64], 0.018, 0.018, cyan);
  beam('fractured-lintel', [-3.35, 5.85, -2.8], [-0.5, 6.12, -2.8], 0.2, 0.3, basalt);
  beam('lintel-gold-inlay', [-3.2, 5.76, -2.63], [-0.73, 5.99, -2.63], 0.016, 0.02, amber);
  beam('fallen-mullion', [-2.9, -0.05, 0.4], [-1.6, 0.11, 0.8], 0.13, 0.17, cutMetal);
  beam('opposing-needle', [3.65, 0.45, -3.8], [4.1, 5.6, -3.8], 0.42, 0.5, blackGlass);
  beam('opposing-needle-edge', [3.39, 1.1, -3.5], [3.78, 5.58, -3.5], 0.023, 0.025, magenta);
  beam('broken-crown-left', [0.85, 5.55, -3.4], [1.85, 6.25, -3.4], 0.12, 0.23, blackGlass);
  beam('broken-crown-right', [2.35, 6.25, -3.4], [3.55, 5.65, -3.4], 0.12, 0.23, blackGlass);
  beam('crown-fault', [2.4, 6.18, -3.24], [3.5, 5.63, -3.24], 0.018, 0.02, magenta);

  // Reused rigs retain the real playable silhouettes, with title-private materials.
  function stageVisual(visual, position, scale, yaw) {
    const owned = new Set(visual.userData.ownedMaterials);
    const localMaterial = (source) => {
      if (owned.has(source)) return source;
      if (!clonedMaterials.has(source)) clonedMaterials.set(source, source.clone());
      return clonedMaterials.get(source);
    };
    visual.traverse((part) => {
      if (part.geometry) geometries.add(part.geometry);
      if (!part.material) return;
      part.material = Array.isArray(part.material) ? part.material.map(localMaterial) : localMaterial(part.material);
      for (const surface of [].concat(part.material)) materials.add(surface);
    });
    visual.position.set(...position);
    visual.scale.setScalar(scale);
    visual.rotation.y = yaw;
    composition.add(visual);
    for (const marker of ['halo', 'marker', 'castRing', 'hostileMark', 'warning', 'chargeArc']) {
      if (visual.userData[marker]) visual.userData[marker].visible = false;
    }
    return visual;
  }
  const hero = stageVisual(createAgentVisual('red', true), [-1.05, 0.04, 1.05], 1.96, 0.38);
  hero.rotation.z = -0.035;
  hero.userData.arms[0].rotation.set(-0.45, 0, -0.2);
  hero.userData.arms[1].rotation.set(-0.78, 0, 0.12);
  hero.userData.legs[0].rotation.x = -0.12;
  hero.userData.legs[1].rotation.x = 0.12;
  hero.userData.tool.rotation.x = -0.15;
  hero.userData.tool.position.z = 0.4;
  const blue = stageVisual(createAgentVisual('blue'), [-2.6, 0.1, 1.45], 1.23, 0.58);
  blue.userData.spawn = 1;
  blue.userData.arms[0].rotation.x = -0.82;
  blue.userData.arms[1].rotation.x = -0.5;
  const green = stageVisual(createAgentVisual('green'), [0.6, 0.02, 1.9], 1.04, -0.4);
  green.userData.spawn = 1;
  green.userData.arms[0].rotation.x = -0.65;
  green.userData.arms[1].rotation.x = -0.9;
  green.userData.tool.rotation.x = -0.18;
  const adversary = stageVisual(createThreatVisual('boss'), [2.05, 0.62, -2.2], 2.05, -0.18);
  adversary.userData.core.material.emissiveIntensity = 1.05;

  const cape = hero.userData.cape;
  const capePositions = cape.geometry.attributes.position;
  for (let i = 0; i < capePositions.count; i++) {
    const fall = (0.43 - capePositions.getY(i)) / 0.86;
    capePositions.setX(i, capePositions.getX(i) * (1 + fall * 0.75) - fall * fall * 0.43);
    capePositions.setZ(i, -fall * 0.23 + Math.sin(fall * 5 + capePositions.getX(i) * 4) * fall * 0.07);
  }
  cape.scale.set(1.15, 1.35, 1);
  capePositions.needsUpdate = true;
  cape.geometry.computeVertexNormals();
  const capeRest = capePositions.array.slice();

  const boundary = new THREE.Group();
  boundary.name = 'fractured-signal-boundary';
  composition.add(boundary);
  function pane(name, points, z, surface, edge) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const shapeGeometry = geometry(new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false }));
    const object = add(name, shapeGeometry, surface, boundary, 0, 0, z);
    const outline = new THREE.LineSegments(geometry(new THREE.EdgesGeometry(shapeGeometry, 25)), edge);
    outline.name = `${name}-cut-edges`;
    object.add(outline);
    return object;
  }
  pane('lower-left-shard', [[-0.18, 0.25], [0.73, 0.62], [1.05, 2.2], [0.51, 2.5]], -0.25, glass, cyanEdge);
  pane('upper-left-shard', [[-0.28, 3.1], [0.57, 2.78], [1.04, 3.68], [0.56, 5.65], [-0.42, 5.05]], -0.65, glass, cyanEdge);
  pane('upper-right-shard', [[0.81, 2.75], [1.4, 2.4], [2.18, 3.78], [1.4, 5.25], [1.17, 3.7]], -0.85, hostileGlass, hostileEdge);
  pane('lower-right-shard', [[1.12, 0.12], [2.18, 0.68], [1.98, 2.53], [1.38, 2.23]], -0.5, glass, hostileEdge);

  function signal(name, points, surface, radius = 0.012) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return add(name, geometry(new THREE.TubeGeometry(curve, 20, radius, 4, false)), surface, composition);
  }
  signal('blue-holds-the-line', [[-2.6, 1.5, 1.45], [-1.8, 2.3, 0.8], [-0.2, 2.7, 0.1], [0.66, 2.7, 0]], blueSignal);
  signal('green-restores-the-signal', [[0.65, 1.15, 2.2], [1.0, 1.7, 1.4], [0.66, 2.7, 0]], mint, 0.009);
  signal('hostile-intrusion', [[2.08, 3.0, -1.25], [1.5, 3.15, -0.5], [0.81, 2.7, 0]], magenta, 0.016);
  beam('severed-route-one', [-2.6, 0.035, 1.45], [-1.7, 0.035, 1.82], 0.02, 0.02, cyan);
  beam('severed-route-two', [-1.7, 0.035, 1.82], [-0.1, 0.035, 1.5], 0.02, 0.02, cyan);
  beam('severed-route-three', [0.0, 0.04, 1.46], [0.7, 0.04, 1.3], 0.02, 0.02, amber);

  const prismGroup = new THREE.Group();
  prismGroup.name = 'the-contested-signal';
  prismGroup.position.set(0.66, 2.7, 0);
  composition.add(prismGroup);
  const prismGeometry = geometry(new THREE.OctahedronGeometry(0.42));
  const prismMaterial = standard({
    color: 0x143c4b, emissive: COLORS.cyan, emissiveIntensity: 0.36, metalness: 0.55, roughness: 0.23,
  });
  const prism = add('signal-prism', prismGeometry, prismMaterial, prismGroup);
  prism.scale.set(0.65, 1.55, 0.65);
  prism.rotation.set(0.18, 0.45, 0.08);
  const prismOutline = new THREE.LineSegments(geometry(new THREE.EdgesGeometry(prismGeometry)), cyanEdge);
  prism.add(prismOutline);
  const innerSignal = add('unbroken-core', prismGeometry, basic(COLORS.cyan, 2.1), prismGroup);
  innerSignal.scale.set(0.12, 0.85, 0.12);
  for (const side of [-1, 1]) {
    box('signal-lock', 0.17, 0.025, 0.025, amber, prismGroup, side * 0.48, side * 0.32, 0.08);
    box('signal-lock-upright', 0.025, 0.15, 0.025, amber, prismGroup, side * 0.55, side * 0.26, 0.08);
  }
  const looseShards = [];
  const debrisGeometry = geometry(new THREE.TetrahedronGeometry(0.22));
  for (const [x, y, z, scale, angle] of [
    [-0.05, 2.75, 0.2, 0.7, 0.3], [0.58, 3.75, -0.15, 0.9, -0.6],
    [1.35, 1.76, 0.14, 0.65, 0.9], [1.36, 4.65, -0.35, 0.55, 0.1],
    [2.72, 0.65, -0.8, 1.1, -0.8],
  ]) {
    const shard = add('suspended-glass-splinter', debrisGeometry, cutMetal, composition, x, y, z);
    shard.scale.set(scale * 0.45, scale * 1.4, scale * 0.25);
    shard.rotation.set(0.2, angle, angle);
    looseShards.push({ object: shard, y, angle });
  }

  // One fixed particle pool, with no per-frame geometry, material, or object allocation.
  const particleCount = 64;
  const particleRest = new Float32Array(particleCount * 3);
  const particleColors = new Float32Array(particleCount * 3);
  const particleColor = new THREE.Color();
  let seed = 527;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < particleCount; i++) {
    particleRest.set([-2.8 + random() * 6.5, 0.1 + random() * 5.8, -3 + random() * 4.8], i * 3);
    particleColor.set(i % 4 === 0 ? COLORS.hostile : i % 5 === 0 ? COLORS.amber : COLORS.cyan);
    particleColor.toArray(particleColors, i * 3);
  }
  const particleGeometry = geometry(new THREE.BufferGeometry());
  const particlePositions = new THREE.BufferAttribute(particleRest.slice(), 3);
  particlePositions.setUsage(THREE.DynamicDrawUsage);
  particleGeometry.setAttribute('position', particlePositions);
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
  const particles = new THREE.Points(particleGeometry, material(new THREE.PointsMaterial({
    size: 0.045, map: glow, vertexColors: true, transparent: true, opacity: 0.65,
    depthWrite: false, blending: THREE.AdditiveBlending,
  })));
  particles.name = 'suspended-signal-dust';
  particles.frustumCulled = false;
  composition.add(particles);

  scene.add(new THREE.HemisphereLight(0x86b9cf, 0x101020, 0.68));
  const key = new THREE.DirectionalLight(COLORS.ivory, 2.5);
  key.position.set(-3, 7, 8);
  key.target.position.set(-0.9, 2.4, 1);
  scene.add(key, key.target);
  const cyanRim = new THREE.DirectionalLight(COLORS.cyan, 2.15);
  cyanRim.position.set(-4, 4, -1);
  cyanRim.target.position.set(-0.8, 2, 1);
  scene.add(cyanRim, cyanRim.target);
  const hostileRim = new THREE.DirectionalLight(COLORS.hostile, 3.4);
  hostileRim.position.set(5, 6, -4);
  hostileRim.target.position.set(2, 3, -1);
  scene.add(hostileRim, hostileRim.target);
  const signalLight = new THREE.PointLight(COLORS.cyan, 7, 5, 2);
  signalLight.position.set(0.6, 2.75, 0.6);
  scene.add(signalLight);
  const hostileLight = new THREE.PointLight(COLORS.hostile, 12, 6, 2);
  hostileLight.position.set(2.2, 3.3, -0.9);
  scene.add(hostileLight);

  function resize(nextAspect) {
    if (disposed) return;
    const ratio = Number.isFinite(nextAspect) && nextAspect > 0 ? nextAspect : 16 / 9;
    const distance = Math.max(13.7, 8.3 / (0.5 * ratio * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
    camera.aspect = ratio;
    camera.position.set(0.1, 4.1, distance);
    camera.lookAt(0.1, 2.8, 0);
    // Shift the principal point, not the sculpture: the left 45% stays quiet at every aspect.
    camera.setViewOffset(ratio * 1000, 1000, -ratio * 1000 * 0.255, 0, ratio * 1000, 1000);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  function update(_time, dt) {
    if (disposed || reducedMotion || !Number.isFinite(dt) || dt <= 0) return;
    elapsed += Math.min(dt, 0.05);
    hero.userData.torso.position.y = 1.1 + Math.sin(elapsed * 0.85) * 0.012;
    adversary.position.y = 0.62 + Math.sin(elapsed * 0.6) * 0.07;
    adversary.userData.core.rotation.y = elapsed * 0.16;
    prismGroup.position.y = 2.7 + Math.sin(elapsed * 0.9) * 0.055;
    prism.rotation.y = 0.45 + elapsed * 0.12;
    for (let i = 0; i < capePositions.count; i++) {
      const j = i * 3;
      const fall = (0.43 - capeRest[j + 1]) / 0.86;
      const phase = capeRest[j] * 4 + fall * 3;
      capePositions.setZ(i, capeRest[j + 2] + (Math.sin(elapsed * 1.2 + phase) - Math.sin(phase)) * fall * 0.028);
    }
    capePositions.needsUpdate = true;
    cape.geometry.computeVertexNormals();
    for (let i = 0; i < looseShards.length; i++) {
      const shard = looseShards[i];
      shard.object.position.y = shard.y + (Math.sin(elapsed * 0.6 + i) - Math.sin(i)) * 0.035;
      shard.object.rotation.z = shard.angle + Math.sin(elapsed * 0.35) * 0.04;
    }
    for (let i = 0; i < particleCount; i++) {
      const j = i * 3;
      particlePositions.setXYZ(i,
        particleRest[j] + (Math.sin(elapsed * 0.14 + i) - Math.sin(i)) * 0.05,
        0.1 + ((particleRest[j + 1] - 0.1 + elapsed * (0.018 + i % 3 * 0.006)) % 5.8),
        particleRest[j + 2]);
    }
    particlePositions.needsUpdate = true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.environment = null;
    scene.clear();
    for (const resource of [...geometries, ...materials, ...textures]) resource.dispose();
    geometries.clear();
    materials.clear();
    textures.clear();
    clonedMaterials.clear();
  }

  resize(aspect);
  scene.updateMatrixWorld(true);
  return { scene, camera, resize, update, dispose };
}
