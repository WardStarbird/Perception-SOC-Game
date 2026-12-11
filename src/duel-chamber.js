import * as THREE from 'three';

export function createDuelChamber() {
  const group = new THREE.Group();
  group.name = 'onyx-duel-chamber';
  group.visible = false;
  const dark = new THREE.MeshStandardMaterial({ color: 0x101426, roughness: 0.7, metalness: 0.3 });
  const violet = new THREE.MeshBasicMaterial({ color: 0xb48cff, toneMapped: false });
  const ivory = new THREE.MeshBasicMaterial({ color: 0xf3eee1, toneMapped: false });
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    group.add(object);
    return object;
  };
  const floor = add(new THREE.BoxGeometry(34, 0.5, 34), dark, 0, -0.3);
  floor.receiveShadow = true;
  const grid = new THREE.GridHelper(32, 16, 0x6d4c96, 0x283047);
  grid.position.y = -0.035;
  group.add(grid);
  for (const z of [-16, 16]) add(new THREE.BoxGeometry(32, 0.045, 0.1), violet, 0, 0.02, z);
  for (const x of [-16, 16]) add(new THREE.BoxGeometry(0.1, 0.045, 32), violet, x, 0.02);
  for (const x of [-14, 14]) for (const z of [-14, 14]) {
    add(new THREE.CylinderGeometry(0.45, 0.8, 5, 6), dark, x, 2.3, z);
    add(new THREE.BoxGeometry(0.08, 4.5, 0.12), violet, x, 2.4, z + 0.5);
  }
  const gateway = add(new THREE.TorusGeometry(3, 0.12, 6, 48), violet, 0, 3.2, -16);
  gateway.scale.y = 1.2;
  const ring = add(new THREE.RingGeometry(2.2, 2.28, 48), ivory, 0, 0.02);
  ring.rotation.x = -Math.PI / 2;
  add(new THREE.CylinderGeometry(1.7, 1.85, 0.4, 8), dark, 0, 0.2);
  const core = add(new THREE.OctahedronGeometry(0.95), ivory, 0, 1.6);
  core.scale.set(0.8, 1.4, 0.8);
  const hitbox = add(new THREE.CylinderGeometry(1.85, 1.85, 3.2, 12), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.6);
  hitbox.userData.assetId = 'core';
  return { group, blockers: [hitbox] };
}
