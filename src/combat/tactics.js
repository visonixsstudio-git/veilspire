// Decisions the valley's enemies make, kept apart from how they look so that
// they can be tested. Positions only need x and z unless it says otherwise.

const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Turn by no more than maxStep, the short way round
export function turnToward(facing, want, maxStep) {
  const turn = wrap(want - facing);
  return facing + Math.sign(turn) * Math.min(Math.abs(turn), maxStep);
}

// Whether `yaw` is within `halfAngle` of where something is facing
export const isFacing = (facing, yaw, halfAngle) => Math.abs(wrap(yaw - facing)) <= halfAngle;

// 1 to close in, -1 to back away, 0 when the distance suits
export function rangeStep(distance, near, far) {
  if (distance > far) return 1;
  return distance < near ? -1 : 0;
}

// The spot that keeps `cover` between someone and what threatens them
export function behind(cover, threat, gap) {
  const away = flatDistance(cover, threat) || 1;
  return {
    x: cover.x + ((cover.x - threat.x) / away) * gap,
    z: cover.z + ((cover.z - threat.z) / away) * gap,
  };
}

// One place in a ring around someone. A pack that shares a ring out between
// them ends up on every side at once.
export function ringSpot(centre, radius, index, count, turn = 0) {
  const angle = turn + (index / Math.max(count, 1)) * Math.PI * 2;
  return { x: centre.x + Math.cos(angle) * radius, z: centre.z + Math.sin(angle) * radius };
}

// Whoever is worst off among a mender's friends. The Warden is past helping, and
// menders do not mend each other or a fight would never end.
export function pickPatient(mender, enemies, reach) {
  let patient = null;
  let worst = 0.96; // a scratch is not worth getting up for
  for (const e of enemies) {
    if (e.dead || e.isBoss || e.kind === mender.kind) continue;
    if (flatDistance(e.position, mender.position) > reach) continue;
    // Stay with whoever is being mended unless someone else is clearly worse
    const health = e.hp / e.maxHp - (e === mender.patient ? 0.15 : 0);
    if (health < worst) {
      worst = health;
      patient = e;
    }
  }
  return patient && patient.hp < patient.maxHp ? patient : null;
}

// Where to aim so that a shot meets a moving target. Leading by all of it would
// be unfair, so `skill` says how much of the way there the archer gets.
export function leadTarget(from, target, velocity, speed, skill = 1) {
  const away = Math.hypot(target.x - from.x, target.y - from.y, target.z - from.z);
  const seconds = (away / speed) * skill;
  return {
    x: target.x + velocity.x * seconds,
    y: target.y,
    z: target.z + velocity.z * seconds,
  };
}

// How long a charge lasts: far enough to run past whoever it was aimed at, but
// not across the whole mountain
export const chargeSeconds = (distance, speed, past = 6) => (
  Math.min((distance + past) / speed, 1.4));

// The point on the way from a to b that passes closest to p (x, y and z). A
// fast arrow can be on one side of someone in one frame and past them the next.
export function closestOnPath(a, b, p) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const length2 = dx * dx + dy * dy + dz * dz;
  const along = length2 === 0 ? 0
    : ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / length2;
  const t = Math.max(0, Math.min(1, along));
  return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t };
}
