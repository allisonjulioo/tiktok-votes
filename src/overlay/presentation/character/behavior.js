import * as THREE from 'three';
import { MORPHS } from './face-morphs.js';
import { noise, rand } from './math.js';

const MOODS = {
  neutral: { duration: [2, 4], weight: 2, face: { smile: 0.25 } },
  talking: { duration: [3, 6], weight: 4, face: { smile: 0.35 } },
  happy: { duration: [2, 3.5], weight: 2, face: { smile: 1, squint: 0.4, browUpR: 0.2, browUpL: 0.2, jawOpen: 0.1 } },
  laughing: { duration: [1.5, 2.5], weight: 0.7, face: { smile: 1, squint: 1, eyesClosed: 1, browInnerUp: 0.2, headPitch: 0.08 } },
  surprised: { duration: [1.2, 2], weight: 1, face: { jawOpen: 0.4, browUpR: 1, browUpL: 1, browInnerUp: 0.5, headPitch: 0.05, pupil: 0.3 } },
  thinking: { duration: [2.5, 4], weight: 1.5, face: { smile: -0.15, browUpR: 0.9, browDown: 0.25, mouthNarrow: 0.35, headRoll: 0.1, headYaw: 0.15 }, gaze: [0.35, 0.28] },
  waving: { duration: [3.5, 3.5], weight: 1, face: { smile: 0.9, squint: 0.4, browUpR: 0.3, browUpL: 0.3, wave: 1 } },
  cheering: { weight: 0, face: { smile: 1, squint: 0.6, browUpR: 0.6, browUpL: 0.6, browInnerUp: 0.3, jawOpen: 0.45, headPitch: 0.1, cheer: 1 } },
  fistPump: { weight: 0, face: { smile: 1, squint: 0.5, browUpR: 0.4, browUpL: 0.4, browDown: 0.2, jawOpen: 0.3, pump: 1 } },
  dancing: { weight: 0, face: { smile: 1, squint: 0.4, browUpR: 0.3, browUpL: 0.3, jawOpen: 0.15, dance: 1 } },
};
const CELEBRATIONS = ['cheering', 'fistPump', 'dancing'];

const SPEED = {
  jawOpen: 18, mouthNarrow: 18, smile: 5, browUpR: 8, browUpL: 8, browInnerUp: 8, browDown: 8,
  squint: 6, eyesClosed: 8, pupil: 4, headPitch: 3, headRoll: 3, headYaw: 3, wave: 3,
  cheer: 6, pump: 6, dance: 4,
};
const REST = { pupil: 0.5 };

const EYES = new THREE.Vector3(0, 0.45, 0.3);
const cameraLocal = new THREE.Vector3();
const bendRotation = new THREE.Euler();
const bendQuaternion = new THREE.Quaternion();
const twistRotation = new THREE.Quaternion();
const TWIST_SHARE = [0, 0.5];
const PALM_FORWARD = 0.75;
const POSE_KEYS = ['shrug', 'raise', 'forward', 'bendUp', 'bendForward', 'wrist', 'twist'];

export function createBehavior() {
  return {
    values: Object.fromEntries(Object.keys(SPEED).map((k) => [k, REST[k] ?? 0])),
    mood: 'neutral',
    moodEnd: 2,
    gaze: new THREE.Vector2(),
    saccade: new THREE.Vector2(),
    nextSaccade: 0,
    away: new THREE.Vector2(),
    lookAtCamera: true,
    nextFocus: 3,
    blinkStart: -1,
    nextBlink: 1.5,
    syllableStart: 0,
    syllableEnd: 0,
    syllableAmp: 0,
    syllableNarrow: 0,
    pause: false,
    emphasisEnd: 0,
  };
}

export function celebrate(b, t, seconds) {
  if (!CELEBRATIONS.includes(b.mood)) {
    b.mood = CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)];
    b.moodEnd = t;
  }
  b.moodEnd = Math.max(b.moodEnd, t + seconds);
}

export function animate(actor, camera, dt, t) {
  const b = actor.behavior;
  const mood = updateMood(b, t);
  const target = Object.fromEntries(Object.keys(SPEED).map((k) => [k, mood.face[k] ?? REST[k] ?? 0]));
  const speech = b.mood === 'talking' ? speak(b, target, t) : 0;
  const laugh = b.mood === 'laughing' ? Math.sin(t * 9) : 0;
  if (b.mood === 'laughing') target.jawOpen = 0.3 + 0.06 * laugh;

  const v = b.values;
  for (const k in v) v[k] += (target[k] - v[k]) * (1 - Math.exp(-dt * SPEED[k]));

  const blink = blinkAmount(b, t);
  moveBody(actor, t, laugh);
  moveHead(actor, camera, t, speech, laugh);
  moveGaze(actor, camera, mood, dt, t);
  setEyelids(actor, blink);
  setMouth(actor);
}

function updateMood(b, t) {
  if (t > b.moodEnd) {
    b.mood = nextMood(b.mood);
    b.moodEnd = t + rand(...MOODS[b.mood].duration);
    if (Math.random() < 0.6) b.nextBlink = t + 0.05;
  }
  return MOODS[b.mood];
}

