import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createBehavior } from './behavior.js';
import { addFaceMorphs } from './face-morphs.js';
import { paintFace } from './face-shader.js';
import { rig } from './rig.js';

const loader = new GLTFLoader();

export async function loadCharacter(character) {
  const gltf = await loader.loadAsync(character.model);
  const model = gltf.scene;
  const mesh = prepareMesh(model);
  addFaceMorphs(mesh.geometry, character.face);
  const uniforms = paintFace(mesh.material, character.face);
  const skeleton = rig(mesh, character.body);
  return { model, actor: { ...skeleton, face: character.face, uniforms, behavior: createBehavior() } };
}

function prepareMesh(model) {
  let body = null;
  model.traverse((child) => {
    if (!child.isMesh) return;
    body = child;
    if (!child.geometry.attributes.normal) {
      child.geometry.computeVertexNormals();
      child.material.flatShading = false;
      child.material.needsUpdate = true;
    }
    if (!child.material.map && !child.geometry.attributes.color) {
      child.material = new THREE.MeshStandardMaterial({ color: 0xa8a8a8, roughness: 0.6 });
    }
    child.material.roughness = 0.85;
  });
  return body;
}
