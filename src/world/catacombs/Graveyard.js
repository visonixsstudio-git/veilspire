import * as THREE from 'three';
import { terrainHeight } from '../Terrain.js';
import { makeRng } from '../../util/noise.js';
import { mergeStatics } from '../../util/mergeStatics.js';
import { Mason } from './Mason.js';

// The old graveyard, a little west of the road to the academy. The railings
// have mostly given up, the stones lean, and at the back is the mausoleum of the
// people who founded the place.

export const GRAVEYARD = { x: -44, z: 0, r: 21 };
const HALF_X = 15, HALF_Z = 12;

// Its door looks east, down the path between the graves
export const MAUSOLEUM = { x: GRAVEYARD.x - 10, z: GRAVEYARD.z, halfX: 3.4, halfZ: 2.9 };
export const DOORSTEP = { x: MAUSOLEUM.x + MAUSOLEUM.halfX + 1.5, z: MAUSOLEUM.z };

const STONE = new THREE.MeshStandardMaterial({ color: 0x7b7a74, roughness: 0.95, flatShading: true });
const WORN = new THREE.MeshStandardMaterial({ color: 0x5f625c, roughness: 0.95, flatShading: true });
const MOSS = new THREE.MeshStandardMaterial({ color: 0x4b5c37, roughness: 1, flatShading: true });
const EARTH = new THREE.MeshStandardMaterial({ color: 0x54442f, roughness: 1, flatShading: true });
const IRON = new THREE.MeshStandardMaterial({ color: 0x26272b, roughness: 0.6, metalness: 0.5 });
const OAK = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.9 });
const DEAD = new THREE.MeshStandardMaterial({ color: 0x4b4038, roughness: 1, flatShading: true });
const LANTERN = new THREE.MeshStandardMaterial({
  color: 0x3a2c18, roughness: 0.4, emissive: 0xffb04a, emissiveIntensity: 1.8,
});

export class Graveyard {
  constructor(scene) {
    this.group = new THREE.Group();
    this.mason = new Mason(this.group);
    this.colliders = this.mason.colliders;
    this._rng = makeRng(90210);

    this._buildRailings();
    this._digGraves();
    this._plantTree(GRAVEYARD.x + 9, GRAVEYARD.z - 8);
    this._buildMausoleum();
    mergeStatics(this.group, { cellSize: 60 });
    scene.add(this.group);
  }

  // Iron spikes around the edge, with the gate standing open in the east and
  // gaps where somebody needed iron more than the dead did
  _buildRailings() {
    const { mason, _rng: rng } = this;
    const spike = new THREE.CylinderGeometry(0.03, 0.03, 1.3, 5);
    const tip = new THREE.ConeGeometry(0.07, 0.2, 4);
    const side = (length, at) => {
      for (let d = -length; d < length - 0.1; d += 3) {
        const [x, z, alongX] = at(d + 1.5);
        if (rng() < 0.16) continue;
        const lean = (rng() - 0.5) * 0.14;
        for (let i = 0; i < 5; i++) {
          const off = -1.2 + i * 0.6;
          const px = x + (alongX ? off : 0), pz = z + (alongX ? 0 : off);
          const y = terrainHeight(px, pz);
          mason.add(spike, IRON, px, y + 0.6, pz, [lean, 0, 0]);
          mason.add(tip, IRON, px, y + 1.33, pz, [lean, 0, 0]);
        }
        const y = terrainHeight(x, z);
        for (const up of [0.35, 1.05]) {
          mason.box(IRON, x, y + up, z, alongX ? 3 : 0.05, 0.05, alongX ? 0.05 : 3);
        }
        mason.block(x, y - 0.5, z, alongX ? 3 : 0.2, 1.9, alongX ? 0.2 : 3, false);
      }
    };
    const { x, z } = GRAVEYARD;
    side(HALF_X, (d) => [x + d, z - HALF_Z, true]);
    side(HALF_X, (d) => [x + d, z + HALF_Z, true]);
    side(HALF_Z, (d) => [x - HALF_X, z + d, false]);
    for (const s of [-1, 1]) {
      side(4.5, (d) => [x + HALF_X, z + s * (HALF_Z - 4.5) + d, false]);
      const px = x + HALF_X, pz = z + s * 2.4, y = terrainHeight(px, pz);
      mason.box(STONE, px, y + 1, pz, 0.8, 2.3, 0.8);
      mason.box(WORN, px, y + 2.25, pz, 1.05, 0.25, 1.05);
      mason.add(new THREE.OctahedronGeometry(0.32, 0), STONE, px, y + 2.7, pz);
      mason.block(px, y, pz, 0.8, 2.3, 0.8, false);
    }
  }

