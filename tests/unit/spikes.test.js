import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CYCLE, Spikes, spikesAt } from '../../src/world/catacombs/Spikes.js';
import { FLOOR, roomAt } from '../../src/world/catacombs/plan.js';

const STEP = 1 / 60;
const spikes = new Spikes(new THREE.Group());

// Walk the length of the gallery, stopping before a bed until it has just gone down
function walk({ careful, speed = 4 }) {
  let bites = 0;
  spikes.onBite = () => bites++;
  const pos = new THREE.Vector3(900, FLOOR, -5);
  for (let t = 0; pos.z > -33 && t < 60; t += STEP) {
    const next = spikes.beds.find((b) => pos.z > b.position.z + 1.3 && pos.z - b.position.z < 1.6);
    const safe = !next || (spikesAt(t + next.late).out === 0 && spikesAt(t + next.late + 0.9).out === 0);
    if (!careful || safe) pos.z -= speed * STEP;
    spikes.update(t, pos);
  }
  assert.ok(pos.z <= -33, 'got to the far end');
  return bites;
}

describe('Spikes in the Long Gallery', () => {
  it('show their points before they hurt', () => {
    let warned = 0;
    for (let t = 0; t < CYCLE; t += STEP) {
      const { out, biting } = spikesAt(t);
      if (biting) assert.ok(warned > 0.6);
      else if (out > 0 && t > 1) warned += STEP;
    }
  });

  it('lie in the gallery, with floor to stand on in between', () => {
    for (const { position } of spikes.beds) assert.equal(roomAt(position.x, position.z).id, 'gallery');
    const [a, b] = spikes.beds;
    assert.ok(Math.abs(a.position.z - b.position.z) > 5);
  });

  it('let anyone past who waits for them', () => {
    assert.equal(walk({ careful: true }), 0);
  });

  it('bite once a round, and only somebody on the floor', () => {
    let bites = 0;
    spikes.onBite = () => bites++;
    const pos = spikes.beds[0].position.clone();
    for (let t = 0; t < CYCLE * 3; t += STEP) spikes.update(t, pos);
    assert.equal(bites, 3);
    pos.y += 1.5;
    for (let t = 0; t < CYCLE * 3; t += STEP) spikes.update(t, pos);
    assert.equal(bites, 3);
  });
});
