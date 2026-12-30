import * as THREE from 'three';
import { resolveWispHit, burnDps } from './combatMath.js';

// Wisp-fiends: corrupted floating spirits that haunt the forest edge.
// AI states: patrol -> aggro (approach) -> attack (ranged shadow bolt),
// with stagger on hit and a shard-burst death.

const CORE_MAT = new THREE.MeshStandardMaterial({
  color: 0x1c1228, roughness: 0.4, metalness: 0.1,
  emissive: 0x7a3adf, emissiveIntensity: 1.5,
});
const SHARD_MAT = new THREE.MeshStandardMaterial({ color: 0x1c1626, roughness: 0.7, metalness: 0.3 });
const BOLT_MAT = new THREE.MeshBasicMaterial({ color: 0xc06aff });
BOLT_MAT.toneMapped = false;

const AGGRO_RANGE = 30;
const ATTACK_RANGE = 18;
const BOLT_SPEED = 22;

export class WispFiend {
  constructor(scene, world, x, z) {
    this.world = world;
    this.scene = scene;
    this.group = new THREE.Group();

    this.coreMat = CORE_MAT.clone(); // per-enemy so freeze/burn/flash tint individually
    this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), this.coreMat);
    this.core.castShadow = true;
    this.group.add(this.core);

    this.shards = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16 + Math.random() * 0.1), SHARD_MAT);
      s.userData.orbit = {
        r: 0.75 + Math.random() * 0.3,
        speed: 0.8 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        tilt: Math.random() * Math.PI,
      };
      s.castShadow = true;
      this.group.add(s);
      this.shards.push(s);
    }

    this.homeX = x;
    this.homeZ = z;
    this.position = new THREE.Vector3(x, 0, z);
    this.position.y = world.groundHeight(x, z) + 1.8;
    this.group.position.copy(this.position);
    scene.add(this.group);

    this.hp = 100;
    this.maxHp = 100;
    this.state = 'patrol';
    this.patrolAngle = Math.random() * Math.PI * 2;
    this.staggerTimer = 0;
    this.attackCooldown = 1 + Math.random() * 2;
    this.flashTimer = 0;
    this.burnTimer = 0;
    this.frozenTimer = 0;
    this.dead = false;
    this.deathTimer = 0;
    this.knockback = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
  }

  takeHit(damage, fromDir, knockbackForce = 6) {
    if (this.dead) return;
    const next = resolveWispHit({
      hp: this.hp,
      dead: this.dead,
      state: this.state,
      staggerTimer: this.staggerTimer,
    }, damage);
    this.hp = next.hp;
    this.flashTimer = 0.15;
    this.staggerTimer = next.staggerTimer ?? this.staggerTimer;
    this.knockback.addScaledVector(fromDir, knockbackForce);
    if (next.dead) {
      this.dead = true;
      this.deathTimer = 0.9;
      this.state = 'dying';
    } else {
      this.state = 'aggro';
    }
  }

  applyBurn(seconds) {
    this.burnTimer = Math.max(this.burnTimer, seconds);
  }

  applyFreeze(seconds) {
    if (this.dead) return;
    this.frozenTimer = Math.max(this.frozenTimer, seconds);
    this.burnTimer = 0; // frost quenches burn
  }

  update(dt, elapsed, player, fireBolt, spawnBurst) {
    if (this.dead) {
      this.deathTimer -= dt;
      const t = Math.max(this.deathTimer / 0.9, 0);
      // Shards fly outward, core collapses
      for (const s of this.shards) {
        const o = s.userData.orbit;
        o.r += dt * 14;
        s.position.set(
          Math.cos(elapsed * o.speed + o.phase) * o.r,
          Math.sin(elapsed * o.speed * 0.7 + o.tilt) * o.r * 0.6,
          Math.sin(elapsed * o.speed + o.phase) * o.r);
        s.scale.setScalar(Math.max(t, 0.01));
      }
      this.core.scale.setScalar(Math.max(t * t, 0.01));
      this.coreMat.emissiveIntensity = 1.5 + (1 - t) * 6;
      if (this.deathTimer <= 0 && !this.removed) {
        this.removed = true;
        spawnBurst(this.position, 42, 9, 0xc06aff);
        this.scene.remove(this.group);
        this.onKilled?.();
      }
      return;
    }

    // Burn DoT
    if (this.burnTimer > 0) {
      this.burnTimer -= dt;
      this.hp -= burnDps(false) * dt;
      if (this.hp <= 0) this.takeHit(0, this._tmp.set(0, 1, 0), 0);
    }
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.staggerTimer > 0) this.staggerTimer -= dt;

    // Frozen: locked in place, no attacks, icy tint
    if (this.frozenTimer > 0) {
      this.frozenTimer -= dt;
      this.coreMat.emissive.setHex(0x6ab8e8);
      this.coreMat.emissiveIntensity = 1.0;
      this.core.scale.setScalar(1.05);
      this.group.position.copy(this.position);
      return;
    }
    this.coreMat.emissive.setHex(this.burnTimer > 0 ? 0xff8a3c : 0x7a3adf);
    this.coreMat.emissiveIntensity = this.flashTimer > 0 ? 4 : 1.5;

    const toPlayer = this._tmp.copy(player.position).sub(this.position);
    toPlayer.y = 0;
    const dist = toPlayer.length();

    // State transitions
    if (this.state === 'patrol' && dist < AGGRO_RANGE) this.state = 'aggro';
    if (this.state === 'aggro' && dist > AGGRO_RANGE * 1.8) this.state = 'patrol';

    let moveX = 0, moveZ = 0;
    const speed = this.state === 'aggro' ? 5.2 : 1.6;
    if (this.staggerTimer <= 0) {
      if (this.state === 'patrol') {
        this.patrolAngle += dt * 0.3;
        const tx = this.homeX + Math.cos(this.patrolAngle) * 8;
        const tz = this.homeZ + Math.sin(this.patrolAngle) * 8;
        moveX = tx - this.position.x;
        moveZ = tz - this.position.z;
        const l = Math.hypot(moveX, moveZ) || 1;
        moveX /= l; moveZ /= l;
      } else if (this.state === 'aggro') {
        const dir = toPlayer.normalize();
        if (dist > ATTACK_RANGE) {
          moveX = dir.x; moveZ = dir.z;
        } else if (dist < ATTACK_RANGE * 0.55) {
          moveX = -dir.x; moveZ = -dir.z; // keep distance
        } else {
          // strafe orbit
          moveX = -dir.z * 0.6; moveZ = dir.x * 0.6;
        }
        // Attack
        this.attackCooldown -= dt;
        if (this.attackCooldown <= 0 && dist < ATTACK_RANGE * 1.2) {
          this.attackCooldown = 2.2 + Math.random() * 0.8;
          const origin = this.position.clone();
          const target = player.position.clone();
          target.y += 1.2;
          const vel = target.sub(origin).normalize().multiplyScalar(BOLT_SPEED);
          fireBolt(origin, vel, this);
        }
      }
    }

    this.position.x += (moveX * speed + this.knockback.x) * dt;
    this.position.z += (moveZ * speed + this.knockback.z) * dt;
    this.knockback.multiplyScalar(Math.exp(-4 * dt));

    // Hover height with bob
    const groundY = this.world.groundHeight(this.position.x, this.position.z);
    const targetY = groundY + 1.8 + Math.sin(elapsed * 2 + this.patrolAngle) * 0.25;
    this.position.y = THREE.MathUtils.lerp(this.position.y, targetY, 1 - Math.exp(-5 * dt));

    this.group.position.copy(this.position);

    // Shard orbits (rattle when staggered)
    const rattle = this.staggerTimer > 0 ? 3 : 1;
    for (const s of this.shards) {
      const o = s.userData.orbit;
      s.position.set(
        Math.cos(elapsed * o.speed * rattle + o.phase) * o.r,
        Math.sin(elapsed * o.speed * 0.7 * rattle + o.tilt) * o.r * 0.6,
        Math.sin(elapsed * o.speed * rattle + o.phase) * o.r);
      s.rotation.x = elapsed * o.speed;
      s.rotation.y = elapsed * o.speed * 0.7;
    }

    this.core.scale.setScalar(1 + (this.flashTimer > 0 ? 0.25 : 0) + Math.sin(elapsed * 5) * 0.04);
  }
}

