import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

const PALETTE = {
  ink: 0x07111f, slate: 0x102338, ivory: 0xf3eee1,
  cyan: 0x62ddf3, amber: 0xffcc7b, coral: 0xf47564, mint: 0x94f3c5,
  hostile: 0xf04c9f, violet: 0xa184ff,
};
const operatorArmor = new THREE.MeshStandardMaterial({ color: 0xa7b0b3, roughness: 0.65, metalness: 0.1 });
const heroArmor = new THREE.MeshStandardMaterial({ color: PALETTE.ivory, roughness: 0.58, metalness: 0.12 });
const undersuit = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.83, metalness: 0.12 });
const titanium = new THREE.MeshStandardMaterial({ color: 0x7f9cb0, roughness: 0.4, metalness: 0.6 });
const obsidian = new THREE.MeshStandardMaterial({ color: 0x0c0917, roughness: 0.6, metalness: 0.25, envMapIntensity: 0.2, flatShading: true });
const violetMetal = new THREE.MeshStandardMaterial({ color: 0x241038, roughness: 0.55, metalness: 0.22, envMapIntensity: 0.25, flatShading: true });
const friendlyLight = new THREE.MeshBasicMaterial({ color: PALETTE.cyan, toneMapped: false });
const operatorMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.2 });
const roleColors = { red: PALETTE.coral, blue: new THREE.Color(ROLES.blue.color).getHex(), green: new THREE.Color(ROLES.green.color).getHex() };
const roleLights = Object.fromEntries(Object.entries(roleColors).map(([role, color]) => [role, new THREE.MeshBasicMaterial({ color, toneMapped: false })]));
const roleMaterials = Object.fromEntries(Object.keys(ROLES).map((role) => [
  role, new THREE.MeshStandardMaterial({
    color: roleColors[role], emissive: roleColors[role], emissiveIntensity: 0.18, roughness: 0.5, metalness: 0.2,
  }),
]));
const threatColors = { ttp: PALETTE.hostile, ioc: 0xe83eac, swarm: 0xc64edb, shell: 0xdb3e99, boss: PALETTE.hostile };
const threatMaterials = Object.fromEntries(Object.keys(THREATS).map((type) => [
  type, new THREE.MeshStandardMaterial({
    color: threatColors[type], emissive: threatColors[type], emissiveIntensity: 0.75,
    roughness: 0.5, metalness: 0.14, envMapIntensity: 0.2, flatShading: true,
  }),
]));
const add = (geometry, material, parent, x = 0, y = 0, z = 0) => {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};
const rounded = (w, h, d, material, parent, x = 0, y = 0, z = 0) =>
  add(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.18), material, parent, x, y, z);
const box = (w, h, d, material, parent, x = 0, y = 0, z = 0) =>
  add(new THREE.BoxGeometry(w, h, d), material, parent, x, y, z);
const floorRing = (inner, outer, material, parent, height = 0.035, segments = 48) => {
  const object = add(new THREE.RingGeometry(inner, outer, segments), material, parent, 0, height);
  object.rotation.x = -Math.PI / 2;
  return object;
};
const transparentInk = (color, opacity) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
});

function bakeArmor(parent, excluded = []) {
  // One colored mesh per rigid limb keeps a full reinforcement squad inexpensive to draw.
  const meshes = parent.children.filter((child) =>
    child.isMesh && child.material.isMeshStandardMaterial && child.children.length === 0 && !excluded.includes(child));
  if (meshes.length < 2) return;
  const parts = meshes.map((mesh) => {
    mesh.updateMatrix();
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrix);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    const color = mesh.material.color;
    for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  });
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  for (const mesh of meshes) {
    parent.remove(mesh);
    mesh.geometry.dispose();
  }
  add(geometry, operatorMaterial, parent);
}

