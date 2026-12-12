import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';
import { makeMatteSlateTexture } from './textures.js';

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
export function remap(t, t0, t1) {
  if (t1 === t0) return 0;
  return clamp01((t - t0) / (t1 - t0));
}
export function lerp(a, b, u) {
  return a + (b - a) * u;
}
export function easeInOutCubic(x) {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}
export function easeOutCubic(x) {
  const u = clamp01(x);
  return 1 - Math.pow(1 - u, 3);
}
export function easeOutBack(x, overshoot = 1.70158) {
  const u = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + overshoot * Math.pow(u - 1, 2);
}

/**
 * Sculpted cel-shaded 3D character in a muted slate/gray-blue casual outfit
 * with clean face shading (no forehead blotches), tapered wrists, attached handSlots,
 * and emotional presets ('blank', 'forcedSmile', 'strain', 'exhausted', 'calmWarm').
 */
export function createCharacter() {
  const shirtTex = makeMatteSlateTexture('#4c5f75', 211);
  const pantsTex = makeMatteSlateTexture('#2b3646', 422);

  const skinMat = toonMat(0xf0be9b);
  const hairMat = toonMat(0x28221e);
  const shirtMat = toonMat(0xffffff, { map: shirtTex });
  const collarMat = toonMat(0x8899ad);
  const pantsMat = toonMat(0xffffff, { map: pantsTex });
  const cuffMat = toonMat(0x415066);
  const shoeMainMat = toonMat(0x232b36);
  const shoeSoleMat = toonMat(0xd6d2c9);
  const darkMat = toonMat(0x14161c);
  const mouthMat = toonMat(0x4a2220);
  const whiteMat = toonMat(0xf8f6f0);

  const root = new THREE.Group();
  const bodyScale = new THREE.Group();
  root.add(bodyScale);

  const hips = new THREE.Group();
  hips.position.set(0, 0.80, 0);
  bodyScale.add(hips);

  const pelvisGeo = new THREE.CapsuleGeometry(0.142, 0.064, 6, 14);
  pelvisGeo.rotateZ(Math.PI / 2);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  const spine = new THREE.Group();
  spine.position.set(0, 0.055, 0);
  hips.add(spine);

  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.148, 0.03),
    new THREE.Vector2(0.160, 0.24),
    new THREE.Vector2(0.184, 0.44),
    new THREE.Vector2(0.154, 0.525),
    new THREE.Vector2(0.078, 0.555),
    new THREE.Vector2(0.0, 0.555),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.scale(1.06, 1.0, 0.78);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  spine.add(torsoMesh);

  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 8, 18), collarMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.set(0, 0.548, 0.005);
  neckRing.castShadow = false;
  spine.add(neckRing);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.555, 0);
  spine.add(neckPivot);

  const neckMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.068, 4, 10), skinMat);
  neckMesh.position.y = 0.04;
  neckMesh.castShadow = false;
  neckPivot.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.225, 0);
  neckPivot.add(head);

  const headMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.174, 0.068, 10, 18), skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = false; // Zero forehead shadow blotches
  head.add(headMesh);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.039, 10, 10), skinMat);
    ear.scale.set(0.52, 1.0, 0.78);
    ear.position.set(s * 0.176, -0.01, -0.01);
    ear.castShadow = false;
    head.add(ear);
  }

  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.022, 4, 8), toonMat(0xe2a884));
  nose.rotation.x = Math.PI / 2 - 0.25;
  nose.position.set(0, -0.014, 0.181);
  nose.castShadow = false;
  head.add(nose);

  // Eyes + optional half-lids for blank / exhausted expressions
  const eyesGroup = new THREE.Group();
  head.add(eyesGroup);
  const halfLids = [];
  for (const s of [-1, 1]) {
    const ep = new THREE.Group();
    ep.position.set(s * 0.064, 0.032, 0.165);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), darkMat);
    pupil.scale.set(0.92, 1.12, 0.65);
    pupil.castShadow = false;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), whiteMat);
    dot.userData.noOutline = true;
    dot.position.set(s * 0.004 + 0.004, 0.009, 0.013);
    ep.add(pupil, dot);
    eyesGroup.add(ep);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.022), skinMat);
    lid.position.set(s * 0.064, 0.048, 0.174);
    lid.castShadow = false;
    lid.visible = false;
    head.add(lid);
    halfLids.push(lid);
  }

  const browGeo = new THREE.CapsuleGeometry(0.012, 0.044, 4, 8);
  browGeo.rotateZ(Math.PI / 2);
  const browL = new THREE.Group();
  browL.position.set(-0.066, 0.086, 0.168);
  const bLMesh = new THREE.Mesh(browGeo, darkMat);
  bLMesh.castShadow = false;
  browL.add(bLMesh);
  head.add(browL);

  const browR = new THREE.Group();
  browR.position.set(0.066, 0.086, 0.168);
  const bRMesh = new THREE.Mesh(browGeo, darkMat);
  bRMesh.castShadow = false;
  browR.add(bRMesh);
  head.add(browR);

  // Expressive Swappable 3D Mouths
  const mouthRoot = new THREE.Group();
  mouthRoot.position.set(0, -0.074, 0.168);
  head.add(mouthRoot);

  // Blank flat horizontal line mouth
  const mouthBlank = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.052, 4, 8), mouthMat);
  mouthBlank.rotation.z = Math.PI / 2;
  mouthBlank.castShadow = false;
  mouthRoot.add(mouthBlank);

  // Warm gentle smile arc
  const arcGeo = new THREE.TorusGeometry(0.038, 0.0095, 8, 16, Math.PI * 0.85);
  const mouthSmile = new THREE.Mesh(arcGeo, mouthMat);
  mouthSmile.rotation.z = Math.PI + (Math.PI - Math.PI * 0.85) / 2;
  mouthSmile.position.y = 0.014;
  mouthSmile.castShadow = false;
  mouthRoot.add(mouthSmile);

  // Forced tight teeth smile (for "You laugh, but it doesn't reach you")
  const mouthForced = new THREE.Group();
  const fBg = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.028, 0.018), darkMat);
  const fTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.016, 0.022), whiteMat);
  fTeeth.userData.noOutline = true;
  mouthForced.add(fBg, fTeeth);
  mouthRoot.add(mouthForced);

  // Frown / Sad arc
  const mouthFrown = new THREE.Mesh(arcGeo, mouthMat);
  mouthFrown.rotation.z = (Math.PI - Math.PI * 0.85) / 2;
  mouthFrown.position.y = -0.022;
  mouthFrown.castShadow = false;
  mouthRoot.add(mouthFrown);

  const mouths = { blank: mouthBlank, smile: mouthSmile, forced: mouthForced, frown: mouthFrown };

  // Sculpted Hair Cap (castShadow = false)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCap.rotation.x = -0.24;
  hairCap.position.set(0, 0.040, -0.012);
  hairCap.castShadow = false;
  const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.13, 6, 12), hairMat);
  bang.rotation.z = Math.PI / 2 - 0.16;
  bang.position.set(0.016, 0.154, 0.115);
  bang.castShadow = false;
  head.add(hairCap, bang);

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.198, 0.465, 0);
    spine.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.058, 0.135, 12), shirtMat);
    sleeve.position.y = -0.064;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.013, 8, 16), collarMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.132;
    cuff.castShadow = false;
    shoulder.add(cuff);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.040, 0.10, 6, 10), skinMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.029, 0.205, 12), skinMat);
    forearm.position.y = -0.102;
    forearm.castShadow = true;
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.y = -0.215;
    elbow.add(wrist);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.060, 0.036), skinMat);
    palm.position.y = -0.022;
    palm.castShadow = false;
    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.030, 4, 8), skinMat);
    fingers.rotation.z = Math.PI / 2;
    fingers.position.set(0, -0.056, 0.005);
    fingers.castShadow = false;
    const handSlot = new THREE.Group();
    handSlot.position.set(0, -0.040, 0.030);
    wrist.add(palm, fingers, handSlot);

    return { shoulder, elbow, wrist, handSlot };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.03, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.061, 0.24, 6, 12), pantsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.23, 6, 12), pantsMat);
    shin.position.y = -0.16;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 14), cuffMat);
    cuff.position.y = -0.295;
    cuff.castShadow = false;
    knee.add(cuff);

    const ankle = new THREE.Group();
    ankle.position.y = -0.35;
    knee.add(ankle);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.038, 0.222), shoeSoleMat);
    sole.position.set(0, -0.046, 0.040);
    sole.castShadow = true;
    sole.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.049, 0.105, 6, 12), shoeMainMat);
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, -0.008, 0.030);
    upper.castShadow = true;
    ankle.add(sole, upper);

    return { hip, knee, ankle };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  addOutline(root, 0.012);

  const rig = { root, bodyScale, hips, spine, neckPivot, head, halfLids, browL, browR, mouths, armL, armR, legL, legR };
  resetPose(rig);
  return rig;
}

