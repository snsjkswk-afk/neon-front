import { gear } from "../../shared/world.ts";

// Only the first local impulse is speculative. Remote shots, automatic fire,
// charge release, damage and impacts always follow the server.
export class TriggerFeedback {
  private serial = 0;
  private pending = new Map<number, number>();
  private ready = [0, 0, 0, 0, 0];
  private lock = 0;

  reset() {
    this.pending.clear();
    this.ready.fill(0);
    this.lock = 0;
  }

  private fired(id: number, now: number) {
    const delay = id === 5 ? 10 : Math.ceil(gear[id][4] * 30);
    this.lock = now + Math.min(6, delay) * 1000 / 30;
    if (id !== 5) this.ready[id] = now + delay * 1000 / 30;
  }

  press(me, input, now: number) {
    const serial = ++this.serial;
    const id = [me.kit, 4, 5][input.slot];
    const local = me.slot === input.slot && id !== 2 && id !== 5 &&
      !me.dead && !me.reload && !input.reload && me.energy > 0 &&
      now >= Math.max(this.ready[id], this.lock);
    if (local) {
      this.pending.set(serial, id);
      if (this.pending.size > 16) this.pending.delete(this.pending.keys().next().value!);
      this.fired(id, now);
    }
    return { id, serial, local };
  }

  confirm(id: number, serial: number | undefined, now: number) {
    if (serial && this.pending.get(serial) === id) {
      this.pending.delete(serial);
      return false;
    }
    this.fired(id, now);
    return true;
  }
}

// Pitch (radians), rearward travel, recovery time, muzzle radius, reticle kick.
const profiles = [
  [0.079, 0.061, 0.15, 0.128, 5],
  [0.044, 0.038, 0.10, 0.091, 3],
  [0.137, 0.105, 0.32, 0.166, 7],
  [0.145, 0.113, 0.28, 0.199, 9],
  [0.101, 0.053, 0.19, 0.096, 5],
];

export class WeaponMotion {
  id = -1;
  age = 0;
  private strength = 1;
  private side = 1;
  pitch = 0;
  back = 0;
  roll = 0;
  glow = 0;
  gap = 0;

  fire(id: number) {
    this.strength = this.id === id ? 1 + Math.min(0.24, this.gap * 0.06) : 1;
    this.side = -this.side;
    this.id = id;
    this.age = 0;
  }

  update(id: number, dt: number, aim: number, motion: boolean) {
    if (this.id !== id || !profiles[id] || this.age >= profiles[id][2]) {
      this.id = -1;
      this.pitch = this.back = this.roll = this.glow = this.gap = 0;
      return;
    }
    const [lift, travel, duration, radius, gap] = profiles[id];
    const t = this.age / duration;
    const gain = this.strength * (1 - aim * 0.56) * (motion ? 1 : 0.45);
    // Fast initial kick, delayed barrel rise, then one small settling dip.
    const rise = Math.sin((t + 0.065) * 4.6) * (1 - t) ** 2 * 1.61;
    this.pitch = gain * lift * rise;
    this.back = gain * travel * (1 - t) ** 3;
    this.roll = this.side * this.pitch * 0.22;
    this.glow = radius * Math.max(0, 1 - this.age / 0.054) * (1 - aim * 0.55);
    this.gap = gap * this.strength * (1 - t) ** 2 * (1 - aim * 0.69);
    this.age += dt;
  }
}
