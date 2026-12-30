import * as THREE from 'three';

// A fire in a basket or a bowl: two flames, one inside the other, and the light
// they give. `heat` runs from 0, stone cold, to 1.

export class OpenFire {
  constructor(parent, { y, bright, reach, phase = 0 }) {
    this.bright = bright;
    this.phase = phase;
    this.group = new THREE.Group();
    this.group.position.y = y;
    parent.add(this.group);
    this.flames = [[0.27, 0.95, 0xffb24a], [0.17, 0.62, 0xfff0b8]].map(([r, tall, color]) => {
      const material = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false,
      });
      material.color.multiplyScalar(1.5);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(r, tall, 7).translate(0, tall / 2, 0), material);
      this.group.add(flame);
      return flame;
    });
    this.light = new THREE.PointLight(0xff9a48, 0, reach, 2);
    this.light.position.y = y + 0.8;
    parent.add(this.light);
  }

  update(heat, elapsed, lean = 0) {
    const { phase } = this;
    this.group.visible = heat > 0.02;
    this.light.intensity = this.group.visible
      ? heat * this.bright * (0.9 + Math.sin(elapsed * 11 + phase) * 0.1) : 0;
    if (!this.group.visible) return;
    this.flames.forEach((flame, i) => {
      const lick = Math.sin(elapsed * (9 + i * 4) + phase) * 0.12 + Math.sin(elapsed * 23) * 0.05;
      flame.scale.set(heat, heat * (1 + lick), heat);
      flame.rotation.set(0, elapsed * (i ? -2 : 1.4), -lean);
    });
  }
}
