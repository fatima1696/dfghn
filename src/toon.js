import * as THREE from 'three';

let sharedToonRamp = null;

/**
 * 3-band stepped DataTexture ramp tuned for dramatic dark-spotlight cel shading.
 */
export function getToonGradientMap() {
  if (sharedToonRamp) return sharedToonRamp;
  const data = new Uint8Array([
    118, 118, 118, 255,
    194, 194, 194, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonRamp = tex;
  return tex;
}

const matCache = new Map();

export function toonMat(color = 0xffffff, opts = {}) {
  const canCache =
    !opts.map &&
    !opts.alphaMap &&
    !opts.transparent &&
    opts.emissive === undefined &&
    opts.side === undefined &&
    opts.depthWrite === undefined;
  const key = canCache ? `${color}` : null;
  if (key && matCache.has(key)) return matCache.get(key);

  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...opts,
  });
  if (key) matCache.set(key, mat);
  return mat;
}

/**
 * Crisp glowing emissive neon material for amber-gold (#ffcf70) & alert-red (#ff4b4b) 3D HUD elements.
 */
export function neonMat(colorHex = 0xffcf70, opacity = 1.0) {
  return new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: opacity < 1.0,
    opacity,
    side: THREE.DoubleSide,
  });
}

const outlineMatCache = new Map();

function getOutlineMaterial(thickness = 0.015, colorHex = 0x090807, instanced = false) {
  const key = `${thickness.toFixed(4)}_${colorHex}_${instanced ? 1 : 0}`;
  if (outlineMatCache.has(key)) return outlineMatCache.get(key);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 n = length(normal) > 0.0001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
        vec3 extruded = position + n * uThickness;
        #ifdef USE_INSTANCING
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(extruded, 1.0);
        #else
          vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
  outlineMatCache.set(key, mat);
  return mat;
}

export function addOutline(target, thickness = 0.014, colorHex = 0x0a0908) {
  if (!target) return target;

  const toOutline = [];
  target.traverse((child) => {
    if (
      child.isMesh &&
      !child.userData.isOutline &&
      !child.userData.noOutline &&
      !child.userData.hasOutline
    ) {
      toOutline.push(child);
    }
  });

  for (const mesh of toOutline) {
    mesh.userData.hasOutline = true;
    const isInst = Boolean(mesh.isInstancedMesh);
    const mat = getOutlineMaterial(thickness, colorHex, isInst);
    const outlineMesh = isInst
      ? new THREE.InstancedMesh(mesh.geometry, mat, mesh.count)
      : new THREE.Mesh(mesh.geometry, mat);
    if (isInst) outlineMesh.instanceMatrix = mesh.instanceMatrix;
    outlineMesh.userData.isOutline = true;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    outlineMesh.frustumCulled = mesh.frustumCulled;
    mesh.add(outlineMesh);
  }

  return target;
}

/**
 * Dramatic warm overhead spotlight rig on a deep warm-black (#110e0c) stage
 * with clean shadow bias (-0.0005 / normalBias 0.05) + volumetric light cone.
 */
export function setupSpotlightStage(scene, floorTex) {
  scene.background = new THREE.Color(0x110e0c);
  scene.fog = new THREE.FogExp2(0x110e0c, 0.075);

  // Subtle dark matte-reflective stage floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.52,
      metalness: 0.12,
      color: 0xffffff,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  scene.add(floor);

  // Overhead warm spotlight cone (soft volumetric beam)
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffcf70,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.2, 28, 1, true), coneMat);
  coneMesh.position.set(0, 3.1, 0);
  coneMesh.userData.noOutline = true;
  scene.add(coneMesh);

  // Cool muted ambient hemisphere fill so silhouette never turns flat black
  const hemi = new THREE.HemisphereLight(0x6b7b94, 0x1e1814, 0.82);
  scene.add(hemi);

  // Primary warm overhead spotlight key light (2048x2048 clean shadows)
  const keyLight = new THREE.DirectionalLight(0xffe1a8, 2.35);
  keyLight.position.set(2.2, 8.8, 3.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 24;
  const d = 5.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.05;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // Warm amber back-rim light separating the cel-shaded character from #110e0c darkness
  const rimLight = new THREE.DirectionalLight(0xffcf70, 1.15);
  rimLight.position.set(-2.8, 4.2, -4.5);
  scene.add(rimLight);
  scene.add(rimLight.target);

  // Subtle front fill so character's face reads cleanly in close-ups
  const faceFill = new THREE.DirectionalLight(0xd9e4f5, 0.55);
  faceFill.position.set(0.4, 2.2, 4.8);
  scene.add(faceFill);

  return {
    floor,
    coneMesh,
    coneMat,
    hemi,
    keyLight,
    rimLight,
    faceFill,
    focusOn(x, y, z, colorHex = 0xffcf70, coneOpacity = 0.055) {
      floor.position.set(x, 0, z);
      coneMesh.position.set(x, 3.1, z);
      coneMat.color.setHex(colorHex);
      coneMat.opacity = coneOpacity;

      keyLight.target.position.set(x, y, z);
      keyLight.position.set(x + 2.1, y + 7.6, z + 3.2);
      keyLight.target.updateMatrixWorld();

      rimLight.target.position.set(x, y + 1.0, z);
      rimLight.position.set(x - 2.6, y + 4.0, z - 4.2);
      rimLight.color.setHex(colorHex);
      rimLight.target.updateMatrixWorld();
    },
  };
}