export function createAgentVisual(role, hero = false) {
  const group = new THREE.Group();
  const accent = roleMaterials[role];
  const armor = hero ? heroArmor : operatorArmor;
  if (!accent) throw new RangeError(`Unknown agent visual: ${role}`);
  group.name = hero ? 'kadji-signal-knight' : `glasshouse-${role}-operator`;
  const torso = new THREE.Group();
  torso.position.y = 1.1;
  group.add(torso);
  rounded(0.55, 0.6, 0.36, undersuit, torso);
  rounded(0.61, 0.35, 0.39, hero ? accent : armor, torso, 0, 0.13);
  rounded(0.43, 0.23, 0.095, hero ? armor : accent, torso, 0, 0.09, 0.23);
  rounded(0.5, 0.11, 0.39, titanium, torso, 0, -0.29);
  box(0.19, 0.045, 0.025, friendlyLight, torso, 0, 0.17, 0.286);
  rounded(0.45, 0.4, 0.18, accent, torso, 0, 0.02, -0.27);
  rounded(0.36, 0.38, 0.34, role === 'red' ? armor : accent, torso, 0, 0.53, 0.015);
  rounded(0.3, 0.115, 0.08, undersuit, torso, 0, 0.55, 0.2);
  rounded(0.265, 0.045, 0.09, friendlyLight, torso, 0, 0.57, 0.214);
  box(0.11, 0.045, 0.24, accent, torso, 0, 0.725, -0.005);
  const legs = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.81, 0);
    group.add(leg);
    rounded(0.22, 0.39, 0.23, undersuit, leg, 0, -0.17);
    rounded(0.23, 0.19, 0.11, armor, leg, 0, -0.34, 0.12);
    rounded(0.23, 0.28, 0.24, armor, leg, 0, -0.53);
    rounded(0.27, 0.15, 0.38, undersuit, leg, 0, -0.71, 0.07);
    legs.push(leg);
    const arm = new THREE.Group();
    arm.position.set(side * 0.4, 0.21, 0);
    torso.add(arm);
    rounded(hero ? 0.31 : 0.27, 0.24, 0.38, side < 0 ? accent : armor, arm, 0, -0.015);
    rounded(0.16, 0.28, 0.19, undersuit, arm, 0, -0.25);
    rounded(0.21, 0.2, 0.24, armor, arm, 0, -0.42, 0.02);
    arms.push(arm);
  }
  const tool = new THREE.Group();
  tool.position.set(0.34, -0.16, 0.32);
  torso.add(tool);
  rounded(role === 'red' ? 0.2 : 0.24, 0.18, role === 'red' ? 0.64 : 0.35, undersuit, tool);
  rounded(0.1, 0.08, 0.33, armor, tool, 0, 0.09, 0.04);
  const muzzle = rounded(0.14, 0.1, 0.045, friendlyLight, tool, 0, 0.01, role === 'red' ? 0.34 : 0.2);
  if (role === 'blue') {
    const buckler = add(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 6), accent, arms[0], -0.03, -0.32, 0.13);
    buckler.rotation.x = Math.PI / 2;
    box(0.05, 0.28, 0.025, armor, buckler, 0, 0, 0.05);
  } else if (role === 'green') {
    box(0.25, 0.065, 0.04, armor, torso, 0, 0.02, -0.38);
    box(0.065, 0.25, 0.04, armor, torso, 0, 0.02, -0.38);
    rounded(0.23, 0.12, 0.06, accent, arms[0], 0, -0.36, 0.18);
  }
  const cape = hero ? add(new THREE.PlaneGeometry(0.62, 0.86, 3, 4), new THREE.MeshStandardMaterial({
    color: PALETTE.coral, roughness: 0.9, side: THREE.DoubleSide,
  }), torso, -0.08, -0.23, -0.39) : null;
  if (cape) cape.rotation.x = -0.16;
  const haloMaterial = transparentInk(hero ? PALETTE.cyan : roleColors[role], hero ? 0.9 : 0.7);
  const halo = floorRing(hero ? 0.53 : 0.34, hero ? 0.59 : 0.38, haloMaterial, group);
  const marker = add(new THREE.TorusGeometry(hero ? 0.32 : 0.17, 0.018, 4, 32), friendlyLight, group, 0, hero ? 1.98 : 1.94);
  marker.rotation.x = Math.PI / 2;
  marker.visible = hero;
  if (!hero && role === 'blue') {
    const shieldMark = add(new THREE.RingGeometry(0.14, 0.26, 6), roleLights.blue, group, 0, 2.12);
    shieldMark.rotation.x = -Math.PI / 2;
  } else if (!hero && role === 'green') {
    box(0.46, 0.045, 0.12, roleLights.green, group, 0, 2.12);
    box(0.12, 0.045, 0.46, roleLights.green, group, 0, 2.12);
  }
  const castMaterial = transparentInk(roleColors[role], 0);
  const castRing = floorRing(0.6, 0.68, castMaterial, group, 0.045, role === 'blue' ? 6 : 48);
  castRing.visible = false;
  const shadow = add(new THREE.CircleGeometry(hero ? 0.56 : 0.42, 24), transparentInk(0x020712, 0.32), group, 0, 0.018);
  shadow.rotation.x = -Math.PI / 2;
  for (const bone of [...legs, ...arms, tool, torso]) bakeArmor(bone, [cape]);
  const scale = hero ? 1.4 : 1.05;
  group.scale.setScalar(scale);
  group.userData = {
    legs, arms, torso, tool, cape, hero, role, scale,
    recoil: 0, casting: 0, spawn: hero ? 1 : 0,
    halo, marker, castRing, muzzle,
    ownedMaterials: [shadow.material, haloMaterial, castMaterial, ...(cape ? [cape.material] : [])],
  };
  if (!hero) group.scale.y = scale * 0.25;
  return group;
}

