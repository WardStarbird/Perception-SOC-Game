import * as THREE from 'three';
import { THREATS } from './game.js';

export function createAttackTell(type) {
  if (!Object.hasOwn(THREATS, type)) throw new RangeError(`Unknown attack tell: ${type}`);
  const group = new THREE.Group();
  group.name = `attack-link-${type}`;
  group.visible = false;
  const color = THREATS[type].color;
  const strands = type === 'ioc' ? 3 : 1;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(strands * 24 * 6), 3));
  const rays = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false,
  }));
  rays.frustumCulled = false;
  group.add(rays);
  const shape = type === 'swarm' ? new THREE.ConeGeometry(0.18, 0.55, 3)
    : type === 'ttp' ? new THREE.RingGeometry(0.15, 0.22, 16)
      : type === 'boss' ? new THREE.OctahedronGeometry(0.2)
        : new THREE.BoxGeometry(type === 'ioc' ? 0.16 : 0.13, 0.13, 0.24);
  const packets = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ color, toneMapped: false }), strands * 6);
  packets.frustumCulled = false;
  packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(packets);
  const cable = type === 'shell' ? new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false,
  })) : null;
  if (cable) group.add(cable);
  group.userData = {
    type, strands, rays, packets, cable, paths: [], signature: '', time: 0,
    transform: new THREE.Object3D(), up: new THREE.Vector3(0, 1, 0),
    ownedMaterials: [rays.material, packets.material, ...(cable ? [cable.material] : [])],
  };
  return group;
}

export function updateAttackTell(group, enemy, target, charge, dt, reducedMotion = false) {
  group.visible = Boolean(enemy.attacking && enemy.targetId);
  if (!group.visible) return;
  const data = group.userData;
  data.time = reducedMotion ? 0 : data.time + Math.max(0, dt);
  const from = new THREE.Vector3(enemy.x, 1.3, enemy.z);
  const to = new THREE.Vector3(target.x, target.height / 2, target.z);
  const signature = [...from.toArray(), ...to.toArray()].join(',');
  if (signature !== data.signature) {
    data.signature = signature;
    const side = new THREE.Vector3(to.z - from.z, 0, from.x - to.x).normalize();
    data.paths = Array.from({ length: data.strands }, (_, strand) => {
      if (data.type === 'shell') {
        return new THREE.CatmullRomCurve3([
          from, from.clone().lerp(to, 0.2).setY(0.18),
          from.clone().lerp(to, 0.75).setY(0.18), to,
        ]);
      }
      const end = to.clone().addScaledVector(side, (strand - (data.strands - 1) / 2) * 0.8);
      const control = from.clone().lerp(end, 0.5);
      control.y += data.type === 'swarm' ? -0.5 : 0.7;
      return new THREE.QuadraticBezierCurve3(from, control, end);
    });
    const positions = data.rays.geometry.attributes.position;
    for (let strand = 0; strand < data.strands; strand++) {
      for (let segment = 0; segment < 24; segment++) {
        const start = data.paths[strand].getPoint(segment / 24);
        const end = data.paths[strand].getPoint((segment + 1) / 24);
        const index = (strand * 24 + segment) * 2;
        positions.setXYZ(index, start.x, start.y, start.z);
        positions.setXYZ(index + 1, end.x, end.y, end.z);
      }
    }
    positions.needsUpdate = true;
    if (data.cable) {
      data.cable.geometry.dispose();
      data.cable.geometry = new THREE.TubeGeometry(data.paths[0], 24, 0.075, 6, false);
    }
  }
  data.rays.material.opacity = 0.2 + charge * 0.55;
  for (let index = 0; index < data.packets.count; index++) {
    const path = data.paths[Math.floor(index / 6)];
    const progress = (index % 6 / 6 + data.time * (data.type === 'ioc' ? 2 : 0.65)) % 1;
    data.transform.position.copy(path.getPoint(progress));
    data.transform.quaternion.identity();
    if (data.type === 'swarm') data.transform.quaternion.setFromUnitVectors(data.up, path.getTangent(progress).normalize());
    if (data.type === 'ttp') data.transform.rotation.x = -Math.PI / 2;
    data.transform.updateMatrix();
    data.packets.setMatrixAt(index, data.transform.matrix);
  }
  data.packets.instanceMatrix.needsUpdate = true;
}
