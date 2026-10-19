import * as THREE from 'three';

export function ramp(a, b, v) {
  const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function noise(t, seed) {
  return (Math.sin(t * 1.3 + seed) + Math.sin(t * 2.1 + seed * 1.7) * 0.6 + Math.sin(t * 3.7 + seed * 2.3) * 0.3) / 1.9;
}

export function rand(a, b) {
  return a + Math.random() * (b - a);
}
