import * as THREE from 'three';

// Somewhere to put stones: adds shapes to a group, and remembers which of them
// nobody can walk through.

export class Mason {
  constructor(group) {
    this.group = group;
    this.colliders = [];
  }

  add(geometry, material, x, y, z, turn = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  box(material, x, y, z, w, h, d, turn) {
    return this.add(new THREE.BoxGeometry(w, h, d), material, x, y, z, turn);
  }

  // Many copies of one shape, each { at, turn, size, shade }. Turn is around the
  // upright axis, or all three when it is a list.
  stamp(geometry, material, pieces) {
    const mesh = new THREE.InstancedMesh(geometry, material, pieces.length);
    const pose = new THREE.Object3D();
    const colour = new THREE.Color();
    pieces.forEach(({ at, turn = 0, size = [1, 1, 1], shade }, i) => {
      pose.position.set(...at);
      pose.rotation.set(...(Array.isArray(turn) ? turn : [0, turn, 0]));
      pose.scale.set(...size);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      if (shade) mesh.setColorAt(i, colour.setRGB(...shade));
    });
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  // Solid from `y` up, whatever it looks like
  block(x, y, z, w, h, d, camBlock = true) {
    const collider = {
      type: 'box',
      camBlock,
      box: new THREE.Box3(
        new THREE.Vector3(x - w / 2, y, z - d / 2), new THREE.Vector3(x + w / 2, y + h, z + d / 2)),
    };
    this.colliders.push(collider);
    return collider;
  }

  post(x, y, z, r, tall) {
    this.colliders.push({ type: 'cylinder', x, z, r, topY: y + tall, camBlock: false });
  }
}
