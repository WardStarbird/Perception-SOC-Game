import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBSTACLES, ASSET_DEFINITIONS } from './game.js';

export function createDatacenter(scene, renderer, hdrSupported) {
  const blockers = [];
  const fans = [];
  const monitors = new Map();
  const rackBatches = new Map();
  const occluders = [];
  const ledPositions = [];
  const packets = [];
  const transform = new THREE.Object3D();
  const metal = new THREE.MeshStandardMaterial({ color: 0x243b30, metalness: 0.65, roughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x102019, metalness: 0.5, roughness: 0.5 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x658474, metalness: 0.75, roughness: 0.35 });
  const whiteLight = new THREE.MeshBasicMaterial({ color: 0xbfffd5 });
  const amber = new THREE.MeshBasicMaterial({ color: 0x69e99d });
  const blue = new THREE.MeshBasicMaterial({ color: 0x42c989 });
  const hitboxMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const add = (geometry, material, x, y, z, parent = scene) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const box = (w, h, d, material, x, y, z, parent = scene) =>
    add(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const texture = (width, height, paint) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    paint(context, width, height);
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return result;
  };

  scene.background = new THREE.Color(0x020a06);
  scene.fog = new THREE.FogExp2(0x06150c, 0.006);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  if (hdrSupported) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    scene.environmentIntensity = 0.45;
    room.dispose();
    pmrem.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xbbeed0, 0x10261a, 1.8));

  const floorMap = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#33483d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) {
      const shade = 55 + i % 45;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.12)`;
      ctx.fillRect(i * 73 % w, i * 137 % h, 2, 2);
    }
    ctx.strokeStyle = '#0b1913';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, w, h);
    for (const x of [14, w - 14]) for (const y of [14, h - 14]) {
      ctx.fillStyle = '#89939b'; ctx.fillRect(x, y, 4, 4);
    }
  });
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(28, 28);
  const floor = add(new THREE.PlaneGeometry(56, 56), new THREE.MeshStandardMaterial({
    map: floorMap, color: 0x7f9f8b, roughness: 0.42, metalness: 0.25,
  }), 0, -0.035, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  box(56.4, 0.5, 56.4, black, 0, -0.32, 0);
  box(56.8, 0.12, 56.8, trim, 0, -0.58, 0);
  for (const side of [-1, 1]) {
    box(56.5, 0.025, 0.035, blue, 0, -0.48, side * 28.2);
    box(0.035, 0.025, 56.5, blue, side * 28.2, -0.48, 0);
  }
  const wall = new THREE.MeshStandardMaterial({ color: 0x0b1c12, roughness: 0.65, metalness: 0.35 });
  for (const side of [-1, 1]) {
    if (side < 0) {
      box(0.35, 9.5, 56, wall, side * 28, 4.7, 0);
      box(56, 9.5, 0.35, wall, 0, 4.7, side * 28);
    }
    box(0.1, 0.12, 46, amber, side * 22.8, 0.025, 0);
    box(46, 0.12, 0.1, amber, 0, 0.025, side * 22.8);
    for (let z = -24; z <= 24; z += 8) {
      box(0.5, 9.2, 0.5, trim, side * 27.5, 4.6, z);
      box(0.65, 0.15, 4, blue, side * 22.6, 0.06, z);
    }
  }
  for (let z = -24; z <= -18; z += 6) {
    box(55, 0.3, 0.25, trim, 0, 9, z);
    for (const x of [-18, 0, 18]) {
      box(0.5, 0.18, 3.8, metal, x, 8.8, z);
      box(0.38, 0.025, 3.5, whiteLight, x, 8.69, z);
    }
  }
  for (const x of [-14, 14]) for (const z of [-14, 14]) {
    const light = new THREE.SpotLight(x < 0 ? 0xa1ffd0 : 0xd8ffe5, 1250, 65, Math.PI * 0.33, 0.7, 2);
    light.position.set(x, 8.5, z);
    light.target.position.set(x * 0.4, 0, z * 0.4);
    light.castShadow = x < 0 && z > 0;
    if (light.castShadow) {
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.bias = -0.0005;
    }
    scene.add(light, light.target);
  }
  for (const x of [-26, 26]) {
    box(1.1, 0.12, 52, black, x, 7.8, 0);
    for (let cable = 0; cable < 5; cable++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x + cable * 0.13 - 0.3, 7.9, -26),
        new THREE.Vector3(x + cable * 0.13 - 0.3, 7.6, -8),
        new THREE.Vector3(x + cable * 0.13 - 0.3, 7.75, 12),
        new THREE.Vector3(x + cable * 0.13 - 0.3, 7.9, 26),
      ]);
      add(new THREE.TubeGeometry(curve, 24, 0.035, 5, false), cable % 2 ? black : blue, 0, 0, 0);
    }
    for (let z = -24; z < 25; z += 4) {
      box(1.3, 0.05, 0.06, trim, x, 7.85, z);
      box(0.04, 1, 0.04, trim, x, 8.4, z);
    }
  }

  const rackMap = texture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#07110c'; ctx.fillRect(0, 0, w, h);
    for (let unit = 0; unit < 19; unit++) {
      const y = 52 + unit * 48;
      const gradient = ctx.createLinearGradient(0, y, 0, y + 42);
      gradient.addColorStop(0, '#20382b'); gradient.addColorStop(1, '#08140d');
      ctx.fillStyle = gradient; ctx.fillRect(24, y, w - 48, 41);
      ctx.fillStyle = '#060b11';
      for (let slot = 0; slot < 28; slot++) ctx.fillRect(42 + slot * 12, y + 8, 4, 24);
      ctx.fillStyle = unit % 4 ? '#6dffa1' : '#c4f8a4';
      for (let led = 0; led < 3; led++) ctx.fillRect(411 + led * 12, y + 12, 5, 5);
      ctx.fillStyle = '#91a5af'; ctx.font = '9px monospace'; ctx.fillText(`NODE ${String(unit + 1).padStart(2, '0')}`, 37, y + 37);
      ctx.strokeStyle = '#7b8990'; ctx.strokeRect(27, y + 14, 8, 16);
    }
    ctx.fillStyle = '#c4d2da'; ctx.font = 'bold 18px monospace'; ctx.fillText('CALDOVA / SOC COMPUTE', 28, 30);
  });
  const rackFace = new THREE.MeshStandardMaterial({
    map: rackMap, emissiveMap: rackMap, emissive: 0x2d6e45, emissiveIntensity: 0.45,
    metalness: 0.45, roughness: 0.55,
  });
  function cabinet(x, z, width = 0.94, height = 2.6, rotation = 0, batch = 'perimeter') {
    if (!rackBatches.has(batch)) rackBatches.set(batch, new Map());
    const materials = rackBatches.get(batch);
    const root = new THREE.Matrix4().makeRotationY(rotation);
    root.setPosition(x, 0, z);
    const part = (w, h, d, material, px, py, pz) => {
      if (!materials.has(material)) materials.set(material, []);
      transform.position.set(px, py, pz);
      transform.rotation.set(0, 0, 0);
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      materials.get(material).push(root.clone().multiply(transform.matrix));
    };
    part(width, height, 1.8, black, 0, height / 2, 0);
    part(width - 0.1, height - 0.12, 0.025, rackFace, 0, height / 2, 0.915);
    for (const side of [-1, 1]) part(0.035, height, 0.045, trim, side * (width / 2 - 0.025), height / 2, 0.92);
    part(width + 0.03, 0.08, 1.85, metal, 0, height + 0.02, 0);
    part(0.025, 0.25, 0.035, trim, width / 2 - 0.08, 1.25, 0.95);
    for (let led = 0; led < 6; led++) {
      ledPositions.push(new THREE.Vector3(width * 0.31, height * (0.18 + led * 0.105), 0.95).applyMatrix4(root));
    }
  }
  for (const [index, obstacle] of OBSTACLES.entries()) {
    const { x, z, width, depth, height } = obstacle;
    const hitbox = box(width, height, depth, hitboxMaterial, x, height / 2, z);
    hitbox.userData.assetId = ASSET_DEFINITIONS.find((asset) => asset.x === x && asset.z === z)?.id;
    blockers.push(hitbox);
    occluders.push({ hitbox, batch: index, materials: [], opacity: 1 });
    const columns = Math.round(width);
    for (let column = 0; column < columns; column++) {
      for (const side of [-1, 1]) cabinet(x + (column - (columns - 1) / 2) * width / columns, z + side * (depth / 2 - 0.95), width / columns - 0.06, height, side === 1 ? 0 : Math.PI, index);
    }
    box(width + 0.3, 0.05, depth + 0.3, metal, x, 0.015, z);
    for (const side of [-1, 1]) box(width + 0.3, 0.025, 0.06, blue, x, 0.05, z + side * (depth / 2 + 0.12));
  }
  for (const x of [-25.5, 25.5]) for (let z = -22; z <= 22; z += 1.1) cabinet(x, z, 0.96, 2.6, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  for (const x of [-0.68, 0.68]) for (const z of [-0.68, 0.68]) cabinet(x, z, 1.2, 3.2, z > 0 ? 0 : Math.PI, 'core');
  const coreHitbox = add(new THREE.CylinderGeometry(1.85, 1.85, 3.4, 12), hitboxMaterial, 0, 1.7, 0);
  coreHitbox.userData.assetId = 'core';
  blockers.push(coreHitbox);
  occluders.push({ hitbox: coreHitbox, batch: 'core', materials: [], opacity: 1 });
  const cabinetGeometry = new THREE.BoxGeometry(1, 1, 1);
  for (const [key, batches] of rackBatches) {
    for (const [source, matrices] of batches) {
      const material = source.clone();
      material.transparent = true;
      const instances = new THREE.InstancedMesh(cabinetGeometry, material, matrices.length);
      matrices.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
      instances.instanceMatrix.needsUpdate = true;
      instances.castShadow = true;
      instances.receiveShadow = true;
      scene.add(instances);
      const occluder = occluders.find((entry) => entry.batch === key);
      if (occluder) occluder.materials.push(material);
    }
  }
  const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 5, 4), new THREE.MeshBasicMaterial({ color: 0x83ffb0, toneMapped: false }), ledPositions.length);
  leds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(leds);
  const coreRing = add(new THREE.TorusGeometry(2.1, 0.025, 6, 80), blue, 0, 0.06, 0);
  coreRing.rotation.x = -Math.PI / 2;
  const packetMaterial = new THREE.MeshBasicMaterial({ color: 0x65ff9a, toneMapped: false });
  const packetInstances = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07), packetMaterial, 48);
  packetInstances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  packetInstances.frustumCulled = false;
  scene.add(packetInstances);
  for (const asset of [...ASSET_DEFINITIONS, { x: 4.5, z: 15 }]) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, 0),
      new THREE.Vector3(asset.x, 0.055, 0),
      new THREE.Vector3(asset.x, 0.055, asset.z),
    ], false, 'centripetal', 0);
    const cable = add(new THREE.TubeGeometry(path, 24, 0.018, 4, false), new THREE.MeshBasicMaterial({ color: 0x2d6875 }), 0, 0, 0);
    cable.renderOrder = 1;
    for (let index = 0; index < 16; index++) packets.push({ path, offset: index / 16 });
  }

  for (const [index, entry] of [{ id: 'core', name: 'NETWORK CORE', x: 0, z: 0, height: 3.2 }, ...ASSET_DEFINITIONS].entries()) {
    let screenContext;
    const screenMap = texture(640, 200, (ctx) => { screenContext = ctx; });
    const screen = add(new THREE.PlaneGeometry(2.6, 0.82), new THREE.MeshBasicMaterial({ map: screenMap }), entry.x, entry.height + 0.75, entry.z + 0.1);
    box(2.72, 0.94, 0.1, black, entry.x, entry.height + 0.75, entry.z);
    monitors.set(entry.id, { context: screenContext, texture: screenMap, name: entry.name, lastHealth: -1 });
    const light = new THREE.PointLight(index ? 0x9ac4ff : 0x7af0cd, 25, 10, 2);
    light.position.set(entry.x, 3.5, entry.z + 2.6);
    scene.add(light);
    screen.renderOrder = 1;
  }
  for (const side of [-1, 1]) for (const z of [-18, -6, 6, 18]) {
    box(0.3, 3.3, 2.8, black, side * 27.6, 2, z);
    const casing = new THREE.Group();
    casing.position.set(side * 27.35, 2, z);
    casing.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(casing);
    add(new THREE.TorusGeometry(0.96, 0.09, 6, 24), trim, 0, 0, 0, casing);
    const fan = new THREE.Group();
    casing.add(fan);
    for (let blade = 0; blade < 5; blade++) {
      const wing = box(0.16, 1.7, 0.08, metal, 0, 0, 0, fan);
      wing.rotation.z = blade / 5 * Math.PI;
    }
    fans.push(fan);
  }
  let commandContext;
  const commandMap = texture(1024, 384, (ctx) => { commandContext = ctx; });
  const commandScreen = add(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshBasicMaterial({ map: commandMap }), 0, 4.3, -27.7);
  box(12.3, 4.8, 0.15, black, 0, 4.3, -27.8);
  box(12.4, 0.045, 0.08, blue, 0, 6.72, -27.65);
  commandScreen.renderOrder = 1;
  let rainContext;
  const rainMap = texture(768, 512, (ctx) => { rainContext = ctx; });
  const rainMaterial = new THREE.MeshBasicMaterial({ map: rainMap, transparent: true, opacity: 0.27, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  add(new THREE.PlaneGeometry(54, 8), rainMaterial, 0, 4.8, -27.55);
  add(new THREE.PlaneGeometry(54, 8), rainMaterial, -27.55, 4.8, 0).rotation.y = Math.PI / 2;
  const hologramMaterial = rainMaterial.clone();
  hologramMaterial.opacity = 0.14;
  for (const [x, z] of [[-4.1, -1.3], [4.1, -3.3]]) {
    add(new THREE.PlaneGeometry(1.7, 4.5), hologramMaterial, x, 2.4, z).rotation.y = Math.PI / 4;
  }
  const floorCodeMap = rainMap.clone();
  floorCodeMap.wrapS = floorCodeMap.wrapT = THREE.RepeatWrapping;
  floorCodeMap.repeat.set(6, 6);
  const floorCode = add(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({
    map: floorCodeMap, color: 0x79ffa6, transparent: true, opacity: 0.035,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }), 0, 0.005, 0);
  floorCode.rotation.x = -Math.PI / 2;
  for (const x of [-9, -4.5, 4.5, 9]) {
    box(3.2, 0.16, 1.3, metal, x, 0.95, -25.3);
    box(0.15, 0.9, 0.9, black, x - 1.25, 0.45, -25.3);
    box(0.15, 0.9, 0.9, black, x + 1.25, 0.45, -25.3);
    const screen = add(new THREE.PlaneGeometry(1.7, 0.8), new THREE.MeshBasicMaterial({ map: commandMap }), x, 1.5, -25.55);
    screen.rotation.x = -0.12;
  }
  const focusRay = new THREE.Raycaster();
  let lastDisplay = -1;
  let lastRain = -1;
  renderer.shadowMap.needsUpdate = true;
  return {
    blockers,
    revealHero(camera, position, dt) {
      const target = new THREE.Vector3(position.x, 1.2, position.z);
      focusRay.set(camera.position, target.clone().sub(camera.position).normalize());
      focusRay.far = Math.max(0, camera.position.distanceTo(target) - 0.5);
      const blocked = new Set(focusRay.intersectObjects(blockers, false).map((hit) => hit.object));
      for (const entry of occluders) {
        entry.opacity = THREE.MathUtils.damp(entry.opacity, blocked.has(entry.hitbox) ? 0.22 : 1, 10, dt);
        for (const material of entry.materials) {
          material.opacity = entry.opacity;
          material.depthWrite = entry.opacity > 0.98;
        }
      }
    },
    update(time, dt, assets, coreHealth, telemetry) {
      for (const fan of fans) fan.rotation.z += dt * 2;
      ledPositions.forEach((point, index) => {
        transform.position.copy(point);
        transform.rotation.set(0, 0, 0);
        transform.scale.setScalar(0.65 + Math.max(0, Math.sin(time * 2.3 + index * 1.7)) * 0.7);
        transform.updateMatrix();
        leds.setMatrixAt(index, transform.matrix);
      });
      leds.instanceMatrix.needsUpdate = true;
      packets.forEach((packet, index) => {
        transform.position.copy(packet.path.getPoint((time * 0.12 + packet.offset) % 1));
        transform.scale.setScalar(0.65 + Math.sin(index + time * 2) * 0.15);
        transform.updateMatrix();
        packetInstances.setMatrixAt(index, transform.matrix);
      });
      packetInstances.instanceMatrix.needsUpdate = true;
      if (Math.floor(time * 8) !== lastRain) {
        lastRain = Math.floor(time * 8);
        const ctx = rainContext;
        ctx.clearRect(0, 0, 768, 512);
        ctx.font = '18px monospace';
        const glyphs = '01:<>/[]{}+-*';
        for (let column = 0; column < 42; column++) {
          const head = (time * (28 + column % 7 * 6) + column * 53) % 760;
          for (let row = 0; row < 20; row++) {
            const y = head - row * 23;
            if (y < 0 || y > 530) continue;
            ctx.fillStyle = row === 0 ? '#c8ffda' : `rgba(77,255,131,${(1 - row / 20) * 0.8})`;
            ctx.fillText(glyphs[(column * 7 + row * 3 + Math.floor(time * 2)) % glyphs.length], column * 19, y);
          }
        }
        rainMap.needsUpdate = true;
        floorCodeMap.needsUpdate = true;
      }
      if (Math.floor(time * 3) !== lastDisplay) {
        lastDisplay = Math.floor(time * 3);
        const ctx = commandContext;
        ctx.fillStyle = '#031109'; ctx.fillRect(0, 0, 1024, 384);
        ctx.strokeStyle = '#163d25'; ctx.lineWidth = 1;
        for (let x = 25; x < 1024; x += 38) { ctx.beginPath(); ctx.moveTo(x, 75); ctx.lineTo(x, 360); ctx.stroke(); }
        for (let y = 90; y < 384; y += 38) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(1000, y); ctx.stroke(); }
        ctx.fillStyle = '#8dffad'; ctx.font = 'bold 30px monospace'; ctx.fillText('CALDOVA SOC // LIVE RESPONSE', 30, 48);
        ctx.fillStyle = '#88b79c'; ctx.font = '17px monospace'; ctx.fillText('CISO KADJI BELL / PERCEPTION OPERATIONS', 32, 78);
        ctx.strokeStyle = '#39965b'; ctx.lineWidth = 3;
        const nodes = [[180, 218], [460, 150], [720, 230], [890, 140]];
        nodes.forEach(([x, y], index) => {
          const next = nodes[(index + 1) % nodes.length];
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(next[0], next[1]); ctx.stroke();
          ctx.fillStyle = '#7dff9f'; ctx.beginPath(); ctx.arc(x, y, 9 + Math.sin(time * 2 + index) * 2, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#b2e8c1'; ctx.font = '22px monospace';
        ctx.fillText(`${telemetry?.mode === 'training' ? 'TRAINING BAY' : `PHASE ${telemetry?.wave || 'STANDBY'}`}   /   ${telemetry?.enemies.length ?? 0} ACTIVE THREATS`, 32, 335);
        commandMap.needsUpdate = true;
      }
      for (const [id, monitor] of monitors) {
        const health = Math.ceil(id === 'core' ? coreHealth : assets.find((asset) => asset.id === id).health);
        if (monitor.lastHealth === health) continue;
        const ctx = monitor.context;
        ctx.fillStyle = '#04110a'; ctx.fillRect(0, 0, 640, 200);
        ctx.fillStyle = health < 30 ? '#ff8b76' : '#9af7d4';
        ctx.font = 'bold 25px monospace'; ctx.fillText(monitor.name, 24, 42);
        ctx.font = 'bold 60px monospace'; ctx.fillText(`${health}% ONLINE`, 24, 115);
        ctx.fillRect(24, 148, 592 * health / 100, 8);
        ctx.fillStyle = '#91acbc'; ctx.font = '16px monospace'; ctx.fillText('CALDOVA SOC / PROTECTED ORGANIZATION ASSET', 24, 185);
        monitor.texture.needsUpdate = true;
        monitor.lastHealth = health;
      }
    },
  };
}
