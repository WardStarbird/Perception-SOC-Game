import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROLES, THREATS } from './game.js';

export const DEFAULT_VIEW_SIZE = 13.5;

export function getFrameDelta(timestamp, previousTimestamp) {
  if (!Number.isFinite(timestamp) || (previousTimestamp !== null && !Number.isFinite(previousTimestamp))) {
    throw new TypeError('Animation timestamps must be finite');
  }
  if (previousTimestamp === null) return 0;
  return Math.max(0, Math.min((timestamp - previousTimestamp) / 1000, 0.05));
}

export function positionIsometricCamera(camera, target) {
  camera.position.copy(target).add(new THREE.Vector3(30, 30, 30));
  camera.lookAt(target);
  camera.updateMatrixWorld();
}

export function resizeIsometricCamera(camera, aspect, size = DEFAULT_VIEW_SIZE) {
  camera.left = -size * aspect;
  camera.right = size * aspect;
  camera.top = size;
  camera.bottom = -size;
  camera.updateProjectionMatrix();
}

export function createIsometricCamera(aspect, size = DEFAULT_VIEW_SIZE) {
  const camera = new THREE.OrthographicCamera(-size * aspect, size * aspect, size, -size, 0.1, 180);
  positionIsometricCamera(camera, new THREE.Vector3());
  return camera;
}

const armor = new THREE.MeshStandardMaterial({ color: 0x314d41, roughness: 0.42, metalness: 0.45 });
const undersuit = new THREE.MeshStandardMaterial({ color: 0x07100d, roughness: 0.78, metalness: 0.15 });
const titanium = new THREE.MeshStandardMaterial({ color: 0x88aa99, roughness: 0.35, metalness: 0.7 });
const roleMaterials = Object.fromEntries(Object.entries(ROLES).map(([role, definition]) => [
  role, new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.4 }),
]));
const threatMaterials = Object.fromEntries(Object.entries(THREATS).map(([type, definition]) => [
  type, new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.5 }),
]));
const add = (geometry, material, parent, x = 0, y = 0, z = 0) => {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};
const rounded = (w, h, d, material, parent, x = 0, y = 0, z = 0) =>
  add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18), material, parent, x, y, z);

export function createAgentVisual(role, hero = false) {
  const group = new THREE.Group();
  const accent = roleMaterials[role];
  if (!accent) throw new RangeError(`Unknown agent visual: ${role}`);
  const torso = new THREE.Group();
  torso.position.y = 1.08;
  group.add(torso);
  rounded(0.47, 0.62, 0.31, armor, torso);
  rounded(0.32, 0.34, 0.055, accent, torso, 0, 0.04, 0.18);
  rounded(0.4, 0.1, 0.36, titanium, torso, 0, -0.3);
  const head = add(new THREE.SphereGeometry(0.21, 12, 10), armor, torso, 0, 0.51);
  head.scale.set(0.92, 1.13, 0.95);
  rounded(0.31, 0.072, 0.09, accent, torso, 0, 0.52, 0.17);
  add(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 8), undersuit, torso, 0, 0.32);
  const legs = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.82, 0);
    group.add(leg);
    rounded(0.18, 0.37, 0.2, undersuit, leg, 0, -0.18);
    rounded(0.19, 0.16, 0.22, accent, leg, 0, -0.39, 0.035);
    rounded(0.17, 0.31, 0.19, armor, leg, 0, -0.55);
    rounded(0.22, 0.13, 0.33, undersuit, leg, 0, -0.73, 0.07);
    legs.push(leg);
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 0.2, 0);
    torso.add(arm);
    rounded(0.24, 0.21, 0.31, hero ? accent : titanium, arm, 0, -0.025);
    rounded(0.13, 0.3, 0.15, armor, arm, 0, -0.23);
    rounded(0.12, 0.14, 0.15, accent, arm, 0, -0.4);
    arms.push(arm);
  }
  const tool = new THREE.Group();
  tool.position.set(0.32, -0.16, 0.29);
  torso.add(tool);
  rounded(0.16, 0.15, 0.48, armor, tool);
  rounded(0.055, 0.06, 0.36, accent, tool, 0, 0.06, 0.13);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 8), titanium, tool, 0, 0, 0.3).rotation.x = Math.PI / 2;
  const cape = hero ? add(new THREE.PlaneGeometry(0.53, 0.9, 4, 5), new THREE.MeshStandardMaterial({
    color: 0x07110c, roughness: 0.85, side: THREE.DoubleSide,
  }), torso, 0, -0.24, -0.2) : null;
  if (cape) cape.rotation.x = -0.13;
  const marker = add(new THREE.TorusGeometry(hero ? 0.35 : 0.2, 0.018, 4, 24), accent, group, 0, 1.95);
  marker.rotation.x = Math.PI / 2;
  marker.visible = !hero;
  const shadow = add(new THREE.CircleGeometry(hero ? 0.58 : 0.4, 24), new THREE.MeshBasicMaterial({
    color: 0x00040a, transparent: true, opacity: 0.22, depthWrite: false,
  }), group, 0, 0.025, 0);
  shadow.rotation.x = -Math.PI / 2;
  group.scale.setScalar(hero ? 1.28 : 1);
  group.userData = {
    legs, arms, torso, tool, cape, hero, role, scale: hero ? 1.28 : 1,
    recoil: 0, casting: 0, spawn: hero ? 1 : 0, ownedMaterials: [shadow.material, ...(cape ? [cape.material] : [])],
  };
  if (!hero) group.scale.y = 0.25;
  return group;
}

