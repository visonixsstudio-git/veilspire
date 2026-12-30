import * as THREE from 'three';
import { terrainHeight } from '../Terrain.js';
import { makeRng } from '../../util/noise.js';
import { CAMPS } from '../../combat/camps.js';
import { CAIRNS } from './Cairns.js';
import { PEAK, SHELVES, TRAIL, distanceToTrail, frostAt } from './mountain.js';

// What grows and stands on Frostpeak: pines bowed under snow, boulders with
// white caps, blades of ice where the rock is steep, and the poles that mark
// the trail when nothing else can be seen.

const NEEDLES = new THREE.MeshStandardMaterial({ color: 0x25423a, roughness: 0.95, flatShading: true });
const SNOW = new THREE.MeshStandardMaterial({ color: 0xd3dce8, roughness: 0.9, flatShading: true });
const TRUNK = new THREE.MeshStandardMaterial({ color: 0x3d2f25, roughness: 0.95 });
const STONE = new THREE.MeshStandardMaterial({ color: 0x646a75, roughness: 0.95, flatShading: true });
const ICE = new THREE.MeshStandardMaterial({
  color: 0x9fd0ea, roughness: 0.12, metalness: 0.15, flatShading: true,
  emissive: 0x2a6f9a, emissiveIntensity: 0.35,
});
const POLE = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 });
const FLAG = new THREE.MeshStandardMaterial({
  color: 0xc0392f, roughness: 0.85, side: THREE.DoubleSide,
});

const TREES = 240, ROCKS = 130, BLADES = 90;
const POLE_EVERY = 16; // metres of trail

const cone = (radius, tall, y) => new THREE.ConeGeometry(radius, tall, 7).translate(0, y, 0);

const steepness = (x, z, h) => (
  Math.abs(terrainHeight(x + 2, z) - h) + Math.abs(terrainHeight(x, z + 2) - h));

// Room is left around everything people need to walk on
function isOpen(x, z) {
  if (distanceToTrail(x, z) < 6) return false;
  if (CAIRNS.some((c) => Math.hypot(x - c.x, z - c.z) < 7)) return false;
  if (CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 13)) return false;
  return Object.values(SHELVES).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + 3);
}

// Every so many metres along the trail, on alternating sides of it
export function poleSpots(every = POLE_EVERY) {
  const spots = [];
  let left = every;
  for (let i = 0; i < TRAIL.length - 1; i++) {
    const [ax, az] = TRAIL[i], [bx, bz] = TRAIL[i + 1];
    const metres = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / metres, dz = (bz - az) / metres;
    for (; left < metres; left += every) {
      const side = spots.length % 2 ? 3.2 : -3.2;
      spots.push({
        x: ax + dx * left - dz * side, z: az + dz * left + dx * side, yaw: Math.atan2(dx, dz),
      });
    }
    left -= metres;
  }
  return spots;
}

export class Slopes {
  constructor(group) {
    this.group = group;
    this.colliders = [];
    this._rng = makeRng(51515);
    this._plantTrees();
    this._scatterRocks();
    this._raiseIce();
    this._markTrail();
  }

  // Tries places at random until enough of them suit
  _scatter(count, suits) {
    const rng = this._rng;
    const spots = [];
    for (let tries = 0; spots.length < count && tries < count * 30; tries++) {
      const angle = rng() * Math.PI * 2;
      const away = Math.sqrt(rng()) * 165;
      const x = PEAK.x + Math.cos(angle) * away, z = PEAK.z + Math.sin(angle) * away;
      const y = terrainHeight(x, z);
      if (!isOpen(x, z) || !suits(x, z, y, steepness(x, z, y))) continue;
      spots.push({ x, y, z, turn: rng() * Math.PI * 2, size: rng(), lean: (rng() - 0.5) * 0.16 });
    }
    return spots;
  }