export function resetPose(c) {
  c.root.position.set(0, 0, 0);
  c.root.rotation.set(0, 0, 0);
  c.root.scale.set(1, 1, 1);
  c.bodyScale.scale.set(1, 1, 1);
  c.hips.position.set(0, 0.80, 0);
  c.hips.rotation.set(0, 0, 0);
  c.spine.rotation.set(0, 0, 0);
  c.neckPivot.rotation.set(0, 0, 0);
  c.head.rotation.set(0, 0, 0);

  for (const arm of [c.armL, c.armR]) {
    const s = arm === c.armL ? -1 : 1;
    arm.shoulder.rotation.set(0, 0, s * -0.12);
    arm.elbow.rotation.set(-0.16, 0, 0);
    arm.wrist.rotation.set(0, 0, 0);
  }
  for (const leg of [c.legL, c.legR]) {
    leg.hip.rotation.set(0, 0, 0);
    leg.knee.rotation.set(0, 0, 0);
    leg.ankle.rotation.set(0, 0, 0);
  }
  setExpression(c, 'blank');
}

export function setExpression(c, preset = 'blank') {
  for (const k of Object.keys(c.mouths)) c.mouths[k].visible = false;
  c.halfLids.forEach((l) => { l.visible = false; });

  c.browL.position.y = 0.086;
  c.browR.position.y = 0.086;
  c.browL.rotation.set(0, 0, 0);
  c.browR.rotation.set(0, 0, 0);

  if (preset === 'forcedSmile') {
    c.mouths.forced.visible = true;
    c.browL.rotation.z = 0.24;
    c.browR.rotation.z = -0.24;
    c.browL.position.y = 0.092;
    c.browR.position.y = 0.092;
  } else if (preset === 'strain') {
    c.mouths.forced.visible = true;
    c.browL.rotation.z = -0.38;
    c.browR.rotation.z = 0.38;
    c.browL.position.y = 0.075;
    c.browR.position.y = 0.075;
  } else if (preset === 'exhausted') {
    c.mouths.frown.visible = true;
    c.halfLids.forEach((l) => { l.visible = true; });
    c.browL.rotation.z = 0.25;
    c.browR.rotation.z = -0.25;
  } else if (preset === 'calmWarm') {
    c.mouths.smile.visible = true;
    c.browL.rotation.z = 0.10;
    c.browR.rotation.z = -0.10;
    c.browL.position.y = 0.094;
    c.browR.position.y = 0.094;
  } else {
    // 'blank' — flat expression, flat half-lidded eyes
    c.mouths.blank.visible = true;
    c.halfLids.forEach((l) => { l.visible = true; });
    c.browL.position.y = 0.080;
    c.browR.position.y = 0.080;
  }
}

export function applyBreathing(c, t, amt = 1.0) {
  const b = Math.sin(t * 2.2) * 0.014 * amt;
  c.spine.rotation.x += b * 0.5;
  c.hips.position.y += b * 0.3;
}

export function poseClimb(c, phase) {
  const s = Math.sin(phase);
  c.spine.rotation.x = 0.14;
  c.legL.hip.rotation.x = -0.55 - s * 0.45;
  c.legL.knee.rotation.x = 0.72 + Math.max(0, s) * 0.45;
  c.legR.hip.rotation.x = -0.55 + s * 0.45;
  c.legR.knee.rotation.x = 0.72 + Math.max(0, -s) * 0.45;
  c.armL.shoulder.rotation.x = s * 0.35;
  c.armR.shoulder.rotation.x = -s * 0.35;
}