export function animateAgent(group, time, dt, moving, yaw, reducedMotion) {
  if (!(dt > 0)) return;
  const data = group.userData;
  const turn = Math.atan2(Math.sin(yaw - group.rotation.y), Math.cos(yaw - group.rotation.y));
  group.rotation.y += turn * (reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
  data.spawn = reducedMotion ? 1 : Math.min(1, data.spawn + dt * 4);
  data.recoil = Math.max(0, data.recoil - dt * 7);
  data.casting = Math.max(0, data.casting - dt);
  group.scale.y = data.scale * (reducedMotion ? 1 : 0.25 + 0.75 * (1 - (1 - data.spawn) ** 3));
  const gait = moving && !reducedMotion ? Math.sin(time * 10) : 0;
  data.torso.position.y = 1.1 + (reducedMotion ? 0 : Math.abs(gait) * 0.025);
  data.torso.rotation.z = gait * 0.03;
  data.legs.forEach((leg, index) => { leg.rotation.x = gait * (index ? -0.45 : 0.45); });
  data.arms[0].rotation.x = data.casting > 0 ? -1.05 : -0.12 - gait * 0.2;
  data.arms[1].rotation.x = data.casting > 0 ? -1.2 : -0.64 - (reducedMotion ? 0 : data.recoil * 0.24);
  data.tool.position.z = 0.32 - (reducedMotion ? 0 : data.recoil * 0.12);
  data.tool.rotation.x = reducedMotion ? 0 : -data.recoil * 0.14;
  data.muzzle.scale.setScalar(1 + data.recoil * (reducedMotion ? 0.35 : 0.85));
  data.castRing.visible = data.casting > 0;
  data.castRing.material.opacity = Math.min(0.85, data.casting * 1.7);
  data.castRing.scale.setScalar(reducedMotion || data.casting === 0 ? 1 : 1 + (0.5 - Math.min(0.5, data.casting)) * 0.7);
  data.halo.material.opacity = data.hero ? 0.88 : 0.65 + (1 - data.spawn) * 0.3;
  if (data.cape) {
    const positions = data.cape.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const fall = (0.43 - positions.getY(i)) / 0.86;
      positions.setZ(i, reducedMotion ? 0 : Math.sin(time * 3 + positions.getX(i) * 5 + fall * 3) * fall * (moving ? 0.13 : 0.025));
    }
    positions.needsUpdate = true;
  }
}

