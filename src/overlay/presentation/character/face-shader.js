import * as THREE from 'three';

export function paintFace(material, face) {
  const uniforms = createFaceUniforms(face);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACE_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = paintMouth(paintEyes(diffuseColor.rgb));');
  };
  return uniforms;
}

function createFaceUniforms(face) {
  return {
    uEyeCenter: { value: [new THREE.Vector2(...face.eyeR), new THREE.Vector2(...face.eyeL)] },
    uEyeRadius: { value: new THREE.Vector2(...face.eyeRadius) },
    uIrisRest: { value: [[face.irisR, face.eyeR], [face.irisL, face.eyeL]].map(([a, b]) => new THREE.Vector2(a[0] - b[0], a[1] - b[1])) },
    uIrisRadius: { value: face.irisRadius },
    uOldCenter: { value: [new THREE.Vector2(...face.oldR), new THREE.Vector2(...face.oldL)] },
    uOldRadius: { value: new THREE.Vector2(...face.oldRadius) },
    uGaze: { value: new THREE.Vector2() },
    uUpperLid: { value: 0.95 },
    uLowerLid: { value: -1.1 },
    uLidArch: { value: 0.45 },
    uLowerArch: { value: 0.2 },
    uPupil: { value: 0.5 },
    uSclera: { value: new THREE.Color(face.sclera) },
    uScleraShadow: { value: new THREE.Color('#d6c1ab') },
    uIris: { value: new THREE.Color('#2c1a12') },
    uIrisRim: { value: new THREE.Color('#140b07') },
    uShine: { value: new THREE.Color('#f3e7d7') },
    uLash: { value: new THREE.Color('#4a2418') },
    uSkin: { value: new THREE.Color(face.skin) },
    uMouth: { value: face.mouth ? new THREE.Vector4(...face.mouth.center, face.mouth.halfWidth, face.mouth.curve) : new THREE.Vector4() },
    uMouthOpen: { value: 0 },
    uMouthColor: { value: new THREE.Color('#4a1712') },
  };
}

const FACE_GLSL = `
varying vec3 vRest;
uniform vec2 uEyeCenter[2];
uniform vec2 uEyeRadius;
uniform vec2 uIrisRest[2];
uniform float uIrisRadius;
uniform vec2 uOldCenter[2];
uniform vec2 uOldRadius;
uniform vec2 uGaze;
uniform float uUpperLid;
uniform float uLowerLid;
uniform float uLidArch;
uniform float uLowerArch;
uniform float uPupil;
uniform vec3 uSclera;
uniform vec3 uScleraShadow;
uniform vec3 uIris;
uniform vec3 uIrisRim;
uniform vec3 uShine;
uniform vec3 uLash;
uniform vec3 uSkin;
uniform vec4 uMouth;
uniform float uMouthOpen;
uniform vec3 uMouthColor;

vec3 paintMouth(vec3 base) {
  if (uMouth.z <= 0.0 || uMouthOpen <= 0.0 || vRest.z < 0.2) return base;
  float dx = vRest.x - uMouth.x;
  float t = dx / uMouth.z;
  if (abs(t) > 1.0) return base;
  float halfOpen = min(uMouthOpen * 0.025, 0.0125) * (1.0 - t * t);
  float dy = abs(vRest.y - uMouth.y - uMouth.w * dx * dx);
  float aa = max(fwidth(dy), 0.0005);
  return mix(base, uMouthColor, 1.0 - smoothstep(halfOpen - aa, halfOpen + aa, dy));
}

vec3 paintEyes(vec3 base) {
  if (vRest.z < 0.2) return base;
  for (int k = 0; k < 2; k++) {
    float cover = 1.0 - smoothstep(uOldRadius.x, uOldRadius.y, length(vRest.xy - uOldCenter[k]));
    vec2 d = (vRest.xy - uEyeCenter[k]) / uEyeRadius;
    float r = length(d);
    if (cover <= 0.0 && r > 1.0) continue;
    float aa = max(fwidth(r), 0.01);

    vec3 c = mix(uSclera, uScleraShadow, 0.6 * smoothstep(uUpperLid - 0.5, uUpperLid, d.y));

    vec2 offset = uIrisRest[k] / uEyeRadius + uGaze;
    offset *= min(1.0, 0.5 / max(length(offset), 0.001));
    vec2 irisCenter = uEyeCenter[k] + offset * uEyeRadius;
    vec2 g = (vRest.xy - irisCenter) / uIrisRadius;
    float ri = length(g);
    float ia = max(fwidth(ri), 0.02);
    float irisMask = 1.0 - smoothstep(1.0 - ia, 1.0 + ia, ri);
    vec3 iris = mix(uIris, uIrisRim, smoothstep(0.86, 0.98, ri));
    iris = mix(iris, uIrisRim, 1.0 - smoothstep(uPupil - ia, uPupil + ia, ri));
    iris = mix(iris, uShine, 1.0 - smoothstep(0.21 - ia, 0.21 + ia, length(g - vec2(-0.14, 0.62))));
    c = mix(c, iris, irisMask);

    float upperEdge = uUpperLid - uLidArch * d.x * d.x;
    float lowerEdge = uLowerLid + uLowerArch * d.x * d.x;
    float lid = max(smoothstep(upperEdge - aa, upperEdge + aa, d.y), 1.0 - smoothstep(lowerEdge - aa, lowerEdge + aa, d.y));
    c = mix(c, uSkin, lid);
    float lash = 0.065 * (1.0 - 0.6 * abs(d.x));
    c = mix(c, uLash, 1.0 - smoothstep(lash - aa, lash + aa, abs(d.y - upperEdge + lash)));

    c = mix(c, uSkin, smoothstep(1.0 - aa, 1.0 + aa, r));
    return mix(base, c, max(cover, 1.0 - smoothstep(1.0, 1.0 + aa, r)));
  }
  return base;
}
`;
