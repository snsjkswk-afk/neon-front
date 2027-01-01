// One producer for idle preparation and synchronous first use. If a player
// joins halfway through, finish the same iterator without starting over.
export function staged<T>(create: () => Generator<void, T>) {
  let iterator: Generator<void, T> | undefined;
  let value: T;
  let done = false;
  function advance() {
    if (done) return true;
    iterator ??= create();
    const result = iterator.next();
    if (result.done) {
      value = result.value;
      done = true;
      iterator = undefined;
    }
    return done;
  }
  function get() {
    while (!done) advance();
    return value;
  }
  return { advance, get };
}

// Each yield is a safe point between pieces of work. An active game always
// takes priority; a later return to the menu can resume the same job.
export function menuPreparation(
  steps: Generator<void | Promise<void>>,
  allowed: () => boolean,
) {
  let pending = false;
  let done = false;
  function schedule() {
    if (pending || done || !allowed() || !window.requestIdleCallback) return;
    pending = true;
    window.requestIdleCallback((deadline) => {
      pending = false;
      if (!allowed()) return;
      const end = performance.now() + 6;
      do {
        const step = steps.next();
        if (step.done) {
          done = true;
          return;
        }
        if (step.value) {
          pending = true;
          step.value.then(() => {
            pending = false;
            schedule();
          });
          return;
        }
      } while (deadline.timeRemaining() > 2 && performance.now() < end);
      schedule();
    });
  }
  return schedule;
}

// A first render can block on all preceding texture uploads. Poll the fence
// once per animation frame with zero timeout, keeping menu input responsive.
export function uploadsReady(gl: WebGL2RenderingContext): Promise<void> {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return Promise.resolve();
  gl.flush();
  return new Promise((resolve) => {
    function poll() {
      if (
        !gl.isContextLost() &&
        gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED
      ) {
        requestAnimationFrame(poll);
        return;
      }
      gl.deleteSync(fence);
      resolve();
    }
    requestAnimationFrame(poll);
  });
}
