import * as THREE from 'three';
import { ramp } from './math.js';

export const MORPHS = ['jawOpen', 'smile', 'browUpR', 'browUpL', 'browInnerUp', 'browDown', 'mouthNarrow'];

export function addFaceMorphs(geometry, face) {
  const pos = geometry.attributes.position;
  const targets = MORPHS.map(() => new Float32Array(pos.count * 3));
  const [jaw, smile, browUpR, browUpL, browInnerUp, browDown, mouthNarrow] = targets;
  const jawRotation = new THREE.Matrix4().makeRotationX(0.3);
  const jaw0 = face.jaw;
  const hinge = new THREE.Vector3(...jaw0.hinge);
  const p = new THREE.Vector3();
  const d = new THREE.Vector3();
  const gauss = (x, y, [cx, cy], rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  const add = (target, i, x, y, z, w) => {
    target[i * 3] += x * w;
    target[i * 3 + 1] += y * w;
    target[i * 3 + 2] += z * w;
  };

  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (p.y < jaw0.chin[0] - 0.02 || p.z < -0.1) continue;

    const dx = p.x - hinge.x;
    const lift = jaw0.curve * dx * dx;
    const wJaw = ramp(jaw0.top + lift, jaw0.full + lift, p.y) * ramp(...jaw0.chin, p.y)
      * ramp(...jaw0.width, Math.abs(dx)) * ramp(-0.1, 0.1, p.z);
    if (wJaw > 0) {
      d.copy(p).sub(hinge).applyMatrix4(jawRotation).add(hinge).sub(p);
      add(jaw, i, d.x, d.y, d.z, wJaw);
    }

    const front = ramp(0.15, 0.25, p.z);
    if (front === 0) continue;
    for (const [c, side] of [[face.cornerR, -1], [face.cornerL, 1]]) {
      const w = gauss(p.x, p.y, c, 0.08, 0.07) * front;
      add(smile, i, side * 0.018, 0.025, -0.008, w);
      add(mouthNarrow, i, -side * 0.022, 0, 0.01, w);
    }
    for (const c of [face.cheekR, face.cheekL]) {
      add(smile, i, 0, 0.012, 0.004, gauss(p.x, p.y, c, 0.09, 0.07) * front);
    }
    add(browUpR, i, 0, 0.035, 0, gauss(p.x, p.y, face.browR, 0.13, 0.09) * front);
    add(browUpL, i, 0, 0.035, 0, gauss(p.x, p.y, face.browL, 0.13, 0.09) * front);
    for (const [c, side] of [[face.browInnerR, -1], [face.browInnerL, 1]]) {
      const w = gauss(p.x, p.y, c, 0.07, 0.07) * front;
      add(browInnerUp, i, 0, 0.03, 0, w);
      add(browDown, i, -side * 0.012, -0.025, 0.004, w);
    }
  }

  geometry.morphAttributes.position = targets.map((array, k) => {
    const attribute = new THREE.Float32BufferAttribute(array, 3);
    attribute.name = MORPHS[k];
    return attribute;
  });
  geometry.morphTargetsRelative = true;
}
