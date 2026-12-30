import * as THREE from 'three';
import { mergeStatics } from '../../util/mergeStatics.js';

// The Hollow: things of root and bark that grew up around whatever the Warden
// lost in the deep wood. One body is built for each kind, merged down to a mesh
// per limb, and every one that walks the valley is a copy sharing its shapes.

export const BARK = new THREE.MeshStandardMaterial({
  color: 0x55432f, roughness: 0.95, flatShading: true,
});
export const LEAF = new THREE.MeshStandardMaterial({
  color: 0x4c5a30, roughness: 0.9, flatShading: true,
});
export const PALE = new THREE.MeshStandardMaterial({
  color: 0x9a8a6a, roughness: 0.8, flatShading: true,
});
// Ice, on those that live where it never melts
export const RIME = new THREE.MeshStandardMaterial({
  color: 0x9cc6de, roughness: 0.2, metalness: 0.1, flatShading: true,
});
// Stands in for the light inside them; each copy gets a glow of its own
export const GLOW = new THREE.MeshStandardMaterial({
  color: 0x20160c, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 2,
});

const JOINTS = {
  legL: [-0.17, 0.92, 0], legR: [0.17, 0.92, 0],
  armL: [-0.36, 1.46, 0], armR: [0.36, 1.46, 0],
  head: [0, 1.62, 0.04],
};

export function part(parent, geometry, material, at, turn = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.scale.set(...scale);
  mesh.castShadow = material !== GLOW;
  parent.add(mesh);
  return mesh;
}

function limb(joint, length, thick) {
  part(joint, new THREE.CylinderGeometry(thick * 0.75, thick, length * 0.55, 6), BARK,
    [0, -length * 0.25, 0], [0.06, 0, 0.05]);
  part(joint, new THREE.CylinderGeometry(thick, thick * 0.6, length * 0.55, 6), BARK,
    [0, -length * 0.74, 0.02], [-0.08, 0, -0.04]);
}

// Named joints for limbs to hang from
export function addJoints(root, places) {
  const joints = {};
  for (const [name, at] of Object.entries(places)) {
    const joint = new THREE.Group();
    joint.name = name;
    joint.position.set(...at);
    root.add(joint);
    joints[name] = joint;
  }
  return joints;
}

// The upright kind. `dress` adds whatever sets one sort apart from another.
export const upright = (dress) => (root) => {
  const joints = addJoints(root, JOINTS);

  // Trunk: two knots of wood, split down the front with the light showing
  part(root, new THREE.CylinderGeometry(0.33, 0.2, 0.62, 7), BARK, [0, 1.24, 0]);
  part(root, new THREE.DodecahedronGeometry(0.24, 0), BARK, [0, 0.95, 0], [0, 0.4, 0], [1, 0.8, 0.85]);
  part(root, new THREE.OctahedronGeometry(0.1, 0), GLOW, [0.03, 1.27, 0.25], [0, 0, 0.2], [0.6, 1.9, 0.5]);
  part(root, new THREE.ConeGeometry(0.2, 0.3, 6), LEAF, [-0.27, 1.52, -0.02], [0, 0, 0.7]);
  part(root, new THREE.ConeGeometry(0.2, 0.3, 6), LEAF, [0.27, 1.52, -0.02], [0, 0, -0.7]);

  part(joints.head, new THREE.DodecahedronGeometry(0.2, 0), BARK, [0, 0.14, 0], [0, 0, 0], [0.85, 1.15, 0.9]);
  for (const side of [-1, 1]) {
    part(joints.head, new THREE.OctahedronGeometry(0.045, 0), GLOW, [side * 0.075, 0.17, 0.16]);
    limb(joints[side < 0 ? 'legL' : 'legR'], 0.94, 0.095);
    limb(joints[side < 0 ? 'armL' : 'armR'], 0.74, 0.07);
  }

  dress(root, joints);
};

const templates = new Map();

function template(kind, build) {
  if (!templates.has(kind)) {
    const root = new THREE.Group();
    build(root);
    // Limbs move against each other, so each keeps its own meshes
    for (const joint of root.children.filter((o) => o.name)) mergeStatics(joint, { descend: false });
    mergeStatics(root, { descend: false });
    templates.set(kind, root);
  }
  return templates.get(kind);
}

export class HollowBody {
  constructor(kind, glow, build, coat = BARK.color.getHex()) {
    this.root = template(kind, build).clone();
    this.glowColor = glow;
    this.coat = coat;
    this.bark = BARK.clone();
    this.bark.color.setHex(coat);
    this.glow = GLOW.clone();
    this.glow.emissive.setHex(glow);
    this.root.traverse((o) => {
      if (o.material === BARK) o.material = this.bark;
      else if (o.material === GLOW) o.material = this.glow;
    });
    // Each joint is known by its name: body.legL, body.head
    for (const joint of this.root.children) if (joint.name) this[joint.name] = joint;
    this.stride = 0;
  }

  // Legs follow the ground covered, so feet do not slide at any speed
  walk(metres, dt) {
    if (!this.legL) return; // not everything has any
    this.stride += metres * 2.6;
    const swing = metres > 0.0005 ? 0.55 : 0;
    this._swing = (this._swing ?? 0) + (swing - (this._swing ?? 0)) * (1 - Math.exp(-10 * dt));
    this.legL.rotation.x = Math.sin(this.stride) * this._swing;
    this.legR.rotation.x = -this.legL.rotation.x;
  }

  swingArms() {
    if (!this.armL || !this.legL) return;
    this.armL.rotation.set(-this.legL.rotation.x * 0.8, 0, -0.12);
    this.armR.rotation.set(-this.legR.rotation.x * 0.8, 0, 0.12);
  }

  tint({ flash = false, burning = false, frozen = false }) {
    this.bark.color.setHex(frozen ? 0x8fb6cc : flash ? 0xc8b090 : this.coat);
    this.glow.emissive.setHex(frozen ? 0x6ab8e8 : burning ? 0xff8a3c : this.glowColor);
    this.glow.emissiveIntensity = flash ? 5 : 2;
  }

  dispose() {
    this.bark.dispose();
    this.glow.dispose();
  }
}