  _digGraves() {
    const { mason, _rng: rng } = this;
    const slab = new THREE.BoxGeometry(0.85, 1.15, 0.2);
    const round = new THREE.CylinderGeometry(0.42, 0.42, 0.2, 10).rotateX(Math.PI / 2);
    const mound = new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 7; i++) {
        // Room is kept for the path up the middle, and nobody lies too straight
        const x = GRAVEYARD.x - 3.5 + row * 4.3 + (rng() - 0.5) * 0.7;
        const z = GRAVEYARD.z - 9 + i * 3 + (rng() - 0.5) * 0.6;
        if (Math.abs(z - GRAVEYARD.z) < 2 || rng() < 0.14) continue;
        if (Math.hypot(x - GRAVEYARD.x - 9, z - GRAVEYARD.z + 8) < 2.4) continue;
        const y = terrainHeight(x, z);
        const lean = [(rng() - 0.5) * 0.24, Math.PI / 2 + (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3];
        const material = rng() < 0.4 ? WORN : STONE;
        const kind = rng();
        if (kind < 0.25) {
          mason.box(material, x, y + 0.75, z, 0.18, 1.7, 0.24, [lean[0], 0, lean[2]]);
          mason.box(material, x, y + 1.05, z, 0.18, 0.22, 0.95, [lean[0], 0, lean[2]]);
        } else {
          mason.add(slab, material, x, y + 0.45, z, lean);
          if (kind < 0.75) mason.add(round, material, x, y + 1.02, z, lean);
        }
        if (rng() < 0.5) mason.add(new THREE.DodecahedronGeometry(0.24, 0), MOSS, x + 0.1, y + 0.1, z + 0.3);
        const heap = mason.add(mound, EARTH, x + 1.35, y - 0.08, z);
        heap.scale.set(1.15, 0.24, 0.55);
        mason.post(x, y, z, 0.4, 1.3);
      }
    }
  }

  _plantTree(x, z) {
    const { mason, _rng: rng } = this;
    const y = terrainHeight(x, z);
    mason.add(new THREE.CylinderGeometry(0.22, 0.5, 4.6, 7), DEAD, x, y + 2.1, z, [0.06, 0, -0.08]);
    const branch = (px, py, pz, length, thick, yaw, pitch, left) => {
      const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = Math.cos(yaw) * Math.cos(pitch);
      const limb = new THREE.CylinderGeometry(thick * 0.5, thick, length, 5);
      const mesh = mason.add(limb, DEAD, px + dx * length / 2, py + dy * length / 2, pz + dz * length / 2);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz));
      if (!left) return;
      for (const turn of [-0.7, 0.6]) {
        branch(px + dx * length, py + dy * length, pz + dz * length, length * 0.66, thick * 0.55,
          yaw + turn + (rng() - 0.5) * 0.4, pitch + (rng() - 0.4) * 0.5, left - 1);
      }
    };
    for (let i = 0; i < 5; i++) {
      branch(x + 0.2, y + 3 + i * 0.3, z, 1.9, 0.15, i * 1.3, 0.5 + rng() * 0.4, 2);
    }
    mason.post(x, y, z, 0.55, 4.5);
  }

  _buildMausoleum() {
    const { mason } = this;
    const { x, z, halfX, halfZ } = MAUSOLEUM;
    const y = this.y = terrainHeight(x, z);
    const front = x + halfX;
    // Two steps up, a room of stone, and a roof with its gable over the door
    mason.box(WORN, x + 0.4, y - 0.1, z, halfX * 2 + 2.2, 0.6, halfZ * 2 + 1);
    mason.box(STONE, x, y + 1.85, z, halfX * 2, 3.5, halfZ * 2);
    mason.box(WORN, x, y + 3.7, z, halfX * 2 + 0.7, 0.35, halfZ * 2 + 0.7);
    const gable = new THREE.Shape([
      new THREE.Vector2(-halfZ - 0.3, 0), new THREE.Vector2(halfZ + 0.3, 0), new THREE.Vector2(0, 1.6),
    ]);
    mason.add(new THREE.ExtrudeGeometry(gable, { depth: halfX * 2 + 0.6, bevelEnabled: false }), STONE,
      x - halfX - 0.3, y + 3.87, z, [0, Math.PI / 2, 0]);
    mason.block(x, y - 1, z, halfX * 2, 6.2, halfZ * 2);
    for (const s of [-1, 1]) {
      mason.add(new THREE.CylinderGeometry(0.24, 0.28, 3.1, 9), STONE, front + 0.75, y + 1.75, z + s * 2.2);
      mason.box(WORN, front + 0.75, y + 3.4, z + s * 2.2, 0.75, 0.3, 0.75);
      mason.box(WORN, front + 0.75, y + 0.25, z + s * 2.2, 0.75, 0.3, 0.75);
      mason.post(front + 0.75, y, z + s * 2.2, 0.36, 3.4);
      mason.box(MOSS, x + s * 1.2, y + 4.7, z + s * 1.5, 1.6, 0.12, 0.9, [s * 0.54, 0, 0]);
    }
    mason.box(STONE, front + 0.6, y + 3.7, z, 1.2, 0.35, halfZ * 2 + 0.7);
    // The door stands open on the dark
    const dark = new THREE.MeshBasicMaterial({ color: 0x040406 });
    mason.box(dark, front + 0.01, y + 1.45, z, 0.06, 2.5, 1.7);
    for (const s of [-1, 1]) {
      mason.box(WORN, front + 0.06, y + 1.5, z + s * 1, 0.24, 2.8, 0.3);
      const leaf = mason.box(OAK, front + 0.5, y + 1.4, z + s * 1.12, 0.95, 2.35, 0.12, [0, s * 0.5, 0]);
      leaf.position.z += s * 0.18;
    }
    mason.box(WORN, front + 0.06, y + 2.95, z, 0.28, 0.35, 2.4);
    // Somebody still sees to the lantern
    mason.box(IRON, front + 0.55, y + 3.2, z, 0.05, 0.55, 0.05);
    mason.box(LANTERN, front + 0.55, y + 2.85, z, 0.24, 0.34, 0.24);
    this.light = new THREE.PointLight(0xffa850, 9, 13, 2);
    this.light.position.set(front + 1, y + 2.7, z);
    this.group.add(this.light);
  }

  update(elapsed) {
    this.light.intensity = 9 + Math.sin(elapsed * 7.3) * 0.9 + Math.sin(elapsed * 17) * 0.5;
  }
}