function nextMood(current) {
  const options = Object.keys(MOODS).filter((m) => m !== current && MOODS[m].weight > 0);
  let pick = Math.random() * options.reduce((s, m) => s + MOODS[m].weight, 0);
  for (const m of options) {
    pick -= MOODS[m].weight;
    if (pick <= 0) return m;
  }
  return options[0];
}

function speak(b, target, t) {
  if (t > b.syllableEnd) {
    b.pause = Math.random() < 0.15;
    b.syllableStart = t;
    b.syllableEnd = t + (b.pause ? rand(0.25, 0.5) : rand(0.12, 0.22));
    b.syllableAmp = rand(0.1, 0.5);
    b.syllableNarrow = Math.random() < 0.25 ? rand(0.4, 0.8) : 0;
    if (!b.pause && b.syllableAmp > 0.42 && Math.random() < 0.4) b.emphasisEnd = t + 0.4;
  }
  const speech = b.pause ? 0 : Math.sin(Math.PI * (t - b.syllableStart) / (b.syllableEnd - b.syllableStart));
  target.jawOpen = b.pause ? -0.25 : -0.1 + (b.syllableAmp + 0.1) * speech;
  target.mouthNarrow = b.syllableNarrow * speech;
  if (t < b.emphasisEnd) {
    target.browUpR = target.browUpL = 0.5;
    target.headPitch = 0.04;
  }
  return speech;
}

function blinkAmount(b, t) {
  if (t > b.nextBlink) {
    b.blinkStart = t;
    b.nextBlink = t + (Math.random() < 0.2 ? 0.3 : rand(2, 5.5));
  }
  const bt = t - b.blinkStart;
  return bt < 0.07 ? bt / 0.07 : bt < 0.18 ? 1 - (bt - 0.07) / 0.11 : 0;
}

function moveBody({ root, hips, arms, behavior: b }, t, laugh) {
  const v = b.values;
  root.position.y = Math.abs(Math.sin(t * 7)) * (0.05 * v.cheer + 0.02 * v.pump);
  hips.rotation.z = noise(t * 0.5, 4) * 0.03 - v.wave * 0.05 + Math.sin(t * 6) * 0.08 * v.dance;
  hips.rotation.y = noise(t * 0.3, 5) * 0.06 + Math.sin(t * 3) * 0.12 * v.dance;
  hips.scale.y = 1 + Math.sin(t * 1.6) * 0.006 + Math.abs(laugh) * 0.008;

  const talk = b.mood === 'talking' ? 1 : 0;
  const [armR, armL] = arms;
  const left = {
    raise: 0.04 + noise(t * 0.7, 6) * 0.04,
    forward: noise(t * 0.5, 9) * 0.05 + talk * 0.1,
    bendForward: 0.1 + noise(t * 0.9, 7) * 0.08 + talk * (0.35 + noise(t * 1.7, 10) * 0.25),
  };
  const w = v.wave;
  const swing = Math.sin(t * 10);
  const right = {
    shrug: w * (0.35 + swing * 0.03),
    raise: 0.04 + noise(t * 0.6, 8) * 0.04 + w * 1.15,
    forward: w * 0.35,
    bendForward: (0.1 + noise(t * 0.8, 11) * 0.08) * (1 - w),
    bendUp: w * (0.45 + swing * 0.28),
    wrist: w * Math.sin(t * 10 - 0.7) * 0.25,
    twist: w * PALM_FORWARD,
  };
  poseArm(armL, celebrationPose(left, v, t, 0, false));
  poseArm(armR, celebrationPose(right, v, t, Math.PI, true));
}

function celebrationPose(pose, v, t, phase, pumpingArm) {
  const s = Math.sin(t * 9 + phase);
  pose = blendPose(pose, {
    shrug: 0.4 + 0.04 * s, raise: 1.25 + 0.1 * s, forward: 0.25, bendUp: 0.6 + 0.2 * s, wrist: 0.2 * Math.sin(t * 9 + phase - 0.7), twist: PALM_FORWARD,
  }, v.cheer);
  if (pumpingArm) {
    const p = Math.sin(t * 12);
    pose = blendPose(pose, { shrug: 0.4 + 0.06 * p, raise: 1.15 + 0.15 * p, forward: 0.35, bendUp: 0.35 + 0.15 * p, twist: PALM_FORWARD }, v.pump);
  }
  const d = Math.sin(t * 6 + phase);
  return blendPose(pose, { raise: 0.2 + 0.1 * d, forward: 0.3 + 0.35 * d, bendForward: 1.2 + 0.2 * d }, v.dance);
}

function blendPose(a, b, weight) {
  if (weight <= 0) return a;
  const pose = {};
  for (const k of POSE_KEYS) {
    pose[k] = THREE.MathUtils.lerp(a[k] ?? 0, b[k] ?? 0, weight);
  }
  return pose;
}

