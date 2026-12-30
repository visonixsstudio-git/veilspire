import * as THREE from 'three';

// Prints left in snow. A fixed number of them is used over and over, the oldest
// first, and each fills in again over a minute or so, or sooner in a squall.

const PRINTS = 160;
const LASTS = 70;
const APART = 0.15; // from the middle of the body to each foot

const UP = new THREE.Vector3(0, 1, 0);

export class Footprints {
  // `heightAt` must be the ground as it is drawn, or prints would float
  constructor(scene, heightAt) {
    this.heightAt = heightAt;
    this.prints = [];
    this.next = 0;
    this.left = false;
    const sole = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(0.11, 1, 0.2);
    this.mesh = new THREE.InstancedMesh(sole, new THREE.MeshBasicMaterial({
      color: 0x51658c, transparent: true, opacity: 0.42, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }), PRINTS);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false; // they are always around the player
    this._normal = new THREE.Vector3();
    this._pose = new THREE.Object3D();
    this._turn = new THREE.Quaternion();
    scene.add(this.mesh);
  }

  add({ x, z }, facing) {
    this.left = !this.left;
    const side = this.left ? APART : -APART;
    const px = x + Math.cos(facing) * side, pz = z - Math.sin(facing) * side;
    this.prints[this.next] = { x: px, z: pz, facing, age: 0 };
    this.next = (this.next + 1) % PRINTS;
  }

  update(dt, squall = 0) {
    if (!this.prints.length) return;
    let lying = 0;
    this.prints.forEach((print, i) => {
      print.age += dt * (1 + squall * 4);
      const full = Math.max(0, 1 - print.age / LASTS);
      if (full > 0) lying++;
      this._place(i, print, Math.sqrt(full));
    });
    this.mesh.count = this.prints.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (lying) return;
    this.prints = [];
    this.next = this.mesh.count = 0;
  }

  // Lying along the slope. Worked out once, since the ground does not move.
  _place(i, print, size) {
    const { x, z, facing } = print;
    if (!print.lie) {
      const y = this.heightAt(x, z);
      this._normal.set(y - this.heightAt(x + 0.4, z), 0.4, y - this.heightAt(x, z + 0.4)).normalize();
      print.y = y + 0.025;
      print.lie = new THREE.Quaternion().setFromUnitVectors(UP, this._normal)
        .multiply(this._turn.setFromAxisAngle(UP, facing));
    }
    this._pose.position.set(x, print.y, z);
    this._pose.quaternion.copy(print.lie);
    this._pose.scale.setScalar(Math.max(size, 0.001));
    this._pose.updateMatrix();
    this.mesh.setMatrixAt(i, this._pose.matrix);
  }
}
