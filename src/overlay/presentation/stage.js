import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animate, celebrate } from './character/behavior.js';
import { loadCharacter } from './character/load-character.js';
import { WIDTH } from './layout.js';

export function createStage(screen) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);
  screen.prepend(renderer.domElement);
  const environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const clock = new THREE.Clock(false);
  const panels = [];

  function addPanel({ color, character }) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(color);
    scene.environment = environment;
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(1, 2, 3);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
    const panel = { scene, camera, view: [0, 0, 1, 1], actor: null };
    panels.push(panel);

    loadCharacter(character).then(({ model, actor }) => {
      frameFullBody(camera, model);
      scene.add(model);
      panel.actor = actor;
    }).catch((error) => console.error(`Falha ao carregar ${character.model}`, error));
  }

  function resize(layout) {
    renderer.setSize(WIDTH, layout.height, false);
    panels.forEach((panel, k) => {
      panel.view = layout.panels[k].view;
      panel.camera.aspect = panel.view[2] / panel.view[3];
      panel.camera.updateProjectionMatrix();
    });
  }

  function celebratePanel(index, seconds) {
    const { actor } = panels[index];
    if (actor) celebrate(actor.behavior, clock.elapsedTime, seconds);
  }

  function start() {
    clock.start();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.1);
      for (const { scene, camera, actor, view } of panels) {
        if (actor) animate(actor, camera, dt, clock.elapsedTime);
        renderer.setViewport(...view);
        renderer.setScissor(...view);
        renderer.render(scene, camera);
      }
    });
  }

  return { addPanel, resize, celebrate: celebratePanel, start };
}

function frameFullBody(camera, model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.position.sub(box.getCenter(new THREE.Vector3()));
  camera.position.set(0, 0, (size.y * 0.57) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.lookAt(0, 0, 0);
}
