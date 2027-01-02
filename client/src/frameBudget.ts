// Resolution control never limits requestAnimationFrame, input or server
// ticks. Estimate available refresh from repeated fast frames, not one spike.
export class FrameBudget {
  private samples = new Float32Array(512);
  private count = 0;
  private slow = 0;
  private fast = 0;
  private recovery = 5;
  private hz = 0;
  private target = -1;
  scale = 1;
  p95 = 0;
  goal = 0;

  configure(target: number) {
    this.target = target;
    this.scale = 1;
    this.recovery = 5;
    this.interrupt();
  }

  interrupt() {
    this.count = this.slow = this.fast = this.goal = this.p95 = 0;
  }

  sample(ms: number) {
    if (ms > 0 && ms <= 250 && this.count < this.samples.length)
      this.samples[this.count++] = ms;
  }

  // Called once per second. Ignore an isolated stall, drop a step on
  // sustained overload, and probe for more detail only after stable frames.
  finish(active: boolean) {
    const n = this.count;
    if (n < 4) {
      this.interrupt();
      return false;
    }
    this.count = 0;
    const times = this.samples.subarray(0, n).sort();
    this.p95 = times[Math.ceil(n * .95) - 1];
    const rate = Math.min(240, Math.round(1000 / times[Math.floor(n * .2)]));
    if (active) this.hz = Math.max(this.hz || 60, rate);
    else if (n >= 20) this.hz = rate;
    const ceiling = this.hz || 60;
    this.goal = this.target < 0 ? ceiling : Math.min(ceiling, this.target);
    if (!active || !this.goal) {
      this.fast = this.slow = 0;
      return false;
    }
    const budget = 1000 / this.goal;
    // Dropping a vsync on a quarter of frames matters even if the median
    // stays perfect. Don't chase rare shader compilations or OS hiccups.
    const load = times[Math.floor(n * .75)] / budget;
    const previous = this.scale;
    this.slow = load > 1.16 ? this.slow + 1 : 0;
    this.fast = this.p95 < budget * 1.12 ? this.fast + 1 : 0;
    if (this.slow >= 2 && previous > .7) {
      this.scale = Math.max(.7, previous - (load > 1.65 ? .12 : .06));
      this.recovery = Math.min(15, this.recovery + 2);
    } else if (this.fast >= this.recovery && previous < 1) {
      this.scale = Math.min(1, previous + .04);
      this.recovery = Math.max(5, this.recovery - 1);
    }
    if (this.scale === previous) return false;
    this.fast = this.slow = 0;
    return true;
  }
}