export function animateAgent(group, time, dt, moving, yaw, reducedMotion) {
  if (dt === 0) return;
  const data = group.userData;
  const turn = Math.atan2(Math.sin(yaw - group.rotation.y), Math.cos(yaw - group.rotation.y));
  group.rotation.y += turn * (reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
  data.spawn = Math.min(1, data.spawn + dt * 4);
  data.recoil = Math.max(0, data.recoil - dt * 7);
  data.casting = Math.max(0, data.casting - dt);
  group.scale.y = data.scale * (reducedMotion ? 1 : 0.25 + 0.75 * (1 - (1 - data.spawn) ** 3));
  data.torso.position.y = 1.08 + (!reducedMotion ? Math.sin(time * 2.2) * 0.018 : 0);
  data.torso.rotation.z = moving && !reducedMotion ? Math.sin(time * 11) * 0.025 : 0;
  data.legs.forEach((leg, index) => {
    leg.rotation.x = moving ? Math.sin(time * 11 + index * Math.PI) * 0.5 : 0;
  });
  data.arms[0].rotation.x = data.casting > 0 ? -1 : moving ? Math.sin(time * 11) * -0.22 : -0.1;
  data.arms[1].rotation.x = data.casting > 0 ? -1.2 : -0.6 - data.recoil * 0.16;
  data.tool.position.z = 0.29 - data.recoil * 0.09;
  if (data.cape && !reducedMotion) {
    const positions = data.cape.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const fall = (0.45 - positions.getY(i)) / 0.9;
      positions.setZ(i, Math.sin(time * 3 + positions.getX(i) * 5 + fall * 3) * fall * (moving ? 0.12 : 0.035));
    }
    positions.needsUpdate = true;
    data.cape.geometry.computeVertexNormals();
  }
}