export function createThreatVisual(type) {
  const group = new THREE.Group();
  const accent = threatMaterials[type];
  if (!accent) throw new RangeError(`Unknown threat visual: ${type}`);
  group.name = `signal-war-${type}-construct`;
  const coreMaterial = accent.clone();
  const core = add(new THREE.OctahedronGeometry(type === 'boss' ? 0.48 : 0.28), coreMaterial, group, 0, 1.1, 0.12);
  const rotors = [];
  if (type === 'ttp') {
    for (let i = 0; i < 3; i++) {
      const angle = i * Math.PI * 2 / 3;
      const blade = add(new THREE.ConeGeometry(0.26, 0.92, 3), obsidian, group, Math.sin(angle) * 0.4, 1.12, Math.cos(angle) * 0.4);
      blade.rotation.set(0.35, angle, -0.4);
      box(0.055, 0.56, 0.045, accent, blade, 0, -0.08, 0.14);
      rotors.push(blade);
    }
    core.position.z = 0.43;
  } else if (type === 'ioc') {
    for (const side of [-1, 1]) {
      const plate = box(0.25, 1.18, 0.62, obsidian, group, side * 0.44, 1.1);
      plate.rotation.z = -side * 0.24;
      box(0.055, 0.74, 0.04, accent, plate, -side * 0.08, 0, 0.33);
      rotors.push(plate);
    }
    for (let i = 0; i < 3; i++) {
      const tine = add(new THREE.ConeGeometry(0.09, 0.62, 4), violetMetal, group, (i - 1) * 0.27, 1.13, 0.42);
      tine.rotation.x = Math.PI / 2;
      add(new THREE.OctahedronGeometry(0.07), accent, tine, 0, -0.24);
    }
  } else if (type === 'swarm') {
    const body = add(new THREE.ConeGeometry(0.43, 1.45, 3), obsidian, group, 0, 0.83, 0.1);
    body.rotation.x = Math.PI / 2;
    core.position.set(0, 0.87, 0.42);
    core.scale.setScalar(0.72);
    for (const side of [-1, 1]) {
      const fin = add(new THREE.ConeGeometry(0.2, 0.9, 3), violetMetal, group, side * 0.52, 0.86, -0.15);
      fin.rotation.set(Math.PI / 2, 0, side * 0.45);
      box(0.065, 0.57, 0.055, accent, fin, 0, 0, 0.12);
      rotors.push(fin);
    }
  } else if (type === 'shell') {
    add(new THREE.CylinderGeometry(0.72, 0.9, 0.25, 4), obsidian, group, 0, 0.2).rotation.y = Math.PI / 4;
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + i * Math.PI / 2;
      const plate = add(new THREE.ConeGeometry(0.25, 1.6, 4), obsidian, group, Math.sin(angle) * 0.57, 1.1, Math.cos(angle) * 0.57);
      plate.rotation.y = angle;
      box(0.055, 0.9, 0.055, accent, plate, 0, -0.1, 0.16);
    }
    const frame = add(new THREE.TorusGeometry(0.72, 0.055, 3, 4), accent, group, 0, 1.68);
    frame.rotation.x = Math.PI / 2;
    rotors.push(frame);
    core.scale.y = 1.8;
  } else {
    const body = add(new THREE.OctahedronGeometry(0.72), obsidian, group, 0, 1.15);
    body.scale.set(1, 1.25, 0.7);
    core.position.z = 0.52;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const blade = new THREE.Group();
      blade.position.set(Math.sin(angle) * 0.96, 1.2, Math.cos(angle) * 0.96);
      blade.rotation.z = -Math.sin(angle) * 0.3;
      group.add(blade);
      add(new THREE.ConeGeometry(0.21, 1.35, 3), obsidian, blade);
      add(new THREE.ConeGeometry(0.07, 0.9, 3), accent, blade, 0, 0.07, 0.14);
      rotors.push(blade);
    }
    for (let i = 0; i < 3; i++) {
      add(new THREE.ConeGeometry(0.11, i === 1 ? 0.8 : 0.55, 4), accent, group, (i - 1) * 0.34, 2.04);
    }
  }
  const hostileMarkMaterial = transparentInk(PALETTE.violet, 0.52);
  const hostileMark = floorRing(0.73, 0.78, hostileMarkMaterial, group, 0.025, 3);
  const warningMaterial = transparentInk(PALETTE.amber, 0.8);
  const warning = floorRing(0.85, 0.93, warningMaterial, group, 0.04, 3);
  warning.visible = false;
  const chargeMaterial = transparentInk(PALETTE.hostile, 0.9);
  const chargeArc = floorRing(0.99, 1.08, chargeMaterial, group, 0.045, 48);
  chargeArc.visible = false;
  group.scale.setScalar(type === 'boss' ? 2 : type === 'swarm' ? 0.86 : 1.12);
  group.userData = {
    core, rotors, warning, chargeArc, hostileMark, hit: 0, lastHealth: null,
    rotorRest: rotors.map((rotor) => rotor.rotation.clone()),
    ownedMaterials: [coreMaterial, warningMaterial, chargeMaterial, hostileMarkMaterial],
  };
  return group;
}

