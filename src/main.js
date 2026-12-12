import * as THREE from 'three';
import { setupSpotlightStage } from './toon.js';
import { makeSpotlightFloorTexture } from './textures.js';
import { createCharacter } from './character.js';
import { buildFocalProps } from './props.js';
import { renderNeonHUD } from './hud.js';
import { applyTimeline } from './timeline.js';

const WIDTH = 1080;
const HEIGHT = 1920;

const webglCanvas = document.getElementById('webgl');
const hudCanvas = document.getElementById('hud');
const hudCtx = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, WIDTH / HEIGHT, 0.1, 60);
const stage = setupSpotlightStage(scene, makeSpotlightFloorTexture());

const hero = createCharacter();
scene.add(hero.root);

const propDock = new THREE.Group();
scene.add(propDock);
const props = buildFocalProps();

const ctx = { scene, camera, stage, hero, props, propDock };

export function setTime(t) {
  applyTimeline(ctx, t);
  renderer.render(scene, camera);
  renderNeonHUD(hudCtx, Math.max(0, Math.min(58.0, Number(t) || 0)));
}

window.setTime = setTime;
setTime(0);
window.__READY__ = true;

if (new URLSearchParams(window.location.search).get('preview') === '1') {
  const t0 = performance.now();
  function loop(now) {
    setTime(((now - t0) / 1000) % 58.0);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
