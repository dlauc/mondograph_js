/**
 * One damped spring step for a single axis.
 * @param {number} pos     current position
 * @param {number} vel     current velocity
 * @param {number} target  target position
 * @param {number} K       spring constant  (e.g. 0.10)
 * @param {number} damping damping factor   (e.g. 0.74)
 * @returns {{ pos: number, vel: number }}
 */
export function springStep(pos, vel, target, K, damping) {
  const force  = K * (target - pos);
  const newVel = (vel + force) * damping;
  return { pos: pos + newVel, vel: newVel };
}

/**
 * Create a new spring node state initialised at (x, y).
 * @param {number} x
 * @param {number} y
 * @param {number} [opacity=1]
 * @returns {{ x,y,vx,vy,opacity,vOpacity,targetX,targetY,targetOpacity }}
 */
export function createSpringNode(x, y, opacity = 1) {
  return {
    x, y, vx: 0, vy: 0,
    opacity, vOpacity: 0,
    targetX: x, targetY: y, targetOpacity: opacity,
  };
}

/**
 * Advance every spring node (mutates in place).
 * Spring constants are per frame at 60 Hz. `frames` is how many such frames
 * passed, so an animation takes the same time at 30, 60 or 120 Hz.
 * @param {Map<string, object>} springNodes
 * @param {{ K:number, damping:number }} posSpring
 * @param {{ K:number, damping:number }} opSpring
 * @param {number} [frames=1]
 */
export function tickSprings(springNodes, posSpring, opSpring, frames = 1) {
  const n = Math.max(1, Math.ceil(frames - 0.05)), h = frames / n;
  const pk = posSpring.K * h, pd = posSpring.damping ** h, ok = opSpring.K * h, od = opSpring.damping ** h;
  for (const s of springNodes.values()) {
    for (let i = 0; i < n; i++) {
      s.vx = (s.vx + pk * (s.targetX - s.x)) * pd; s.x += s.vx * h;
      s.vy = (s.vy + pk * (s.targetY - s.y)) * pd; s.y += s.vy * h;
      s.vOpacity = (s.vOpacity + ok * (s.targetOpacity - s.opacity)) * od; s.opacity += s.vOpacity * h;
    }
  }
}

/**
 * Put nodes that have all but arrived exactly on their target.
 * @returns {boolean} whether anything is still moving
 */
export function settleSprings(springNodes) {
  let moving = false;
  for (const s of springNodes.values()) {
    if (Math.abs(s.targetX - s.x) < 0.25 && Math.abs(s.targetY - s.y) < 0.25 && Math.abs(s.vx) < 0.06 && Math.abs(s.vy) < 0.06) {
      s.x = s.targetX; s.y = s.targetY; s.vx = s.vy = 0;
    } else moving = true;
    if (Math.abs(s.targetOpacity - s.opacity) < 0.008 && Math.abs(s.vOpacity) < 0.004) { s.opacity = s.targetOpacity; s.vOpacity = 0; }
    else moving = true;
  }
  return moving;
}