export function createThreatVisual(type) {
  const group = new THREE.Group();
  const accent = threatMaterials[type];
  if (!accent) throw new RangeError(`Unknown threat visual: ${type}`);
  const coreMaterial = accent.clone();
  const core = add(new THREE.IcosahedronGeometry(type === 'boss' ? 0.54 : 0.32, 1), coreMaterial, group, 0, 1.15);
  if (type === 'boss') core.position.z = 0.35;
  const rotors = [];
  if (type === 'ttp') {
    add(new THREE.SphereGeometry(0.44, 12, 8), armor, group, 0, 1.15).scale.set(1, 0.7, 1);
    add(new THREE.SphereGeometry(0.19, 10, 8), accent, group, 0, 1.15, 0.37);
    for (let i = 0; i < 2; i++) {
      const ring = add(new THREE.TorusGeometry(0.65 + i * 0.1, 0.035, 5, 32, Math.PI * 1.6), accent, group, 0, 1.15);
      ring.rotation.x = Math.PI / 2 + i * 0.7;
      rotors.push(ring);
    }
  } else if (type === 'ioc') {
    rounded(0.76, 0.85, 0.45, armor, group, 0, 1.1);
    for (let i = 0; i < 3; i++) {
      const frame = add(new THREE.TorusGeometry(0.64 + i * 0.07, 0.045, 4, 4), accent, group, 0, 1.1, (i - 1) * 0.18);
      frame.rotation.z = Math.PI / 4;
      rotors.push(frame);
    }
  } else if (type === 'swarm') {
    add(new THREE.ConeGeometry(0.58, 1.2, 4), armor, group, 0, 0.95).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      const wing = rounded(0.14, 0.16, 1.1, accent, group, side * 0.6, 1);
      wing.rotation.z = side * 0.35;
      rotors.push(wing);
    }
  } else if (type === 'shell') {
    add(new THREE.CylinderGeometry(0.65, 0.85, 0.35, 6), titanium, group, 0, 0.25);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const plate = rounded(0.44, 1.25, 0.16, armor, group, Math.sin(angle) * 0.57, 1.05, Math.cos(angle) * 0.57);
      plate.rotation.y = angle;
      add(new THREE.CylinderGeometry(0.028, 0.028, 1.1, 5), accent, plate, 0, 0, 0.1);
    }
    const frame = add(new THREE.TorusGeometry(0.82, 0.055, 5, 6), accent, group, 0, 1.7);
    frame.rotation.x = Math.PI / 2;
    rotors.push(frame);
  } else {
    add(new THREE.OctahedronGeometry(0.8), armor, group, 0, 1.1).scale.set(1, 1.25, 0.7);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const blade = new THREE.Group();
      blade.position.set(Math.sin(angle) * 0.95, 1.2, Math.cos(angle) * 0.95);
      group.add(blade);
      add(new THREE.ConeGeometry(0.13, 0.9, 4), accent, blade);
      rotors.push(blade);
    }
    for (let i = 0; i < 3; i++) {
      add(new THREE.ConeGeometry(0.14, 0.75, 4), accent, group, (i - 1) * 0.35, 2.05);
    }
  }
  const warning = add(new THREE.RingGeometry(0.76, 0.87, 48, 1, 0, Math.PI * 1.8), new THREE.MeshBasicMaterial({
    color: 0xffc078, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false,
  }), group, 0, 0.06);
  warning.rotation.x = -Math.PI / 2;
  group.scale.setScalar(type === 'boss' ? 2 : type === 'swarm' ? 0.75 : 1);
  group.userData = { core, rotors, warning, hit: 0, lastHealth: null, ownedMaterials: [coreMaterial, warning.material] };
  return group;
}

export function animateThreat(group, enemy, time, dt, reducedMotion) {
  const data = group.userData;
  data.hit = Math.max(0, data.hit - dt * 5);
  data.core.material.emissiveIntensity = 1.5 + data.hit * 3 + (reducedMotion ? 0 : Math.sin(time * 3) * 0.3);
  data.core.rotation.y += reducedMotion ? 0 : dt * 0.6;
  if (!reducedMotion) data.rotors.forEach((rotor, index) => {
    rotor.rotation.y += dt * (index % 2 ? -0.6 : 0.5);
    rotor.rotation.z += dt * (enemy.type === 'ttp' ? 0.8 : 0.14);
  });
  data.warning.visible = Boolean(enemy.attacking && enemy.attackTimer < 2);
  data.warning.material.opacity = 0.2 + (1 - Math.min(1, enemy.attackTimer / 2)) * 0.65;
  data.warning.rotation.z = reducedMotion ? 0 : time * 0.8;
}

export function disposeVisual(group) {
  const geometries = new Set();
  group.traverse((object) => { if (object.geometry) geometries.add(object.geometry); });
  for (const geometry of geometries) geometry.dispose();
  for (const material of group.userData.ownedMaterials ?? []) material.dispose();
}

