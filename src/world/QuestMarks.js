import * as THREE from 'three';

// The sign over someone's head: gold when they have work to offer, blue when
// they are waiting to hear that it is done.

const CHECK_EVERY = 0.3;

function signTexture(symbol, color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(10, 14, 26, 0.9)';
  ctx.strokeText(symbol, 32, 34);
  ctx.fillStyle = color;
  ctx.fillText(symbol, 32, 34);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function signFor(giver, quests) {
  const statuses = quests.quests
    .filter((q) => q.giver === giver)
    .map((q) => quests.status(q.id));
  if (statuses.includes('ready')) return 'report';
  return statuses.includes('available') ? 'offer' : null;
}

export class QuestMarks {
  constructor(scene, npcs, quests) {
    this.quests = quests;
    this._timer = 0;
    const material = (symbol, color) => new THREE.SpriteMaterial({
      map: signTexture(symbol, color), transparent: true, depthWrite: false, toneMapped: false,
    });
    this.materials = { offer: material('!', '#ffd27a'), report: material('?', '#8fd0ff') };

    const givers = new Set(quests.quests.map((q) => q.giver));
    this.signs = npcs.npcs.filter((n) => givers.has(n.id)).map((npc) => {
      const sprite = new THREE.Sprite(this.materials.offer);
      sprite.scale.setScalar(0.85);
      sprite.visible = false;
      scene.add(sprite);
      return { npc, sprite, kind: null };
    });
  }

  update(dt, elapsed) {
    this._timer -= dt;
    const check = this._timer <= 0;
    if (check) this._timer = CHECK_EVERY;
    for (const sign of this.signs) {
      const { npc, sprite } = sign;
      if (check) {
        sign.kind = npc.dead || npc.mood !== 'calm' ? null : signFor(npc.id, this.quests);
        sprite.visible = !!sign.kind;
        if (sign.kind) sprite.material = this.materials[sign.kind];
      }
      if (!sprite.visible) continue;
      sprite.position.copy(npc.position);
      sprite.position.y += 2.75 + Math.sin(elapsed * 2.4) * 0.08;
    }
  }
}
