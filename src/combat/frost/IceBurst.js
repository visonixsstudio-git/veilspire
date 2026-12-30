import * as THREE from 'three';

// Ice coming up out of the ground: first a ring that fills in to show where and
// how soon, then the ice itself, which stands a moment and sinks again.

const STANDS = 1.1;
const SPIKES = 11;

const RING = new THREE.MeshBasicMaterial({
  color: 0x9fe2ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false,
  toneMapped: false,
});
const ICE = new THREE.MeshStandardMaterial({
  color: 0xa9d6ee, roughness: 0.12, metalness: 0.1, flatShading: true,
  emissive: 0x3a90c0, emissiveIntensity: 0.4,
});
const SPIKE = new THREE.ConeGeometry(0.24, 1.9, 5).translate(0, 0.95, 0);

export class IceBurst {
  constructor(scene, heightAt, radius) {
    this.heightAt = heightAt;
    this.radius = radius;
    this.centre = new THREE.Vector3();
    this.warning = 0; // seconds still to go, out of `notice`
    this.notice = 1;
    this.standing = 0;

    this.group = new THREE.Group();
    this.group.visible = false;
    // The rim, and a disc that grows to meet it. Both follow the ground.
    this.rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.12, radius, 36, 1), RING);
    this.fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 28), RING.clone());
    this.fill.material.opacity = 0.24;
    this.flat = [this.rim, this.fill].map((mesh) => ({
      mesh, shape: mesh.geometry.attributes.position.array.slice(),
    }));
    this.spikes = Array.from({ length: SPIKES }, (_, i) => {
      const spike = new THREE.Mesh(SPIKE, ICE);
      const out = i === 0 ? 0 : radius * (i % 2 ? 0.45 : 0.82);
      spike.userData.at = [Math.sin(i * 2.4) * out, Math.cos(i * 2.4) * out];
      spike.rotation.set(Math.cos(i * 2.4) * out * 0.13, i, -Math.sin(i * 2.4) * out * 0.13);
      spike.userData.tall = 1.25 - (out / radius) * 0.5;
      spike.castShadow = true;
      return spike;
    });
    this.group.add(this.rim, this.fill, ...this.spikes);
    scene.add(this.group);
  }

  mark(x, z, seconds) {
    this.centre.set(x, this.heightAt(x, z), z);
    this.group.position.copy(this.centre);
    this.warning = this.notice = seconds;
    this.standing = 0;
    for (const spike of this.spikes) {
      const [sx, sz] = spike.userData.at;
      spike.position.set(sx, this.heightAt(x + sx, z + sz) - this.centre.y - 0.1, sz);
      spike.visible = false;
    }
    this._lay(0.02);
    this.rim.visible = this.fill.visible = this.group.visible = true;
  }

  // Drape the rim, and the disc at `size` of its full width, over the slope
  _lay(size) {
    this.flat.forEach(({ mesh, shape }, which) => {
      const scale = which ? size : 1;
      const { position } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = shape[i * 3] * scale, z = shape[i * 3 + 1] * scale;
        const y = this.heightAt(this.centre.x + x, this.centre.z + z) - this.centre.y;
        position.setXYZ(i, x, y + 0.14, z);
      }
      position.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
    });
  }

  erupt() {
    this.warning = 0;
    this.standing = STANDS;
    this.rim.visible = this.fill.visible = false;
    for (const spike of this.spikes) spike.visible = true;
    this._raise();
  }

  cancel() {
    this.warning = 0;
    if (this.standing <= 0) this.group.visible = false;
  }

  _raise() {
    const age = STANDS - this.standing;
    const up = Math.min(1, age / 0.09) * Math.min(1, this.standing / 0.35);
    for (const spike of this.spikes) spike.scale.set(1, Math.max(up * spike.userData.tall, 0.01), 1);
  }

  update(dt) {
    if (this.warning > 0) {
      this.warning = Math.max(0, this.warning - dt);
      this._lay(Math.max(0.02, 1 - this.warning / this.notice));
    }
    if (this.standing <= 0) return;
    this.standing -= dt;
    this._raise();
    if (this.standing <= 0) this.group.visible = false;
  }

  dispose() {
    this.group.removeFromParent();
    this.fill.material.dispose();
    this.rim.geometry.dispose();
    this.fill.geometry.dispose();
  }
}
