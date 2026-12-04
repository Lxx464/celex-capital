/**
 * Damped spring for UI motion that must stay smooth at any frame rate.
 * The frame's time is split into fixed 1/120 s steps (semi-implicit Euler),
 * so a slow or dropped frame never makes the spring overshoot or explode.
 * stiffness 120 / damping 15 is slightly under-damped: a short, calm settle.
 */
const STEP = 1 / 120;
const MAX_FRAME = 0.1;

export function createSpring(value = 0, { stiffness = 120, damping = 15 } = {}) {
  return { value, velocity: 0, target: value, stiffness, damping };
}

export function stepSpring(spring, dt) {
  let remaining = Math.min(Math.max(dt, 0), MAX_FRAME);
  while (remaining > 1e-6) {
    const h = Math.min(STEP, remaining);
    const force = -spring.stiffness * (spring.value - spring.target) - spring.damping * spring.velocity;
    spring.velocity += force * h;
    spring.value += spring.velocity * h;
    remaining -= h;
  }
  return spring.value;
}

export function springAtRest(spring, epsilon = 1e-3) {
  return Math.abs(spring.value - spring.target) < epsilon && Math.abs(spring.velocity) < epsilon;
}

/** Frame-rate independent exponential approach: 1 − e^(−λ·dt). */
export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/** 0 → 1 → 0 smooth step between edge0 and edge1 (GLSL smoothstep). */
export function smoothstep(edge0, edge1, x) {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
