import * as THREE from 'three';
import { ramp } from './math.js';

const ELBOW_AT = 0.45;
const WRIST_AT = 0.75;
const DEFAULT_FOREARM_RADIUS = 0.118;

export function rig(mesh, body) {
  const skeleton = buildSkeleton(body);
  setSkinWeights(mesh.geometry, body, skeleton);

  const skinned = new THREE.SkinnedMesh(mesh.geometry, mesh.material);
  skinned.frustumCulled = false;
  skinned.add(skeleton.root);
  skinned.updateMatrixWorld(true);
  skinned.bind(new THREE.Skeleton(skeleton.bones));
  mesh.parent.add(skinned);
  mesh.removeFromParent();
  return { mesh: skinned, root: skeleton.root, hips: skeleton.hips, head: skeleton.head, arms: skeleton.arms };
}

function buildSkeleton(body) {
  const bones = [];
  const bone = (parent, x, y, z = 0) => {
    const b = new THREE.Bone();
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    bones.push(b);
    return b;
  };
  const [hx, hy] = body.hips;
  const root = bone(null, 0, 0);
  const hips = bone(root, hx, hy);
  const head = bone(hips, body.head[0] - hx, body.head[1] - hy, body.head[2]);
  const legR = bone(root, ...body.legs[0]);
  const legL = bone(root, ...body.legs[1]);
  const arms = body.arms.map((measures) => {
    const arm = {
      side: measures.side,
      forearmRadius: measures.forearmRadius ?? DEFAULT_FOREARM_RADIUS,
      handRadius: measures.handRadius ?? (measures.forearmRadius ?? DEFAULT_FOREARM_RADIUS) + 0.022,
      clavicle: new THREE.Vector2(...measures.clavicle),
      shoulder: new THREE.Vector2(...measures.shoulder),
      hand: new THREE.Vector2(...measures.hand),
    };
    const axis = arm.hand.clone().sub(arm.shoulder);
    const elbow = arm.shoulder.clone().addScaledVector(axis, ELBOW_AT);
    const wrist = arm.shoulder.clone().addScaledVector(axis, WRIST_AT);
    const clavicleBone = bone(hips, arm.clavicle.x - hx, arm.clavicle.y - hy);
    const shoulderBone = bone(clavicleBone, arm.shoulder.x - arm.clavicle.x, arm.shoulder.y - arm.clavicle.y);
    const elbowBone = bone(shoulderBone, elbow.x - arm.shoulder.x, elbow.y - arm.shoulder.y);
    const wristBone = bone(elbowBone, wrist.x - elbow.x, wrist.y - elbow.y);
    const direction = new THREE.Vector3(axis.x, axis.y, 0).normalize();
    return { ...arm, axis, direction, clavicleBone, shoulderBone, elbowBone, wristBone };
  });
  return { bones, root, hips, head, legR, legL, arms };
}

function setSkinWeights(geometry, body, { bones, hips, head, legR, legL, arms }) {
  const index = (b) => bones.indexOf(b);
  const hx = body.hips[0];
  const pos = geometry.attributes.position;
  const skinIndex = new Uint16Array(pos.count * 4);
  const skinWeight = new Float32Array(pos.count * 4);
  const p = new THREE.Vector2();
  for (let i = 0; i < pos.count; i++) {
    p.set(pos.getX(i), pos.getY(i));
    const xc = p.x - hx;
    const arm = arms[xc < 0 ? 0 : 1];
    const rel = p.clone().sub(arm.shoulder);
    const s = rel.dot(arm.axis) / arm.axis.lengthSq();
    const radius = 0.2 - (0.2 - arm.forearmRadius) * ramp(0.3, 0.45, s) + (arm.handRadius - arm.forearmRadius) * ramp(0.7, 0.9, s);
    const perp = Math.abs(rel.x * arm.axis.y - rel.y * arm.axis.x) / arm.axis.length();
    const wHead = ramp(...body.neck, p.y);
    const shoulderTop = ramp(-0.34, -0.2, p.y);
    const wArm = ramp(0.345 - 0.045 * shoulderTop, 0.375 + 0.045 * shoulderTop, Math.abs(xc))
      * ramp(-0.80, -0.76, p.y) * ramp(radius + 0.01, radius - 0.01, perp) * (1 - wHead);
    const wClavicle = ramp(0.1, 0.3, Math.abs(xc)) * ramp(-0.4, -0.2, p.y) * (1 - wHead) * (1 - wArm);
    const wLeg = ramp(-0.70, -0.80, p.y) * (1 - wArm);
    const wFore = ramp(ELBOW_AT - 0.07, ELBOW_AT + 0.07, s);
    const wHand = ramp(WRIST_AT - 0.06, WRIST_AT + 0.05, s);
    const weights = [
      [index(hips), Math.max(0, 1 - wHead - wArm - wClavicle - wLeg)],
      [index(arm.clavicleBone), wClavicle],
      [index(head), wHead],
      [index(xc < 0 ? legR : legL), wLeg],
      [index(arm.shoulderBone), wArm * (1 - wFore)],
      [index(arm.elbowBone), wArm * wFore * (1 - wHand)],
      [index(arm.wristBone), wArm * wHand],
    ].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = weights.reduce((t, w) => t + w[1], 0);
    weights.forEach(([b, w], k) => {
      skinIndex[i * 4 + k] = b;
      skinWeight[i * 4 + k] = w / sum;
    });
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
}
