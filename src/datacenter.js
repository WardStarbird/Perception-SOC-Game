import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBSTACLES, ASSET_DEFINITIONS } from './game.js';

const INK = 0x07111f;
const SLATE = 0x102338;
const IVORY = 0xf3eee1;
const CYAN = 0x62ddf3;
const AMBER = 0xffcc7b;

export function createDatacenter(scene, renderer, hdrSupported) {
  const blockers = [];
  const occluders = [];
  const monitors = new Map();
  const batches = new Map();
  const packets = [];
  const transform = new THREE.Object3D();
  const metal = new THREE.MeshStandardMaterial({ color: SLATE, metalness: 0.35, roughness: 0.62, envMapIntensity: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: INK, metalness: 0.3, roughness: 0.56 });
  const ceramic = new THREE.MeshStandardMaterial({ color: IVORY, metalness: 0.1, roughness: 0.66, envMapIntensity: 0.2 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x486074, metalness: 0.45, roughness: 0.58, envMapIntensity: 0.3 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x1d3046, metalness: 0.16, roughness: 0.82, envMapIntensity: 0.12 });
  const roofInset = new THREE.MeshStandardMaterial({ color: 0x0c1929, metalness: 0.1, roughness: 0.9, envMapIntensity: 0.08 });
  const cyan = new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false });
  const amber = new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x35687c, transparent: true, opacity: 0.16, depthWrite: false,
    metalness: 0.1, roughness: 0.45, envMapIntensity: 0.15, side: THREE.DoubleSide,
  });
  const hitboxMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const box = (w, h, d, material, x, y, z, parent = scene) =>
    add(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const ring = (radius, thickness, material, x, y, z, segments = 64) => {
    const object = add(new THREE.RingGeometry(radius - thickness, radius, segments), material, x, y, z);
    object.rotation.x = -Math.PI / 2;
    return object;
  };
  function surface(width, height, paint) {
    // The diorama also builds without a DOM, allowing its collision and animation contracts to be tested.
    if (typeof document === 'undefined') {
      const map = new THREE.DataTexture(new Uint8Array([243, 238, 225, 255]), 1, 1);
      map.needsUpdate = true;
      return { map, context: null };
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (paint) paint(context, width, height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return { map, context };
  }
  function batchBox(key, w, h, d, material, x, y, z, rotation = 0) {
    if (!batches.has(key)) batches.set(key, new Map());
    const materials = batches.get(key);
    if (!materials.has(material)) materials.set(material, []);
    transform.position.set(x, y, z);
    transform.rotation.set(0, rotation, 0);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    materials.get(material).push(transform.matrix.clone());
  }

  scene.background = new THREE.Color(INK);
  scene.fog = new THREE.FogExp2(INK, 0.005);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  if (hdrSupported) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    scene.environmentIntensity = 0.22;
    room.dispose();
    pmrem.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xdce6ef, 0x0b1528, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffe6c6, 2.15);
  keyLight.position.set(-12, 24, 16);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, { left: -39, right: 39, top: 39, bottom: -39, near: 0.5, far: 85 });
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.045;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x8caac8, 0.38);
  fillLight.position.set(14, 14, -18);
  scene.add(fillLight);

  const floorSurface = surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#102338'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c3046'; ctx.fillRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = '#07111f'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = '#30465c'; ctx.lineWidth = 2; ctx.strokeRect(11, 11, w - 22, h - 22);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = i % 2 ? '#20354a' : '#192c41';
      ctx.fillRect(i * 73 % w, i * 137 % h, 2, 1);
    }
    ctx.fillStyle = '#566c80';
    for (const x of [22, w - 25]) for (const y of [22, h - 25]) ctx.fillRect(x, y, 3, 3);
    ctx.fillStyle = '#3e586c'; ctx.fillRect(34, 24, 45, 3);
  });
  floorSurface.map.wrapS = floorSurface.map.wrapT = THREE.RepeatWrapping;
  floorSurface.map.repeat.set(28, 28);
  const floor = add(new THREE.PlaneGeometry(56, 56), new THREE.MeshStandardMaterial({
    map: floorSurface.map, roughness: 0.88, metalness: 0.06, envMapIntensity: 0.12,
  }), 0, -0.035, 0);
  floor.name = 'glasshouse-raised-floor';
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  box(56.4, 0.5, 56.4, dark, 0, -0.32, 0);
  box(56.8, 0.12, 56.8, steel, 0, -0.61, 0);
  box(57, 0.1, 57, dark, 0, -0.72, 0);
  for (const side of [-1, 1]) {
    box(56.4, 0.035, 0.045, cyan, 0, -0.36, side * 28.22);
    box(0.045, 0.035, 56.4, cyan, side * 28.22, -0.36, 0);
    batchBox('architecture', 0.16, 0.04, 46, ceramic, side * 22.9, 0.005, 0);
    batchBox('architecture', 46, 0.04, 0.16, ceramic, 0, 0.005, side * 22.9);
    for (let p = -21; p <= 21; p += 3) {
      batchBox('architecture', 0.42, 0.045, 0.07, amber, side * 22.45, 0.02, p);
      batchBox('architecture', 0.07, 0.045, 0.42, amber, p, 0.02, side * 22.45);
    }
  }
  // Broad matte transit lanes, not a luminous full-floor grid, keep combat silhouettes readable.
  const lane = new THREE.MeshStandardMaterial({ color: 0x293f54, roughness: 0.92, envMapIntensity: 0.12 });
  for (const x of [-4, 4]) box(1.05, 0.012, 43, lane, x, -0.018, 0);
  for (const z of [-12, 12]) box(43, 0.012, 1.05, lane, 0, -0.017, z);
  for (let z = -20; z <= 20; z += 4) {
    for (const x of [-4, 4]) {
      for (const side of [-1, 1]) {
        const chevron = box(0.06, 0.015, 0.3, steel, x + side * 0.1, 0.004, z);
        chevron.rotation.y = side * Math.PI / 4;
      }
    }
  }

  const wall = new THREE.MeshStandardMaterial({ color: 0x152a41, roughness: 0.8 });
  box(56, 4.8, 0.35, wall, 0, 2.35, -28);
  box(0.35, 4.8, 56, wall, -28, 2.35, 0);
  for (let p = -25; p <= 25; p += 5) {
    batchBox('architecture', 0.22, 5.2, 0.5, steel, p, 2.55, -27.65);
    batchBox('architecture', 0.5, 5.2, 0.22, steel, -27.65, 2.55, p);
    batchBox('architecture', 4.4, 0.055, 0.08, amber, p, 4.7, -27.4);
    batchBox('architecture', 0.08, 0.055, 4.4, amber, -27.4, 4.7, p);
    for (const side of [-1, 1]) {
      batchBox('architecture', 1.4, 0.85, 0.9, metal, side * 26.4, 0.42, p);
      batchBox('architecture', 1.46, 0.08, 0.96, roof, side * 26.4, 0.88, p);
      batchBox('architecture', 0.85, 0.035, 0.05, amber, side * 26.4, 0.94, p + 0.42);
    }
  }
  for (const x of [-24, 24]) for (const z of [-18, 18]) {
    batchBox('architecture', 0.14, 2.8, 0.14, steel, x, 1.4, z);
    batchBox('architecture', 0.52, 0.1, 0.6, dark, x, 2.83, z);
    batchBox('architecture', 0.4, 0.045, 0.45, amber, x, 2.75, z);
  }

  function zoneStamp(text, subtitle, x, z, width) {
    const { map } = surface(768, 192, (ctx) => {
      ctx.clearRect(0, 0, 768, 192);
      ctx.fillStyle = '#f3eee1'; ctx.font = 'bold 68px sans-serif'; ctx.fillText(text, 20, 85);
      ctx.fillStyle = '#91b2c8'; ctx.font = '24px sans-serif'; ctx.fillText(subtitle, 24, 138);
      ctx.fillStyle = '#ffcc7b'; ctx.fillRect(24, 166, 112, 6);
      ctx.fillStyle = '#62ddf3'; ctx.fillRect(144, 166, 560, 2);
    });
    const plaque = add(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({
      map, transparent: true, opacity: 0.7, depthWrite: false,
    }), x, 0.025, z);
    plaque.rotation.x = -Math.PI / 2;
  }
  zoneStamp('GLASSHOUSE', 'CALDOVA  /  PERCEPTION OPERATIONS', -4.5, 19.5, 9);
  zoneStamp('01 / IDENTITY', 'TRUST VAULT', -8, -11.2, 5);
  zoneStamp('02 / PUBLIC APPS', 'SERVICE VAULT', 8, -11.2, 5);

  for (const [index, obstacle] of OBSTACLES.entries()) {
    const { x, z, width, depth, height } = obstacle;
    const asset = ASSET_DEFINITIONS.find((entry) => entry.x === x && entry.z === z);
    const hitbox = box(width, height, depth, hitboxMaterial, x, height / 2, z);
    hitbox.userData.assetId = asset?.id;
    blockers.push(hitbox);
    occluders.push({ hitbox, batch: index, materials: [], opacity: 1 });
    const part = (w, h, d, material, px, py, pz, rotation = 0) =>
      batchBox(index, w, h, d, material, x + px, py, z + pz, rotation);
    part(width + 0.18, 0.14, depth + 0.18, dark, 0, 0.07, 0);
    part(width + 0.08, 0.07, depth + 0.08, steel, 0, 0.17, 0);
    part(width - 0.24, 0.09, depth - 0.2, metal, 0, 0.26, 0);
    for (const side of [-1, 1]) {
      part(width + 0.1, 0.045, 0.065, cyan, 0, 0.23, side * (depth / 2 + 0.02));
      part(0.14, height - 0.24, 0.18, ceramic, side * (width / 2 - 0.1), height / 2 + 0.1, depth / 2 - 0.12);
      part(0.14, height - 0.24, 0.18, steel, side * (width / 2 - 0.1), height / 2 + 0.1, -depth / 2 + 0.12);
      part(0.045, height - 0.55, depth - 0.4, glass, side * (width / 2 - 0.04), height / 2 + 0.1, 0);
    }
    const columns = asset?.id === 'app' ? 3 : 2;
    for (let column = 0; column < columns; column++) {
      const px = (column - (columns - 1) / 2) * (width - 0.55) / columns;
      const w = (width - 0.65) / columns - 0.1;
      part(w, height - 0.55, depth - 0.95, dark, px, height / 2 + 0.12, 0);
      for (let tier = 0; tier < 7; tier++) {
        const y = 0.55 + tier * (height - 0.85) / 7;
        part(w - 0.06, 0.065, depth - 0.82, metal, px, y, 0);
        part(w * 0.64, 0.035, 0.04, tier % 3 ? cyan : amber, px, y + 0.075, depth / 2 - 0.38);
      }
    }
    part(width + 0.1, 0.13, depth + 0.1, roof, 0, height - 0.01, 0);
    part(width - 0.35, 0.035, depth - 0.5, roofInset, 0, height + 0.075, 0);
    for (let fin = 0; fin < 7; fin++) {
      part(width - 0.35, 0.055, 0.09, roof, 0, height + 0.1, (fin - 3) * (depth - 0.55) / 7);
    }
    if (asset) {
      for (const side of [-1, 1]) {
        part(0.055, height - 0.7, 0.08, cyan, side * (width / 2 - 0.22), height / 2 + 0.12, depth / 2 + 0.02);
        part(0.12, 0.1, 0.38, amber, side * 0.55, height + 0.09, 0);
      }
    }
  }

  const coreHitbox = add(new THREE.CylinderGeometry(1.85, 1.85, 3.4, 12), hitboxMaterial, 0, 1.7, 0);
  coreHitbox.userData.assetId = 'core';
  blockers.push(coreHitbox);
  const coreOccluder = { hitbox: coreHitbox, batch: 'core', materials: [], opacity: 1 };
  occluders.push(coreOccluder);
  const corePart = (w, h, d, material, x, y, z, rotation = 0) =>
    batchBox('core', w, h, d, material, x, y, z, rotation);
  const pedestal = add(new THREE.CylinderGeometry(1.78, 1.95, 0.36, 8), metal, 0, 0.18, 0);
  pedestal.castShadow = true;
  ring(2.42, 0.06, steel, 0, 0.005, 0);
  ring(2.18, 0.065, cyan, 0, 0.015, 0);
  ring(1.63, 0.055, amber, 0, 0.37, 0, 8);
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + i * Math.PI / 2;
    const x = Math.sin(angle) * 1.42;
    const z = Math.cos(angle) * 1.42;
    corePart(0.2, 2.7, 0.2, ceramic, x, 1.68, z, angle);
    corePart(0.06, 2.25, 0.08, cyan, x * 1.04, 1.7, z * 1.04, angle);
    corePart(2.12, 0.12, 0.18, steel, Math.sin(angle + Math.PI / 4), 3.04, Math.cos(angle + Math.PI / 4), angle + Math.PI / 4);
  }
  const prismGroup = new THREE.Group();
  prismGroup.name = 'perception-prism';
  scene.add(prismGroup);
  const prismMaterial = new THREE.MeshStandardMaterial({
    color: CYAN, emissive: 0x267d95, emissiveIntensity: 0.65,
    metalness: 0.35, roughness: 0.22, flatShading: true,
    transparent: true, opacity: 0.72, depthWrite: false,
  });
  const prism = add(new THREE.OctahedronGeometry(0.86), prismMaterial, 0, 1.97, 0, prismGroup);
  prism.scale.set(0.78, 1.32, 0.78);
  const heart = add(new THREE.OctahedronGeometry(0.37), amber, 0, 1.97, 0, prismGroup);
  heart.scale.set(1, 1.6, 1);
  const orbit = add(new THREE.TorusGeometry(1.14, 0.028, 4, 48), amber, 0, 1.94, 0, prismGroup);
  orbit.rotation.set(Math.PI / 2.6, 0.3, 0.35);
  for (const object of [prism, heart, orbit]) {
    object.material = object.material.clone();
    object.material.transparent = true;
    object.material.userData.baseOpacity = object.material.opacity;
    coreOccluder.materials.push(object.material);
  }
  const cage = add(new THREE.CylinderGeometry(1.63, 1.63, 2.6, 4, 1, true), glass.clone(), 0, 1.73, 0);
  cage.rotation.y = Math.PI / 4;
  cage.material.userData.baseOpacity = cage.material.opacity;
  coreOccluder.materials.push(cage.material);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  for (const [key, materials] of batches) {
    const occluder = occluders.find((entry) => entry.batch === key);
    for (const [source, matrices] of materials) {
      const material = source.clone();
      const baseOpacity = material.opacity;
      material.transparent = Boolean(occluder) || material.transparent;
      material.userData.baseOpacity = baseOpacity;
      const instances = new THREE.InstancedMesh(unitBox, material, matrices.length);
      matrices.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
      instances.instanceMatrix.needsUpdate = true;
      instances.castShadow = !source.transparent && !source.isMeshBasicMaterial;
      instances.receiveShadow = !source.isMeshBasicMaterial;
      instances.name = `glasshouse-${key}-${source.type}`;
      scene.add(instances);
      if (occluder) occluder.materials.push(material);
    }
  }

  const conduit = new THREE.MeshBasicMaterial({ color: 0x366078 });
  const packetInstances = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.035, 0.24), amber, 48);
  packetInstances.name = 'signal-packets';
  packetInstances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  packetInstances.frustumCulled = false;
  scene.add(packetInstances);
  for (const asset of [...ASSET_DEFINITIONS, { x: 4.5, z: 15 }]) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sign(asset.x) * 2.2, 0.045, 0),
      new THREE.Vector3(asset.x, 0.045, 0),
      new THREE.Vector3(asset.x, 0.045, asset.z),
    ], false, 'centripetal', 0);
    add(new THREE.TubeGeometry(path, 32, 0.1, 4, false), dark);
    add(new THREE.TubeGeometry(path, 32, 0.025, 4, false), conduit);
    for (let i = 0; i < 16; i++) packets.push({ path, offset: i / 16 });
  }

  for (const [index, entry] of [{ id: 'core', name: 'PERCEPTION / CORE', x: 0, z: 0, height: 3.4 }, ...ASSET_DEFINITIONS].entries()) {
    const { map, context } = surface(768, 192);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    label.position.set(entry.x, entry.height + 0.85, entry.z);
    label.scale.set(3.75, 0.94, 1);
    label.name = `vault-label-${entry.id}`;
    scene.add(label);
    monitors.set(entry.id, { context, map, name: entry.name, index, lastHealth: -1 });
  }
  const { map: signalMap } = surface(1280, 384, (ctx) => {
    ctx.fillStyle = '#07111f'; ctx.fillRect(0, 0, 1280, 384);
    ctx.fillStyle = '#f3eee1'; ctx.font = 'bold 58px sans-serif'; ctx.fillText('PERCEPTION', 52, 88);
    ctx.fillStyle = '#91b2c8'; ctx.font = '21px sans-serif'; ctx.fillText('CALDOVA  /  GLASSHOUSE SIGNAL EXCHANGE', 55, 127);
    const nodes = [[110, 251], [320, 251], [500, 198], [720, 198], [940, 274], [1160, 274]];
    ctx.strokeStyle = '#41637d'; ctx.lineWidth = 5;
    nodes.forEach(([x, y], i) => {
      if (i) {
        ctx.beginPath(); ctx.moveTo(nodes[i - 1][0], nodes[i - 1][1]);
        ctx.lineTo(x - 60, nodes[i - 1][1]); ctx.lineTo(x - 60, y); ctx.lineTo(x, y); ctx.stroke();
      }
      ctx.fillStyle = i === 2 ? '#ffcc7b' : '#62ddf3';
      ctx.beginPath(); ctx.arc(x, y, i === 2 ? 18 : 10, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#ffcc7b'; ctx.fillRect(55, 340, 90, 5);
    ctx.fillStyle = '#66849a'; ctx.fillRect(160, 340, 1030, 2);
  });
  box(15.7, 4.8, 0.18, dark, 0, 2.5, -27.62);
  add(new THREE.PlaneGeometry(15, 4.5), new THREE.MeshBasicMaterial({ map: signalMap }), 0, 2.6, -27.48);
  box(15.2, 0.04, 0.05, cyan, 0, 4.93, -27.42);

  const focusRay = new THREE.Raycaster();
  const focusTarget = new THREE.Vector3();
  const focusDirection = new THREE.Vector3();
  const packetTangent = new THREE.Vector3();
  const up = new THREE.Vector3(0, 0, 1);
  let animationTime = 0;
  function updatePackets(time) {
    packets.forEach((packet, index) => {
      const t = ((time * 0.075 + packet.offset) % 1 + 1) % 1;
      packet.path.getPoint(t, transform.position);
      packet.path.getTangent(t, packetTangent);
      transform.quaternion.setFromUnitVectors(up, packetTangent.normalize());
      transform.scale.setScalar(1);
      transform.updateMatrix();
      packetInstances.setMatrixAt(index, transform.matrix);
    });
    packetInstances.instanceMatrix.needsUpdate = true;
  }
  updatePackets(0);
  renderer.shadowMap.needsUpdate = true;
  return {
    blockers,
    revealHero(camera, position, dt) {
      if (!(dt > 0)) return;
      focusTarget.set(position.x, 1.2, position.z);
      focusDirection.subVectors(focusTarget, camera.position).normalize();
      focusRay.set(camera.position, focusDirection);
      focusRay.far = Math.max(0, camera.position.distanceTo(focusTarget) - 0.5);
      const blocked = new Set(focusRay.intersectObjects(blockers, false).map((hit) => hit.object));
      for (const entry of occluders) {
        entry.opacity = THREE.MathUtils.damp(entry.opacity, blocked.has(entry.hitbox) ? 0.18 : 1, 12, dt);
        for (const material of entry.materials) {
          const base = material.userData.baseOpacity ?? 1;
          material.opacity = base * entry.opacity;
          material.depthWrite = base > 0.98 && entry.opacity > 0.98;
        }
      }
    },
    update(time, dt, assets, coreHealth, telemetry) {
      // Only a positive simulation delta may move the exhibit; reduced motion uses dt=0.
      if (dt > 0) {
        animationTime += dt;
        prism.rotation.y = animationTime * 0.23;
        prism.position.y = 1.97 + Math.sin(animationTime * 1.3) * 0.06;
        orbit.rotation.z = 0.35 + animationTime * 0.16;
        heart.rotation.y = -animationTime * 0.35;
        updatePackets(animationTime);
      }
      for (const [id, monitor] of monitors) {
        const value = id === 'core' ? coreHealth : assets?.find((asset) => asset.id === id)?.health;
        const health = Math.ceil(THREE.MathUtils.clamp(Number.isFinite(value) ? value : 100, 0, 100));
        if (monitor.lastHealth === health) continue;
        monitor.lastHealth = health;
        const ctx = monitor.context;
        if (!ctx) continue;
        ctx.clearRect(0, 0, 768, 192);
        ctx.fillStyle = 'rgba(7,17,31,0.94)'; ctx.fillRect(0, 0, 768, 192);
        ctx.fillStyle = health < 35 ? '#f04c9f' : '#62ddf3'; ctx.fillRect(0, 0, 7, 192);
        ctx.fillStyle = '#ffcc7b'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(`0${monitor.index} / TRUST INFRASTRUCTURE`, 28, 36);
        ctx.fillStyle = '#f3eee1'; ctx.font = 'bold 37px sans-serif'; ctx.fillText(monitor.name, 28, 86);
        ctx.fillStyle = '#91b2c8'; ctx.font = '24px sans-serif'; ctx.fillText(`${health}%  ${health < 35 ? 'UNDER PRESSURE' : 'INTEGRITY'}`, 28, 130);
        ctx.fillStyle = '#203b52'; ctx.fillRect(28, 157, 708, 8);
        ctx.fillStyle = health < 35 ? '#f04c9f' : '#62ddf3'; ctx.fillRect(28, 157, 708 * health / 100, 8);
        monitor.map.needsUpdate = true;
      }
    },
  };
}