export function animateThreat(group, enemy, time, dt, reducedMotion) {
  if (!(dt > 0)) return;
  const data = group.userData;
  data.hit = Math.max(0, data.hit - dt * 5);
  data.core.material.emissiveIntensity = 0.75 + data.hit * 1.4;
  data.core.material.emissive.set(data.hit > 0.4 ? PALETTE.ivory : threatColors[enemy.type]);
  if (!reducedMotion) {
    data.core.rotation.y += dt * 0.65;
    data.rotors.forEach((rotor, index) => {
      if (enemy.type === 'ttp') rotor.rotation.y += dt * (index % 2 ? -0.45 : 0.45);
      else if (enemy.type === 'shell') rotor.rotation.z += dt * 0.23;
      else rotor.rotation.x = data.rotorRest[index].x + Math.sin(time * 2 + index) * 0.055;
    });
  }
  const timer = Number.isFinite(enemy.attackTimer) ? enemy.attackTimer : 2;
  const charge = 1 - THREE.MathUtils.clamp(timer / 2, 0, 1);
  data.warning.visible = Boolean(enemy.attacking && timer < 2);
  data.chargeArc.visible = data.warning.visible;
  data.warning.material.opacity = 0.5 + charge * 0.45;
  data.warning.material.color.set(charge > 0.72 ? PALETTE.hostile : PALETTE.amber);
  data.warning.scale.setScalar(reducedMotion ? 1 : 1.14 - charge * 0.14);
  data.chargeArc.geometry.setDrawRange(0, Math.ceil(charge * 48) * 6);
  data.chargeArc.material.opacity = 0.65 + charge * 0.3;
}

export function disposeVisual(group) {
  const geometries = new Set();
  group.traverse((object) => { if (object.geometry) geometries.add(object.geometry); });
  for (const geometry of geometries) geometry.dispose();
  for (const material of group.userData.ownedMaterials ?? []) material.dispose();
}

export function createShieldMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uImpact: { value: 0 }, uColor: { value: new THREE.Color(ROLES.blue.color) } },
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
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.4);
        vec2 panel = fract(vUv * vec2(20.0, 12.0));
        float grid = smoothstep(0.95, 0.99, panel.x) + smoothstep(0.95, 0.99, panel.y);
        float impact = clamp(uImpact, 0.0, 1.0);
        float wave = 1.0 - smoothstep(0.015, 0.10, abs(vUv.y - (1.0 - impact)));
        float foot = 1.0 - smoothstep(0.02, 0.09, abs(vUv.y - 0.5));
        float scan = pow(0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 1.5), 24.0);
        float alpha = (fresnel * 0.54 + grid * 0.035 + foot * 0.08 + scan * 0.015 + wave * impact * 0.5)
          * clamp(uStrength, 0.0, 1.0);
        vec3 ivory = vec3(1.0, 0.88, 0.65);
        gl_FragColor = vec4(mix(uColor, ivory, wave * impact * 0.85), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function glowTexture(cross = false) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + 0.5) / size * 2 - 1;
    const dy = (y + 0.5) / size * 2 - 1;
    const alpha = cross ? ((Math.abs(dx) < 0.18 && Math.abs(dy) < 0.72) || (Math.abs(dy) < 0.18 && Math.abs(dx) < 0.72) ? 1 : 0)
      : Math.max(0, 1 - Math.hypot(dx, dy)) ** 1.6;
    const index = (y * size + x) * 4;
    pixels[index] = pixels[index + 1] = pixels[index + 2] = 255;
    pixels[index + 3] = Math.round(alpha * 255);
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Keep existing controller colors compatible while separating hostile fire from friendly Red.
function signalColor(tint) {
  const color = new THREE.Color(tint);
  const hex = color.getHex();
  for (const [type, definition] of Object.entries(THREATS)) {
    if (new THREE.Color(definition.color).getHex() === hex) return threatColors[type];
  }
  for (const [role, definition] of Object.entries(ROLES)) {
    if (new THREE.Color(definition.color).getHex() === hex) return roleColors[role];
  }
  return hex === 0xffa696 ? PALETTE.ivory : tint;
}