  _stamp(geometry, material, spots, scaleOf, sink = 0, castShadow = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    const pose = new THREE.Object3D();
    spots.forEach((s, i) => {
      pose.position.set(s.x, s.y - sink, s.z);
      pose.rotation.set(s.lean, s.turn, s.lean);
      pose.scale.setScalar(scaleOf(s));
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    this.group.add(mesh);
    return mesh;
  }

  _plantTrees() {
    // The tree line: none above a hundred metres or so, and none on bare rock
    const spots = this._scatter(TREES, (x, z, y, steep) => (
      frostAt(x, z, y) > 0.25 && y < 108 - 14 * Math.sin(x * 0.05) && steep < 2.6));
    const size = (s) => 0.75 + s.size * 0.85;
    const trunk = new THREE.CylinderGeometry(0.16, 0.3, 2.4, 6).translate(0, 1.2, 0);
    this._stamp(trunk, TRUNK, spots, size, 0.2);
    // Three skirts of branches, each with the snow it is holding up
    for (const [radius, tall, y] of [[1.9, 3, 3], [1.45, 2.7, 4.7], [0.95, 2.3, 6.3]]) {
      this._stamp(cone(radius, tall, y), NEEDLES, spots, size, 0.2);
      this._stamp(cone(radius * 0.8, tall * 0.78, y + tall * 0.17), SNOW, spots, size, 0.2, false);
    }
    for (const s of spots) {
      this.colliders.push({
        type: 'cylinder', x: s.x, z: s.z, r: 0.42 * size(s), topY: s.y + 7 * size(s), camBlock: false,
      });
    }
    this.trees = spots;
  }

  _scatterRocks() {
    const spots = this._scatter(ROCKS, (x, z, y, steep) => frostAt(x, z, y) > 0.1 && steep > 0.8);
    const size = (s) => 0.5 + s.size * s.size * 2.4;
    const boulder = new THREE.DodecahedronGeometry(1, 0).scale(1.15, 0.8, 1);
    const cap = new THREE.DodecahedronGeometry(0.94, 0).scale(1.12, 0.5, 0.98).translate(0, 0.4, 0);
    this._stamp(boulder, STONE, spots, size, 0.1);
    this._stamp(cap, SNOW, spots, size, 0.1, false);
    for (const s of spots) {
      if (size(s) < 1) continue; // small enough to step over
      this.colliders.push({
        type: 'cylinder', x: s.x, z: s.z, r: size(s), topY: s.y + size(s) * 0.75, camBlock: false,
      });
    }
  }

  _raiseIce() {
    const spots = this._scatter(BLADES, (x, z, y, steep) => y > 72 && steep > 1.6 && steep < 5);
    for (const [x, z, y, tilt] of [[0, 0, 1.4, 0], [0.55, 0.2, 0.8, 0.35], [-0.5, 0.1, 0.9, -0.3]]) {
      const blade = new THREE.OctahedronGeometry(1, 0).scale(0.34, 1.9 * (y / 1.4), 0.3)
        .rotateZ(-tilt).translate(x, y, z);
      this._stamp(blade, ICE, spots, (s) => 0.6 + s.size * 1.5, 0.3);
    }
  }

  _markTrail() {
    const spots = poleSpots().map((s) => ({
      x: s.x, y: terrainHeight(s.x, s.z), z: s.z, turn: s.yaw, lean: 0.04, size: 0,
    }));
    const one = () => 1;
    this._stamp(new THREE.CylinderGeometry(0.05, 0.075, 2.9, 5).translate(0, 1.25, 0), POLE, spots, one);
    const flag = new THREE.PlaneGeometry(0.72, 0.3, 4, 1).translate(0.4, 2.45, 0);
    this.flags = this._stamp(flag, FLAG, spots, one, 0, false);
    this._flagRest = flag.attributes.position.array.slice();
  }

  // Rags on the poles hang still in calm air and snap about in a squall
  update(elapsed, wind) {
    const { position } = this.flags.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const out = this._flagRest[i * 3];
      const y = this._flagRest[i * 3 + 1];
      const wave = Math.sin(elapsed * (3 + wind * 9) - out * 6) * out;
      position.setY(i, y - out * (1 - wind) * 0.55);
      position.setZ(i, wave * (0.12 + wind * 0.22));
    }
    position.needsUpdate = true;
  }
}
