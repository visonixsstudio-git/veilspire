// What stands in the way: walls, trunks and boulders, and the ground itself.

const STEP = 1.2; // metres between looks along a line

export function insideCollider(world, p, margin = 0.15) {
  for (const c of world.collidersNear(p.x, p.z, 1)) {
    if (c.type === 'cylinder') {
      if (p.y < c.topY && Math.hypot(p.x - c.x, p.z - c.z) < c.r + margin) return true;
    } else if (c.box.distanceToPoint(p) <= margin) return true;
  }
  return false;
}

// Whether something at `from` can see `to`. Both are Vector3s at eye height.
export function canSee(world, from, to) {
  const steps = Math.ceil(from.distanceTo(to) / STEP);
  const p = from.clone();
  for (let i = 1; i < steps; i++) {
    p.lerpVectors(from, to, i / steps);
    if (p.y < world.groundHeight(p.x, p.z) || insideCollider(world, p, 0)) return false;
  }
  return true;
}
