export function findPath(start, destination, canWalk, bound) {
  const clearSegment = (a, b) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2));
    for (let i = 1; i <= steps; i++) {
      if (!canWalk(a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps)) return false;
    }
    return true;
  };
  if (!canWalk(destination.x, destination.z)) return null;
  if (clearSegment(start, destination)) return [{ ...destination }];
  const gridPoint = (point) => {
    const candidates = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const node = { x: Math.round(point.x) + dx, z: Math.round(point.z) + dz };
      if (canWalk(node.x, node.z) && clearSegment(point, node)) candidates.push(node);
    }
    candidates.sort((a, b) => Math.hypot(a.x - point.x, a.z - point.z) - Math.hypot(b.x - point.x, b.z - point.z));
    return candidates[0];
  };
  const origin = gridPoint(start);
  const goal = gridPoint(destination);
  if (!origin || !goal) return null;
  const key = (node) => `${node.x},${node.z}`;
  const first = { ...origin, cost: 0, estimate: 0, parent: null };
  const open = [first];
  const best = new Map([[key(first), 0]]);
  const closed = new Set();
  while (open.length) {
    let index = 0;
    for (let i = 1; i < open.length; i++) if (open[i].estimate < open[index].estimate) index = i;
    const current = open.splice(index, 1)[0];
    if (closed.has(key(current))) continue;
    if (current.x === goal.x && current.z === goal.z) {
      const path = [];
      for (let node = current; node; node = node.parent) path.unshift({ x: node.x, z: node.z });
      path.push({ ...destination });
      return path;
    }
    closed.add(key(current));
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (dx === 0 && dz === 0) continue;
      const x = current.x + dx;
      const z = current.z + dz;
      if (Math.abs(x) > bound || Math.abs(z) > bound || !canWalk(x, z)) continue;
      if (dx && dz && (!canWalk(current.x + dx, current.z) || !canWalk(current.x, current.z + dz))) continue;
      const cost = current.cost + Math.hypot(dx, dz);
      const node = { x, z, cost, estimate: cost + Math.hypot(goal.x - x, goal.z - z), parent: current };
      if (cost >= (best.get(key(node)) ?? Infinity)) continue;
      best.set(key(node), cost);
      open.push(node);
    }
  }
  return null;
}
