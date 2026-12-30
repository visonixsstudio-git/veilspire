import * as THREE from 'three';
import { makeRng } from '../../util/noise.js';
import { readSection, writeSection } from '../../systems/SaveStore.js';
import { FLOOR, inRoom } from './plan.js';

// Things cut into the walls by people who expected to be read. Which ones have
// been is remembered.

const SLATE = new THREE.MeshStandardMaterial({ color: 0x8d8a83, roughness: 0.8, flatShading: true });
const CUT = new THREE.MeshStandardMaterial({ color: 0x24211f, roughness: 1 });
const FRESH = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.9, toneMapped: false });

const UP = 1.65;    // the middle of a slab, about eye height
const PROUD = 0.28; // far enough out to clear the roughest stone
const REACH = 2.6;

// `off` is measured from the middle of the room to the face of the wall, and
// `out` points back into the room
export const CARVINGS = [
  {
    id: 'landing', room: 'landing', off: [4, -6], out: [0, 1],
    title: 'BESIDE THE WAY IN',
    text: 'The door is not locked. It was never locked. If you have come to take, take what ' +
      'you can carry past us. If you have come to visit, we had given up on you, and are very glad.',
  },
  {
    id: 'order', room: 'hall', off: [4, -14], out: [0, 1],
    title: 'FOR WHOEVER KEEPS THE FOUNDERS',
    text: 'Four fires in the chapel, in the order they were needed. First the spade, for there ' +
      'was only a hill. Then the bell, to say that we were here. Then the book, once there was ' +
      'somebody to read it. The key came last. Nobody had thought we would need one.',
  },
  {
    id: 'names', room: 'hall', off: [4, 14], out: [0, -1],
    title: 'THE HALL OF NAMES',
    text: 'Edda, who dug the well. Corwin, who fell in it. Edda, who went in after him. Tam, ' +
      'who carved these. If your name is not here, there is room, and I am not in any hurry.',
  },
  {
    id: 'bones', room: 'ossuary', off: [-14, 0], out: [1, 0],
    title: 'A NOTE ON THE SHELVES',
    text: 'Sorted by size, then by temper. Do not move them, they know their places. The chain ' +
      'on the far wall lifts the founders’ gate, but only while four fires burn. Pull all you ' +
      'like without them. I have.',
  },
  {
    id: 'merchant', room: 'vault', off: [4, -8], out: [0, 1],
    title: 'HERE LIES OSWIN PELL, MERCHANT',
    text: 'He came into this world with nothing, and sold it at a small profit. His partners ' +
      'raised this stone, and have divided the cost of it fairly between his children.',
  },
  {
    id: 'scholars', room: 'cells', off: [0, -8], out: [0, 1],
    title: 'THE SCHOLARS’ REST',
    text: 'Quiet, please. We are not asleep. We are only thinking about something, and it is ' +
      'taking longer than we had hoped.',
  },
  {
    id: 'chapel', room: 'chapel', off: [14, 0], out: [-1, 0],
    title: 'BY THE LAST PEW',
    text: 'They come out of the walls when the singing stops. They are not angry, only cold, ' +
      'and you are warm. Stand your ground until they reach for you, and be somewhere else ' +
      'when they do.',
  },
  {
    id: 'gallery', room: 'gallery', off: [2, 10], out: [-1, 0],
    title: 'SCRATCHED WITH A NAIL',
    text: 'The floor bites. Watch for the points to show, count two, and let it finish. Then ' +
      'walk. Do not run. I ran.',
  },
  {
    id: 'founders', room: 'tomb', off: [0, -10], out: [0, 1],
    title: 'THE FOUNDERS',
    text: 'We put a thing to sleep under a ring of stones, and built a school on the hill to ' +
      'keep watch over it. We told the first students. They told the second. If nobody told ' +
      'you, then it has been too long. Go and see that it is still asleep.',
  },
];

export class Carvings {
  constructor(mason) {
    const saved = readSection('carvings');
    this._read = new Set(Array.isArray(saved) ? saved : []);
    this.onRead = null; // (carving), the first time only
    const rng = makeRng(909);
    const marks = [];
    this.all = CARVINGS.map((data) => this._cut(mason, data, marks, rng));
    mason.stamp(new THREE.BoxGeometry(1, 1, 1), CUT, marks);
  }

  _cut(mason, data, marks, rng) {
    const { x, z } = inRoom(data.room, ...data.off);
    const [nx, nz] = data.out;
    const turn = Math.atan2(nx, nz);
    const at = (side, up, out) => [
      x + nx * out + Math.cos(turn) * side, FLOOR + UP + up, z + nz * out - Math.sin(turn) * side];
    mason.box(SLATE, ...at(0, 0, PROUD - 0.06), 1.9, 1.3, 0.12, [0, turn, 0]);
    mason.box(SLATE, ...at(0, 0.7, PROUD - 0.02), 2.05, 0.12, 0.2, [0, turn, 0]);
    mason.box(SLATE, ...at(0, -0.7, PROUD - 0.02), 2.05, 0.12, 0.2, [0, turn, 0]);
    // Words, from too far off to read
    for (let line = 0; line < 6; line++) {
      const heading = line === 0;
      const end = heading ? 0.5 : line === 5 ? 0.1 : 0.78;
      for (let side = heading ? -0.5 : -0.78; side < end;) {
        const wide = Math.min(0.07 + rng() * 0.17, end - side + 0.04);
        marks.push({
          at: at(side + wide / 2, 0.46 - line * 0.18, PROUD + 0.002), turn,
          size: [wide, heading ? 0.09 : 0.05, 0.012],
        });
        side += wide + 0.05;
      }
    }
    // A glint on the ones that nobody has read yet
    const glint = mason.add(new THREE.OctahedronGeometry(0.06, 0), FRESH, ...at(0, 0.92, PROUD + 0.05));
    glint.castShadow = false;
    glint.visible = !this._read.has(data.id);
    return { ...data, position: new THREE.Vector3(x + nx, FLOOR, z + nz), glint };
  }

  get found() { return this._read.size; }

  get unread() { return this.all.filter((c) => !this._read.has(c.id)); }

  nearest(point) {
    return this.all.find((c) => c.position.distanceTo(point) < REACH) ?? null;
  }

  // Returns the words, as a conversation with only one side to it
  read(carving) {
    if (!this._read.has(carving.id)) {
      this._read.add(carving.id);
      writeSection('carvings', [...this._read]);
      carving.glint.visible = false;
      this.onRead?.(carving);
    }
    return {
      start: {
        speaker: carving.title, text: carving.text, choices: [{ label: 'Step back.', next: null }],
      },
    };
  }

  update(elapsed) {
    FRESH.opacity = 0.55 + Math.sin(elapsed * 2.2) * 0.35;
  }
}
