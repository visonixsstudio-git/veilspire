import * as THREE from 'three';

// Point lights are expensive, and how expensive depends on how many are lit:
// three.js compiles the count into every material, so one light more or less
// rebuilds every shader in the game, which can freeze it for seconds. Exactly
// LIT of them are therefore on at any time. Lamps get them by distance, and
// magic borrows up to MAGIC of them from the lamps furthest away.

export const LIT = 6;
export const MAGIC = 3;
const RANK_EVERY = 0.25; // seconds between looking for the nearest lamps

// The glows most worth lighting: bright ones first, near ones over far ones
export function brightest(glows, eye, count) {
  const worth = (g) => g.intensity / (1 + g.position.distanceToSquared(eye) / 400);
  return [...glows].sort((a, b) => worth(b) - worth(a)).slice(0, count);
}

export class LightPool {
  constructor(scene) {
    this.scene = scene;
    this.lamps = [];
    scene.traverse((o) => { if (o.isPointLight) this.lamps.push({ light: o, d: 0 }); });
    // Dark spares, so that there are always LIT lights to choose from
    this.magic = Array.from({ length: LIT }, () => {
      const light = new THREE.PointLight(0xffffff, 0, 1, 2);
      light.visible = false;
      scene.add(light);
      return light;
    });
    this.glows = new Set();
    this.rankTimer = 0;
    this._eye = new THREE.Vector3();
    this._at = new THREE.Vector3();
  }

  // Light that travels with something until it is put out
  follow(object, color, intensity, distance) {
    const glow = {
      object, color, intensity, distance, position: object.position.clone(), life: Infinity,
    };
    this.glows.add(glow);
    return glow;
  }

  // Light that stays where it is and fades away
  flash(point, color, intensity, distance, seconds) {
    const glow = {
      color, distance, intensity, full: intensity, position: point.clone(), life: seconds, seconds,
    };
    this.glows.add(glow);
    return glow;
  }

  putOut(glow) {
    this.glows.delete(glow);
  }

  _rankLamps() {
    // A lamp that has left the world, like the light of a gathered shard,
    // would otherwise hold a place without lighting anything
    this.lamps = this.lamps.filter(({ light }) => {
      let top = light;
      while (top.parent) top = top.parent;
      return top === this.scene;
    });
    for (const lamp of this.lamps) {
      lamp.d = lamp.light.getWorldPosition(this._at).distanceToSquared(this._eye);
    }
    this.lamps.sort((a, b) => a.d - b.d);
  }

  update(dt, camera) {
    this._eye.copy(camera.position);
    for (const glow of this.glows) {
      if (glow.object) glow.position.copy(glow.object.position);
      if (glow.life === Infinity) continue;
      glow.life -= dt;
      glow.intensity = glow.full * Math.max(glow.life / glow.seconds, 0);
      if (glow.life <= 0) this.glows.delete(glow);
    }

    this.rankTimer -= dt;
    if (this.rankTimer <= 0) {
      this.rankTimer = RANK_EVERY;
      this._rankLamps();
    }

    const lit = brightest(this.glows, this._eye, MAGIC);
    const lampsLit = Math.min(LIT - lit.length, this.lamps.length);
    this.lamps.forEach(({ light }, i) => { light.visible = i < lampsLit; });
    this.magic.forEach((light, i) => {
      const glow = lit[i];
      light.visible = i < LIT - lampsLit;
      light.intensity = glow?.intensity ?? 0;
      if (!glow) return;
      light.color.setHex(glow.color);
      light.distance = glow.distance;
      light.position.copy(glow.position);
    });
  }
}
