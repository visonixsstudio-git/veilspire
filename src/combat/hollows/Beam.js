import * as THREE from 'three';

// A straight line of light between two points: where an arrow is going to go,
// or what a mender is pouring into a friend.

const LINE = new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true)
  .translate(0, 0.5, 0).rotateX(Math.PI / 2);

export class Beam {
  constructor(scene, color) {
    this.scene = scene;
    this.mesh = new THREE.Mesh(LINE, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  show(from, to, opacity, width = 1) {
    const { mesh } = this;
    mesh.visible = true;
    mesh.position.copy(from);
    mesh.lookAt(to);
    mesh.scale.set(width, width, from.distanceTo(to));
    mesh.material.opacity = opacity;
  }

  hide() { this.mesh.visible = false; }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.material.dispose();
  }
}
