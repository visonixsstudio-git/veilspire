import * as THREE from 'three';
import { KINDS } from '../kinds.js';
import { burnDps, resolveWispHit } from '../combatMath.js';
import { flatDistance, turnToward, yawTo } from '../tactics.js';
import { HollowBody } from './HollowBody.js';

// What every Hollow has in common: standing on the ground, noticing you, being
// hurt, set alight, frozen and shoved, and falling over at the end of it. Each
// kind says what it wants to do in `think`.

const DEATH_SECONDS = 1.1;
const LEASH = 55;   // how far from home a chase may lead
const HIDDEN = 120; // further than this they are neither drawn nor moved

export class Hollow {
  constructor(scene, world, x, z, { kind, glow, build, coat, notice = 32, turnSpeed = 6, weight = 0.7 }) {
    this.kind = kind;
    this.scene = scene;
    this.world = world;
    this.notice = notice;
    this.turnSpeed = turnSpeed;
    this.weight = weight; // how far a shove moves them; less is heavier
    // Both are set as soon as this one is made
    this.field = null; // the EnemyManager
    this.camp = null;  // where it lives, if it lives with others
    this.heard = 0;    // seconds until a shout from the camp reaches it

    this.body = new HollowBody(kind, glow, build, coat);
    this.group = this.body.root;
    this.home = { x, z };
    this.position = new THREE.Vector3(x, world.groundHeight(x, z), z);
    world.resolveCollisions(this.position, 0.4, 1.8);
    this.group.position.copy(this.position);
    scene.add(this.group);

    this.hp = this.maxHp = KINDS[kind].hp;
    this.state = 'idle';
    this.facing = Math.random() * Math.PI * 2;
    this.staggerTimer = 0;
    this.flashTimer = 0;
    this.burnTimer = 0;
    this.frozenTimer = 0;
    this.deathTimer = 0;
    this.strollTimer = Math.random() * 4;
    this.stroll = null;
    this.lift = 0; // off the ground, in the middle of a leap
    this.dead = false;
    this.removed = false;
    this.knockback = new THREE.Vector3();
    this._step = new THREE.Vector3();
  }

  // Kinds that can turn a blow aside override this
  soften(damage) { return damage; }

  // Called when a hit lands hard enough to spoil whatever was being done
  interrupted() {}

  takeHit(damage, fromDir, knockbackForce = 6) {
    if (this.dead) return;
    const felt = this.soften(damage, fromDir, knockbackForce);
    const next = resolveWispHit({
      hp: this.hp, dead: this.dead, state: this.state, staggerTimer: this.staggerTimer,
    }, felt);
    this.hp = next.hp;
    this.flashTimer = 0.15;
    this.knockback.addScaledVector(fromDir, knockbackForce * this.weight);
    this.knockback.y = 0;
    if (next.dead) {
      this.dead = true;
      this.deathTimer = DEATH_SECONDS;
      this.state = 'dying';
      this.interrupted();
      return;
    }
    this.alert();
    if (felt >= 10) {
      this.staggerTimer = next.staggerTimer;
      this.interrupted();
    }
  }

  applyBurn(seconds) { this.burnTimer = Math.max(this.burnTimer, seconds); }

  applyFreeze(seconds) {
    if (this.dead) return;
    this.frozenTimer = Math.max(this.frozenTimer, seconds);
    this.burnTimer = 0;
    this.interrupted();
  }

  alert() {
    if (this.state !== 'idle' && this.state !== 'returning') return;
    this.state = 'fight';
    this.heard = 0;
    this.camp?.rouse(this);
  }

  // Take a step. Water and walls stop them, as they would anyone.
  move(dirX, dirZ, speed, dt) {
    const length = Math.hypot(dirX, dirZ);
    if (length < 0.001) return;
    const fromX = this.position.x, fromZ = this.position.z;
    this.position.x += (dirX / length) * speed * dt;
    this.position.z += (dirZ / length) * speed * dt;
    this._settle(fromX, fromZ);
  }

  _settle(fromX, fromZ) {
    this.world.resolveCollisions(this.position, 0.4, 1.8);
    const ground = this.world.groundHeight(this.position.x, this.position.z);
    if (ground < this.world.waterLevel + 0.1) {
      this.position.x = fromX;
      this.position.z = fromZ;
      return;
    }
    this.position.y = ground;
  }