export function createCombatEffects(scene, reducedMotion = false) {
  const capacity = 512;
  const positions = new Float32Array(capacity * 3).fill(10000);
  const colors = new Float32Array(capacity * 3);
  const particles = Array.from({ length: capacity }, () => ({
    life: 0, duration: 1, velocity: new THREE.Vector3(), color: new THREE.Color(),
  }));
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
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false,
      toneMapped: false, side: THREE.DoubleSide,
    });
    const object = new THREE.InstancedMesh(shape, material, count);
    object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    object.frustumCulled = false;
    const states = Array.from({ length: count }, () => ({
      life: 0, duration: 1, color: new THREE.Color(), position: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(), radius: 1, length: 1,
    }));
    scene.add(object);
    return { object, states, cursor: 0 };
  };
  const beams = makePool(new THREE.CylinderGeometry(1, 1, 1, 5), 96);
  beams.object.name = 'signal-tracers';
  const rings = makePool(new THREE.RingGeometry(0.94, 1, 64), 40);
  rings.object.name = 'signal-impact-rings';
  const stamps = makePool(new THREE.RingGeometry(0.6, 1, 4), 32);
  stamps.object.name = 'signal-contact-stamps';
  const healTexture = glowTexture(true);
  const heals = Array.from({ length: 24 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: healTexture, color: roleColors.green, transparent: true, depthWrite: false, toneMapped: false,
    }));
    sprite.visible = false;
    sprite.name = 'restore-mote';
    scene.add(sprite);
    return { sprite, life: 0 };
  });
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const direction = new THREE.Vector3();
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const floorQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  let particleCursor = 0;
  let healCursor = 0;
  function sparks(point, tint, count, force = 2) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const index = particleCursor++ % capacity;
      const particle = particles[index];
      particle.life = particle.duration = 0.22 + Math.random() * 0.25;
      particle.color.set(tint);
      particle.velocity.set((Math.random() - 0.5) * force, Math.random() * force, (Math.random() - 0.5) * force);
      positions.set([point.x, point.y ?? 1, point.z], index * 3);
    }
  }
  function ring(point, tint, radius, duration = 0.5, pool = rings) {
    const state = pool.states[pool.cursor++ % pool.states.length];
    state.life = state.duration = duration;
    state.color.set(tint);
    state.position.set(point.x, 0.08, point.z);
    state.quaternion.copy(floorQuaternion);
    state.radius = radius;
  }
  function beam(action, tint, width, duration) {
    start.set(action.from.x, action.from.y ?? 1.2, action.from.z);
    end.set(action.to.x, action.to.y ?? 1.2, action.to.z);
    direction.subVectors(end, start);
    const length = direction.length();
    if (length < 0.001) return;
    const state = beams.states[beams.cursor++ % beams.states.length];
    state.life = state.duration = duration;
    state.color.set(tint);
    state.length = length;
    state.position.copy(start).add(end).multiplyScalar(0.5);
    state.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
    state.radius = width;
  }
  function heal(point) {
    const state = heals[healCursor++ % heals.length];
    state.life = 0.85;
    state.sprite.position.set(point.x + (reducedMotion ? 0 : (Math.random() - 0.5) * 0.7), (point.y ?? 1) + 0.35, point.z);
    state.sprite.scale.setScalar(0.56);
    state.sprite.visible = true;
  }
  function updatePool(pool, dt, isRing) {
    pool.states.forEach((state, index) => {
      state.life = Math.max(0, state.life - dt);
      transform.position.copy(state.position);
      transform.quaternion.copy(state.quaternion);
      if (state.life > 0) {
        const progress = 1 - state.life / state.duration;
        const radius = isRing ? state.radius * (reducedMotion ? 1 : 0.22 + progress * 0.78) : state.radius * (0.6 + state.life / state.duration * 0.4);
        transform.scale.set(radius, isRing ? radius : state.length, isRing ? 1 : radius);
        color.copy(state.color).multiplyScalar(0.2 + state.life / state.duration * 0.8);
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
    dt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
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
    updatePool(stamps, dt, true);
    for (const state of heals) {
      state.life = Math.max(0, state.life - dt);
      state.sprite.visible = state.life > 0;
      if (state.life > 0) {
        if (!reducedMotion) state.sprite.position.y += dt * 0.55;
        state.sprite.material.opacity = Math.min(1, state.life / 0.4);
      }
    }
  }
  function clear() {
    for (const particle of particles) particle.life = 0;
    for (const pool of [beams, rings, stamps]) for (const state of pool.states) state.life = 0;
    for (const state of heals) state.life = 0;
    update(0);
  }
  clear();
  return {
    shot(action, tint, role = 'red') {
      const ink = signalColor(tint);
      beam(action, ink, role === 'red' ? 0.047 : 0.032, role === 'red' ? 0.13 : 0.26);
      if (role === 'green') {
        heal(action.to);
        ring(action.to, roleColors.green, 0.6, 0.48, stamps);
      } else if (role === 'blue') {
        ring(action.to, roleColors.blue, 0.7, 0.35);
        sparks(action.to, PALETTE.ivory, 3, 1.2);
      } else {
        sparks(action.from, PALETTE.ivory, 2, 0.7);
        sparks(action.to, ink, 4, 1.6);
        ring(action.to, ink, 0.28, 0.22, stamps);
      }
    },
    hit(point, tint, destroyed = false) {
      const ink = signalColor(tint);
      sparks(point, ink, destroyed ? 22 : 6, destroyed ? 3.8 : 1.8);
      ring(point, ink, destroyed ? 1.3 : 0.42, destroyed ? 0.45 : 0.3);
      ring(point, PALETTE.ivory, destroyed ? 0.8 : 0.24, 0.18, stamps);
    },
    pulse(point, tint, radius = 14) {
      const ink = signalColor(tint);
      ring(point, ink, radius, 0.65);
      ring(point, PALETTE.ivory, Math.min(1.5, radius), 0.35, stamps);
      sparks({ ...point, y: 0.3 }, ink, 22, 4);
    },
    arrival(point, tint) {
      const ink = signalColor(tint);
      if (!reducedMotion) beam({ from: { ...point, y: 3.8 }, to: { ...point, y: 0.05 } }, ink, 0.055, 0.28);
      ring(point, ink, 0.9, 0.5);
      ring(point, PALETTE.ivory, 0.55, 0.35, stamps);
    },
    move(point) { ring(point, PALETTE.cyan, 0.75, 0.5); },
    update, clear,
    activeCount() {
      let count = 0;
      for (const particle of particles) if (particle.life > 0) count++;
      for (const pool of [beams, rings, stamps]) for (const state of pool.states) if (state.life > 0) count++;
      for (const state of heals) if (state.life > 0) count++;
      return count;
    },
    dispose() {
      clear();
      for (const object of [points, beams.object, rings.object, stamps.object, ...heals.map((entry) => entry.sprite)]) {
        scene.remove(object);
        if (!object.isSprite && object.geometry) object.geometry.dispose();
        object.material.dispose();
      }
      sparkTexture.dispose();
      healTexture.dispose();
    },
  };
}