export class EnemyManager {
  constructor(scene, world, player, spells, hud) {
    this.scene = scene;
    this.world = world;
    this.player = player;
    this.spells = spells;
    this.hud = hud;
    this.enemies = [];
    this.enemyBolts = [];

    this.boltGeo = new THREE.SphereGeometry(0.16, 8, 6);

    // Spawn packs at the forest edge, east and south of the path
    const spots = [
      [58, 52], [66, 44], [50, 66],
      [88, -8], [96, 2],
      [-52, 70], [-44, 82],
    ];
    for (const [x, z] of spots) {
      const e = new WispFiend(scene, world, x, z);
      e.onKilled = () => this.onEnemyKilled?.(e);
      this.enemies.push(e);
    }
  }

  fireEnemyBolt(origin, vel, owner = null) {
    const mesh = new THREE.Mesh(this.boltGeo, BOLT_MAT);
    mesh.position.copy(origin);
    const light = new THREE.PointLight(0xc06aff, 6, 8, 2);
    mesh.add(light);
    this.scene.add(mesh);
    this.enemyBolts.push({ mesh, vel: vel.clone(), life: 3, owner });
  }

  update(dt, elapsed) {
    const fireBolt = (o, v, owner) => this.fireEnemyBolt(o, v, owner);
    const burst = (p, n, s, c) => this.spells.spawnBurst(p, n, s, c);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, elapsed, this.player, fireBolt, burst);
      if (e.removed) this.enemies.splice(i, 1);
    }

    // Enemy bolts: move, collide with player / ward / terrain
    for (let i = this.enemyBolts.length - 1; i >= 0; i--) {
      const b = this.enemyBolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      const p = b.mesh.position;
      let done = b.life <= 0;

      if (!done && p.y < this.world.groundHeight(p.x, p.z) + 0.1) {
        this.spells.spawnBurst(p, 10, 4, 0xc06aff);
        done = true;
      }
      if (!done) {
        const toPlayer = p.distanceTo(this.player.position.clone().setY(this.player.position.y + 1.1));
        if (this.spells.wardActive && toPlayer < 1.6) {
          this.spells.wardFlash();
          this.spells.spawnBurst(p, 16, 5, 0x7fb8ff);
          this.player.mana = Math.max(0, this.player.mana - 6);
          done = true;
        } else if (toPlayer < 0.9) {
          this.player.takeDamage(9);
          this.spells.spawnBurst(p, 14, 5, 0xc06aff);
          this.spells.onShake?.(0.22);
          done = true;
        }
      }
      if (done) {
        this.scene.remove(b.mesh);
        this.enemyBolts.splice(i, 1);
      }
    }
  }

  // For player spells: find enemies within radius of a point
  queryHits(point, radius) {
    const out = [];
    for (const e of this.enemies) {
      if (!e.dead && e.position.distanceTo(point) < radius + 0.8) out.push(e);
    }
    return out;
  }
}