  turnTo(point, dt, speed = this.turnSpeed) {
    this.facing = turnToward(this.facing, yawTo(this.position, point), speed * dt);
  }

  // A few steps this way and that around home while nothing is happening
  _wander(dt) {
    this.strollTimer -= dt;
    if (this.strollTimer <= 0) {
      this.strollTimer = 4 + Math.random() * 6;
      const angle = Math.random() * Math.PI * 2;
      this.stroll = {
        x: this.home.x + Math.cos(angle) * 5, z: this.home.z + Math.sin(angle) * 5,
      };
    }
    this._walkTo(this.stroll, 1.2, dt);
  }

  _walkTo(point, speed, dt) {
    if (!point || flatDistance(this.position, point) < 0.6) return true;
    this.turnTo(point, dt, 3);
    this.move(point.x - this.position.x, point.z - this.position.z, speed, dt);
    return false;
  }

  _updateFallen(dt, spawnBurst) {
    if (this.removed) return;
    this.deathTimer -= dt;
    const t = 1 - Math.max(this.deathTimer / DEATH_SECONDS, 0);
    // Topples backwards, then sinks into the leaves
    this.group.rotation.x = -Math.min(t * 2.2, 1) * 1.45;
    this.group.position.y = this.position.y - Math.max(t - 0.6, 0) * 1.2;
    this.body.glow.emissiveIntensity = 2 * (1 - t);
    if (this.deathTimer > 0) return;
    this.removed = true;
    spawnBurst(this.position.clone().setY(this.position.y + 0.4), 30, 5, this.body.glowColor);
    this.scene.remove(this.group);
    this.body.dispose();
    this.leave?.();
    this.onKilled?.();
  }

  update(dt, elapsed, player, _fireBolt, spawnBurst) {
    if (this.dead) {
      this._updateFallen(dt, spawnBurst);
      return;
    }
    const distance = flatDistance(this.position, player.position);
    this.group.visible = distance < HIDDEN;
    if (!this.group.visible) return;

    if (this.burnTimer > 0) {
      this.burnTimer -= dt;
      this.hp -= burnDps(false) * dt;
      if (this.hp <= 0) {
        this.takeHit(0, this._step.set(0, 0, 0), 0);
        return;
      }
    }
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.staggerTimer > 0) this.staggerTimer -= dt;
    if (this.frozenTimer > 0) this.frozenTimer -= dt;
    this.body.tint({
      flash: this.flashTimer > 0, burning: this.burnTimer > 0, frozen: this.frozenTimer > 0,
    });
    const fromX = this.position.x, fromZ = this.position.z;
    if (this.knockback.lengthSq() > 0.01) {
      this.position.addScaledVector(this.knockback, dt);
      this.knockback.multiplyScalar(Math.exp(-5 * dt));
      this._settle(fromX, fromZ);
    }

    if (this.frozenTimer <= 0) {
      const moved = this.staggerTimer > 0 ? 0 : this._act(dt, elapsed, player, distance);
      this.body.walk(moved, dt);
      this.body.swingArms();
      this.pose(dt, elapsed);
      this.group.rotation.z = this.staggerTimer > 0 ? Math.sin(elapsed * 26) * 0.09 : 0;
    }
    this.group.position.copy(this.position);
    this.group.position.y += this.lift;
    this.group.rotation.y = this.facing;
  }

  // Returns the ground covered
  _act(dt, elapsed, player, distance) {
    const fromX = this.position.x, fromZ = this.position.z;
    if (this.heard > 0) {
      this.heard -= dt;
      if (this.heard <= 0) this.alert();
    }
    if (this.state === 'idle' && distance < this.notice) this.alert();
    if (this.state === 'fight'
      && (flatDistance(this.position, this.home) > LEASH || distance > this.notice * 2.4)) {
      this.state = 'returning';
      this.interrupted();
    }
    if (this.state === 'fight') this.think(dt, elapsed, player, distance);
    else if (this.state === 'returning') {
      if (this._walkTo(this.home, 4, dt)) this.state = 'idle';
    } else this._wander(dt);
    return Math.hypot(this.position.x - fromX, this.position.z - fromZ);
  }

  think() {}

  // Arms already swing with the walk; kinds that hold something put them right
  pose() {}
}
