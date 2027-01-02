// Local view-model animation. The match clock, aim and ammunition are never
// written here. Offsets are relative to the current breathing / walk pose.
export const inspectionSeconds = [2.54, 2.18, 2.86, 2.46, 1.98, 2.72];
// Side view: lift, approach, yaw, roll, screen tilt, then the return angle.
const poses = [
  [.115, .078, 1.19, -.17, -.17, .52],
  [.106, .137, 1.29, .24, -.31, .7],
  [.095, -.018, 1.12, -.14, -.09, .36],
  [.106, .061, 1.3, .07, -.14, .79],
  [.111, .182, 1.16, -.23, -.34, .57],
  [.091, .063, 1.24, .28, -.12, .31],
];
function ease(t: number, start: number, end: number) {
  const a = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return a * a * (3 - 2 * a);
}

export class Inspection {
  private start = 0;
  private cancelAt = -1;
  private previous = 0;
  private held = false;
  id = -1;
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  roll = 0;
  tilt = 0;
  lift = 0;
  reach = 0;
  travel = 0;
  turn = 0;
  scan = 0;
  cue = 0;

  toggle(id: number, now: number, held = false) {
    if (this.id === id && now - this.start < inspectionSeconds[id]) {
      if (this.cancelAt < 0) this.cancelAt = now;
      return;
    }
    this.reset();
    this.id = id;
    this.held = held;
    this.start = now;
  }

  release(now: number) {
    if (!this.held) return;
    this.start = Math.max(this.start, now - inspectionSeconds[this.id] * .65);
    this.held = false;
  }

  reset() {
    this.id = this.cancelAt = -1;
    this.held = false;
    this.start = this.previous = this.cue = 0;
    this.x = this.y = this.z = this.yaw = this.roll = this.tilt = 0;
    this.reach = this.travel = this.turn = this.lift = this.scan = 0;
  }

  update(now: number, id: number, blocked: boolean, motion: boolean) {
    if (this.id === -1) return;
    // A second tap blends out from the exact current pose. Combat inputs
    // bypass this blend so muzzle effects line up on the very first shot.
    const returning = this.cancelAt >= 0;
    const fade = returning ? 1 - ease(now - this.cancelAt, 0, .16) : 1;
    const time = returning ? this.cancelAt : now;
    const t = Math.min(this.held ? .65 : 1,
      Math.max(0, (time - this.start) / inspectionSeconds[this.id]));
    if (id !== this.id || blocked || t >= 1 || fade === 0) return this.reset();
    const [dy, dz, yaw, roll, tilt, check] = poses[id];
    const draw = ease(t, .026, .24);
    const look = ease(t, .699, .847);
    const lower = ease(t, .833, .99);
    const hold = (draw - lower) * fade;
    const profile = (draw - look) * fade;
    const checkBack = (look - lower) * fade;
    const settle = (ease(t, .8, .916) - ease(t, .916, 1)) * fade;
    const load = (ease(t, 0, .078) - ease(t, .078, .21)) * fade;
    const lock = (ease(t, .44, .473) - ease(t, .473, .554)) * fade;
    const follow = motion ? 1 : .2;
    this.lift = hold;
    this.reach = (ease(t, .14, .27) - ease(t, .478, .606)) * fade;
    this.travel = (ease(t, .27, .371) - ease(t, .413, .47)) * fade;
    this.turn = ease(t, .256, .47) * fade;
    this.scan = (ease(t, .295, .49) - ease(t, .766, .851)) * fade;
    this.x = -(id === 2 ? .147 : id === 5 ? .226 : .179) * profile
      - .131 * checkBack + .019 * load * follow;
    this.y = dy * hold - .035 * checkBack + (.012 * lock - .038 * load - .023 * settle) * follow;
    this.z = dz * profile + .048 * checkBack - .018 * load;
    this.yaw = yaw * profile + check * checkBack + .035 * lock * follow
      + (id === 5 ? .52 * this.travel : 0);
    this.roll = roll * profile + (id === 1 ? -.48 : .46) * checkBack
      + (.16 * this.travel - .11 * load - .075 * settle) * follow;
    this.tilt = (tilt * profile + .115 * checkBack - .057 * lock) * follow;
    // Fire each sound at most once, never queue stale cues after a slow frame.
    this.cue = 0;
    if (!returning && t - this.previous < .22) {
      for (let i = 0; i < marks.length; i++)
        if (this.previous < marks[i] && t >= marks[i]) this.cue = i + 1;
    }
    this.previous = t;
  }
}
const marks = [.077, .27, .47, .902];