function poseArm(arm, { shrug = 0, raise = 0, forward = 0, bendUp = 0, bendForward = 0, wrist = 0, twist = 0 }) {
  arm.clavicleBone.rotation.set(0, 0, arm.side * shrug);
  const turn = -arm.side * twist * Math.PI;
  const [atShoulder, atElbow] = [TWIST_SHARE[0] * turn, (TWIST_SHARE[0] + TWIST_SHARE[1]) * turn];
  setBoneRotation(arm.shoulderBone, -forward, arm.side * raise, arm.direction, 0, atShoulder);
  setBoneRotation(arm.elbowBone, -bendForward, arm.side * bendUp, arm.direction, atShoulder, atElbow);
  setBoneRotation(arm.wristBone, 0, arm.side * wrist, arm.direction, atElbow, turn);
}

function setBoneRotation(bone, x, z, twistAxis, parentTwist, twist) {
  bone.quaternion.setFromAxisAngle(twistAxis, -parentTwist)
    .multiply(bendQuaternion.setFromEuler(bendRotation.set(x, 0, z)))
    .multiply(twistRotation.setFromAxisAngle(twistAxis, twist));
}

function moveHead({ hips, head, behavior: b }, camera, t, speech, laugh) {
  const v = b.values;
  cameraLocal.copy(camera.position);
  hips.worldToLocal(cameraLocal);
  const cameraYaw = THREE.MathUtils.clamp(Math.atan2(cameraLocal.x, cameraLocal.z), -1.2, 1.2);
  head.rotation.y = cameraYaw * 0.35 + v.headYaw + noise(t * 0.5, 1) * 0.06;
  head.rotation.x = -v.headPitch + noise(t * 0.6, 2) * 0.04 - speech * 0.025 - Math.abs(laugh) * 0.02
    + Math.abs(Math.sin(t * 12)) * 0.06 * v.pump;
  head.rotation.z = v.headRoll + noise(t * 0.4, 3) * 0.04 + v.wave * 0.08 + Math.sin(t * 6 + 1) * 0.1 * v.dance;
}

function moveGaze({ head, behavior: b }, camera, mood, dt, t) {
  if (t > b.nextFocus) {
    b.lookAtCamera = Math.random() < 0.65;
    b.away.set(rand(-0.35, 0.35), rand(-0.2, 0.15));
    b.nextFocus = t + rand(1.5, 4);
  }
  if (t > b.nextSaccade) {
    b.nextSaccade = t + rand(0.4, 2.2);
    b.saccade.set(rand(-0.08, 0.08), rand(-0.05, 0.05));
  }
  let gazeX;
  let gazeY;
  if (mood.gaze) {
    [gazeX, gazeY] = mood.gaze;
  } else if (b.lookAtCamera || CELEBRATIONS.includes(b.mood)) {
    cameraLocal.copy(camera.position);
    head.worldToLocal(cameraLocal).sub(EYES);
    gazeX = Math.atan2(cameraLocal.x, cameraLocal.z);
    gazeY = Math.atan2(cameraLocal.y, Math.hypot(cameraLocal.x, cameraLocal.z));
  } else {
    [gazeX, gazeY] = [b.away.x, b.away.y];
  }
  gazeX = THREE.MathUtils.clamp(gazeX + b.saccade.x, -0.45, 0.45);
  gazeY = THREE.MathUtils.clamp(gazeY + b.saccade.y, -0.3, 0.3);
  b.gaze.x += (gazeX - b.gaze.x) * (1 - Math.exp(-dt * 25));
  b.gaze.y += (gazeY - b.gaze.y) * (1 - Math.exp(-dt * 25));
}

function setEyelids({ uniforms, behavior: b }, blink) {
  const v = b.values;
  const closed = v.eyesClosed;
  let upper = 0.95 + 0.9 * Math.min(b.gaze.y, 0) - 0.15 * v.squint - 0.8 * closed;
  let lower = -1.1 + 1.0 * v.squint + 1.0 * closed;
  let arch = THREE.MathUtils.lerp(0.45, 0.6, closed);
  upper = THREE.MathUtils.lerp(upper, Math.min(upper, -0.25), blink);
  lower = THREE.MathUtils.lerp(lower, Math.max(lower, -0.2), blink);
  arch = THREE.MathUtils.lerp(arch, -0.1, blink * (1 - closed));
  uniforms.uGaze.value.set(b.gaze.x, b.gaze.y).multiplyScalar(0.5);
  uniforms.uUpperLid.value = upper;
  uniforms.uLowerLid.value = lower;
  uniforms.uLidArch.value = arch;
  uniforms.uLowerArch.value = 0.2 - 1.2 * v.squint;
  uniforms.uPupil.value = v.pupil;
}

function setMouth({ mesh, face, uniforms, behavior: b }) {
  const v = b.values;
  const jawOpen = face.mouth ? Math.max(v.jawOpen, 0) : v.jawOpen;
  uniforms.uMouthOpen.value = face.mouth ? jawOpen : 0;
  MORPHS.forEach((name, k) => {
    mesh.morphTargetInfluences[k] = name === 'jawOpen' ? jawOpen : v[name];
  });
}