export function createShieldMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uImpact: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        vUv = uv;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uStrength;
      uniform float uImpact;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.5);
        vec2 cell = fract(vUv * vec2(30.0, 18.0));
        float grid = step(0.94, cell.x) + step(0.94, cell.y);
        float scan = pow(0.5 + 0.5 * sin(vUv.y * 30.0 - uTime * 2.0), 16.0);
        float alpha = (fresnel * 0.45 + grid * 0.035 + scan * 0.035 + uImpact * 0.18) * uStrength;
        gl_FragColor = vec4(vec3(0.20, 0.61, 1.0) * (1.0 + fresnel + uImpact), alpha);
      }`,
  });
}

function glowTexture(cross = false) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + 0.5) / size * 2 - 1;
    const dy = (y + 0.5) / size * 2 - 1;
    const alpha = cross ? ((Math.abs(dx) < 0.2 && Math.abs(dy) < 0.75) || (Math.abs(dy) < 0.2 && Math.abs(dx) < 0.75) ? 1 : 0)
      : Math.max(0, 1 - Math.hypot(dx, dy)) ** 2;
    const index = (y * size + x) * 4;
    pixels[index] = pixels[index + 1] = pixels[index + 2] = 255;
    pixels[index + 3] = Math.round(alpha * 255);
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createCombatEffects(scene, reducedMotion = false) {
  const capacity = 640;
  const positions = new Float32Array(capacity * 3).fill(10000);
  const colors = new Float32Array(capacity * 3);
  const particles = Array.from({ length: capacity }, () => ({ life: 0, duration: 1, velocity: new THREE.Vector3(), color: new THREE.Color() }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  const sparkTexture = glowTexture();
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 5, sizeAttenuation: false, map: sparkTexture, vertexColors: true, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  points.frustumCulled = false;
  scene.add(points);
  const makePool = (shape, count) => {
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const object = new THREE.InstancedMesh(shape, material, count);
    object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    object.frustumCulled = false;
    const states = Array.from({ length: count }, () => ({ life: 0, duration: 1, color: new THREE.Color(), position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), radius: 1, length: 1 }));
    scene.add(object);
    return { object, states, cursor: 0 };
  };
  const beams = makePool(new THREE.CylinderGeometry(1, 1, 1, 6), 64);
  const rings = makePool(new THREE.RingGeometry(0.95, 1, 64), 32);
  const healTexture = glowTexture(true);
  const heals = Array.from({ length: 24 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: healTexture, color: 0x8effb8, transparent: true, depthWrite: false, toneMapped: false }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, life: 0 };
  });
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const direction = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let particleCursor = 0;
  let healCursor = 0;
  function sparks(point, tint, count, force = 2) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const index = particleCursor++ % capacity;
      const particle = particles[index];
      particle.life = particle.duration = 0.3 + Math.random() * 0.4;
      particle.color.set(tint).multiplyScalar(1.8);
      particle.velocity.set((Math.random() - 0.5) * force, Math.random() * force, (Math.random() - 0.5) * force);
      positions.set([point.x, point.y ?? 1, point.z], index * 3);
    }
  }
  function ring(point, tint, radius, duration = 0.5) {
    const state = rings.states[rings.cursor++ % rings.states.length];
    state.life = state.duration = duration;
    state.color.set(tint);
    state.position.set(point.x, 0.08, point.z);
    state.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    state.radius = radius;
  }
  function beam(action, tint, width, duration) {
    const state = beams.states[beams.cursor++ % beams.states.length];
    state.life = state.duration = duration;
    state.color.set(tint);
    const start = new THREE.Vector3(action.from.x, action.from.y, action.from.z);
    const end = new THREE.Vector3(action.to.x, action.to.y, action.to.z);
    direction.subVectors(end, start);
    state.length = direction.length();
    state.position.copy(start).add(end).multiplyScalar(0.5);
    state.quaternion.setFromUnitVectors(up, direction.normalize());
    state.radius = width;
  }
  function heal(point) {
    const state = heals[healCursor++ % heals.length];
    state.life = 0.9;
    state.sprite.position.set(point.x + (Math.random() - 0.5) * 0.6, (point.y ?? 1) + 0.3, point.z);
    state.sprite.scale.setScalar(0.45);
    state.sprite.visible = true;
  }
  function updatePool(pool, dt, isRing) {
    pool.states.forEach((state, index) => {
      state.life = Math.max(0, state.life - dt);
      transform.position.copy(state.position);
      transform.quaternion.copy(state.quaternion);
      if (state.life > 0) {
        const progress = 1 - state.life / state.duration;
        const radius = isRing ? state.radius * (reducedMotion ? 1 : 0.12 + progress * 0.88) : state.radius;
        transform.scale.set(radius, isRing ? radius : state.length, isRing ? 1 : radius);
        color.copy(state.color).multiplyScalar((state.life / state.duration) * 1.6);
      } else {
        transform.scale.setScalar(0);
        color.set(0);
      }
      transform.updateMatrix();
      pool.object.setMatrixAt(index, transform.matrix);
      pool.object.setColorAt(index, color);
    });
    pool.object.instanceMatrix.needsUpdate = true;
    pool.object.instanceColor.needsUpdate = true;
  }
  function update(dt) {
    particles.forEach((particle, index) => {
      particle.life = Math.max(0, particle.life - dt);
      if (particle.life > 0) {
        positions[index * 3] += particle.velocity.x * dt;
        positions[index * 3 + 1] += particle.velocity.y * dt;
        positions[index * 3 + 2] += particle.velocity.z * dt;
        particle.velocity.y -= dt * 3;
        color.copy(particle.color).multiplyScalar(particle.life / particle.duration);
        colors.set([color.r, color.g, color.b], index * 3);
      } else {
        positions[index * 3 + 1] = 10000;
        colors.fill(0, index * 3, index * 3 + 3);
      }
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    updatePool(beams, dt, false);
    updatePool(rings, dt, true);
    for (const state of heals) {
      state.life = Math.max(0, state.life - dt);
      state.sprite.visible = state.life > 0;
      if (state.life > 0) {
        if (!reducedMotion) state.sprite.position.y += dt * 0.7;
        state.sprite.material.opacity = state.life / 0.9;
      }
    }
  }
  function clear() {
    for (const particle of particles) particle.life = 0;
    for (const state of [...beams.states, ...rings.states, ...heals]) state.life = 0;
    update(0);
  }
  clear();
  return {
    shot(action, tint, role = 'red') {
      beam(action, tint, role === 'red' ? 0.027 : 0.018, role === 'red' ? 0.13 : 0.24);
      if (role === 'green') heal(action.to);
      else if (role === 'red') { sparks(action.from, tint, 2, 0.8); sparks(action.to, tint, 4, 1.8); }
    },
    hit(point, tint, destroyed = false) { sparks(point, tint, destroyed ? 28 : 7, destroyed ? 4 : 2); ring(point, tint, destroyed ? 1.3 : 0.45, 0.4); },
    pulse(point, tint, radius = 14) { ring(point, tint, radius, 0.65); sparks({ ...point, y: 0.3 }, tint, 30, 5); },
    arrival(point, tint) { beam({ from: { ...point, y: 3.8 }, to: { ...point, y: 0 } }, tint, 0.045, 0.4); ring(point, tint, 0.8, 0.55); },
    move(point) { ring(point, 0x9dffb8, 0.8, 0.55); },
    update, clear,
    activeCount() { return particles.filter((particle) => particle.life > 0).length + [...beams.states, ...rings.states, ...heals].filter((state) => state.life > 0).length; },
    dispose() {
      for (const object of [points, beams.object, rings.object, ...heals.map((entry) => entry.sprite)]) {
        scene.remove(object);
        if (!object.isSprite && object.geometry) object.geometry.dispose();
        object.material.dispose();
      }
      sparkTexture.dispose(); healTexture.dispose();
    },
  };
}
