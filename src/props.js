import * as THREE from 'three';
import { toonMat, neonMat, addOutline } from './toon.js';
import {
  makeWeightBlockTexture,
  makeDarkBrickTexture,
  makeJoyDialTexture,
  makeNeonPlaqueTexture,
} from './textures.js';

function createPlaqueMesh(text, w = 0.72, h = 0.24, border = '#ffcf70', fg = '#ffcf70') {
  const tex = makeNeonPlaqueTexture({ text, border, fg });
  const side = toonMat(0x181412);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), [
    side, side, side, side,
    new THREE.MeshBasicMaterial({ map: tex }),
    side,
  ]);
  addOutline(m, 0.008);
  return m;
}

function createGearGeo(teeth = 12, outerR = 0.28, innerR = 0.21, holeR = 0.07, depth = 0.06) {
  const shape = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = (i % 4 === 1 || i % 4 === 2) ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.center();
  return geo;
}

function createHeartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.14);
  s.bezierCurveTo(0.18, -0.02, 0.22, 0.14, 0.10, 0.18);
  s.bezierCurveTo(0.03, 0.20, 0, 0.13, 0, 0.10);
  s.bezierCurveTo(0, 0.13, -0.03, 0.20, -0.10, 0.18);
  s.bezierCurveTo(-0.22, 0.14, -0.18, -0.02, 0, -0.14);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  g.center();
  return g;
}

/**
 * Builds all minimalist 3D focal props (1–3 per beat, zero full rooms).
 */
export function buildFocalProps() {
  const AMBER = 0xffcf70;
  const RED = 0xff4b4b;

  // 1. Beat 1: Red Warning Triangle (0.0–7.0s)
  const warningTriangle = new THREE.Group();
  const triRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 3), neonMat(RED));
  triRing.rotation.z = Math.PI / 2;
  const exBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.03), neonMat(RED));
  exBar.position.y = 0.02;
  const exDot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.03), neonMat(RED));
  exDot.position.y = -0.085;
  warningTriangle.add(triRing, exBar, exDot);

  // 2. Beat 2: Circular Neon Force-Field + Bouncing "ha" Bubbles (7.0–11.0s)
  const forceField = new THREE.Group();
  for (const ry of [0.22, 1.02, 1.78]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.016, 8, 40), neonMat(AMBER, 0.88));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    forceField.add(ring);
  }
  const fieldShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 1.62, 28, 1, true),
    neonMat(AMBER, 0.09)
  );
  fieldShell.position.y = 1.0;
  forceField.add(fieldShell);

  // 6 glowing "ha" bubble discs bouncing off the force field
  const haCanvas = document.createElement('canvas');
  haCanvas.width = 160;
  haCanvas.height = 160;
  const hctx = haCanvas.getContext('2d');
  hctx.strokeStyle = '#ffcf70';
  hctx.lineWidth = 8;
  hctx.fillStyle = 'rgba(22,18,14,0.85)';
  hctx.beginPath();
  hctx.arc(80, 80, 68, 0, Math.PI * 2);
  hctx.fill();
  hctx.stroke();
  hctx.fillStyle = '#ffcf70';
  hctx.font = '900 62px "Arial Black", "Liberation Sans", sans-serif';
  hctx.textAlign = 'center';
  hctx.textBaseline = 'middle';
  hctx.fillText('ha', 80, 84);
  const haTex = new THREE.CanvasTexture(haCanvas);
  haTex.colorSpace = THREE.SRGBColorSpace;
  const haMat = new THREE.MeshBasicMaterial({ map: haTex, transparent: true, side: THREE.DoubleSide });

  const haBubbles = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), haMat);
    b.userData.noOutline = true;
    forceField.add(b);
    haBubbles.push(b);
  }

  // 3. Beat 3: Illuminated 3D Stairs + Glowing Flag + JOY 0-10 Dial + Chest EMPTY X-Ray (11.0–18.0s)
  const staircase = new THREE.Group();
  const stepMat = toonMat(0x282421);
  const edgeMat = neonMat(AMBER);
  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24 * (i + 1), 0.92), stepMat);
    step.position.set(i * 0.44, 0.12 * (i + 1), 0);
    step.castShadow = true;
    step.receiveShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.024, 0.93), edgeMat);
    strip.position.set(i * 0.44, 0.24 * (i + 1), 0);
    strip.userData.noOutline = true;
    staircase.add(step, strip);
  }
  // Glowing golden goal flag at top step
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.05, 8), neonMat(AMBER));
  flagPole.position.set(4 * 0.44 + 0.18, 1.2 + 0.52, -0.25);
  const flagBanner = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.02), neonMat(AMBER));
  flagBanner.position.set(4 * 0.44 + 0.39, 1.2 + 0.90, -0.25);
  staircase.add(flagPole, flagBanner);
  addOutline(staircase, 0.012);

  // JOY 0-10 Dial (upright front-facing CircleGeometry so 0 is bottom-left, 5 top, 10 bottom-right!)
  const joyDial = new THREE.Group();
  const dialBack = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 32), toonMat(0x1f1b18));
  dialBack.rotation.x = Math.PI / 2;
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.375, 32),
    new THREE.MeshBasicMaterial({ map: makeJoyDialTexture() })
  );
  dialFace.userData.noOutline = true;
  dialFace.position.z = 0.028;
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 8, 32), neonMat(AMBER));
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.02, 0.040);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.25, 0.018), neonMat(RED));
  needle.position.y = 0.11;
  needlePivot.add(needle);
  joyDial.add(dialBack, dialFace, dialRim, needlePivot);

  // Chest X-Ray Outline labeled EMPTY
  const chestEmpty = new THREE.Group();
  const chestFrame = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.016, 8, 28), neonMat(RED));
  const emptyPlaque = createPlaqueMesh('EMPTY', 0.56, 0.19, '#ff4b4b', '#ff4b4b');
  emptyPlaque.position.set(0, -0.34, 0.02);
  chestEmpty.add(chestFrame, emptyPlaque);

  // 4. Beat 4: Red Electric Nerves + EMOTIONS ON/OFF Lever + Neon Shield (18.0–25.0s)
  const redNerves = new THREE.Group();
  const nerveLines = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const pts = [
      new THREE.Vector3(0, 1.38, -0.05),
      new THREE.Vector3(side * (0.28 + (i % 3) * 0.14), 1.48 - i * 0.12, 0.05),
      new THREE.Vector3(side * (0.58 + (i % 2) * 0.18), 1.25 - i * 0.08, -0.08),
      new THREE.Vector3(side * 0.92, 1.42 - i * 0.14, 0.02),
    ];
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.018, 6, false),
      neonMat(RED)
    );
    redNerves.add(tube);
    nerveLines.push(tube);
  }
  const overloadedTag = createPlaqueMesh('OVERLOADED', 0.86, 0.24, '#ff4b4b', '#ff4b4b');
  overloadedTag.position.set(0, 2.02, 0.05);
  redNerves.add(overloadedTag);

  // Giant EMOTIONS ON/OFF Lever Switch
  const killSwitch = new THREE.Group();
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.12, 0.18), toonMat(0x23201e));
  swBase.position.y = 1.26;
  const swTitle = createPlaqueMesh('EMOTIONS', 0.78, 0.20, '#ffcf70', '#ffcf70');
  swTitle.position.set(0, 1.94, 0.06);
  const onTag = createPlaqueMesh('ON', 0.30, 0.14, '#ffcf70', '#ffcf70');
  onTag.position.set(0, 1.62, 0.10);
  const offTag = createPlaqueMesh('OFF', 0.30, 0.14, '#ff4b4b', '#ff4b4b');
  offTag.position.set(0, 0.92, 0.10);

  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.26, 0.08);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10), toonMat(0xd4dce6));
  leverArm.rotation.x = Math.PI / 2;
  leverArm.position.z = 0.20;
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), neonMat(RED));
  leverKnob.position.z = 0.42;
  leverPivot.add(leverArm, leverKnob);
  killSwitch.add(swBase, swTitle, onTag, offTag, leverPivot);
  addOutline(swBase, 0.012);

  // Neon Shield locking in around character
  const neonShield = new THREE.Group();
  const shieldRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 8, 6), neonMat(AMBER));
  const shieldRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.014, 8, 6), neonMat(RED));
  neonShield.add(shieldRing1, shieldRing2);

  // 5. Beat 5: Heavy WEIGHT Block + Brain Limbic Glow + NOTHING vs EVERYTHING Scale (25.0–33.0s)
  const weightBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.56, 0.54),
    [
      toonMat(0x3a3c42), toonMat(0x3a3c42), toonMat(0x45474e), toonMat(0x2c2e33),
      new THREE.MeshBasicMaterial({ map: makeWeightBlockTexture() }),
      toonMat(0x3a3c42),
    ]
  );
  weightBlock.castShadow = true;
  addOutline(weightBlock, 0.014);

  // Glowing Brain Limbic Outline + NOTHING vs EVERYTHING Balance Scale
  const scaleGroup = new THREE.Group();
  const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, 1.15, 10), neonMat(AMBER));
  sPost.position.y = 0.58;
  const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 16), toonMat(0x2a2623));
  sBase.position.y = 0.04;
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 1.14, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.042, 0.042), neonMat(AMBER));
  beamPivot.add(beam);

  const panL = new THREE.Group();
  panL.position.set(-0.46, -0.24, 0);
  const pPlateL = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.045, 16), toonMat(0x2e2a27));
  const tagNothing = createPlaqueMesh('NOTHING', 0.44, 0.15, '#ffcf70', '#ffcf70');
  tagNothing.position.y = 0.14;
  panL.add(pPlateL, tagNothing);

  const panR = new THREE.Group();
  panR.position.set(0.46, -0.24, 0);
  const pPlateR = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.045, 16), toonMat(0x2e2a27));
  const tagEverything = createPlaqueMesh('EVERYTHING', 0.48, 0.15, '#ff4b4b', '#ff4b4b');
  tagEverything.position.y = 0.14;
  panR.add(pPlateR, tagEverything);
  beamPivot.add(panL, panR);

  // Glowing Brain Outline floating above scale fulcrum
  const brainLimbic = new THREE.Group();
  brainLimbic.position.set(0, 1.66, 0);
  const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 28), neonMat(AMBER));
  const limbicCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), neonMat(RED));
  brainLimbic.add(bRing, limbicCore);

  scaleGroup.add(sBase, sPost, beamPivot, brainLimbic);

  // 6. Beat 6 (& Beat 8): Rising/Lowering Toon Brick Wall + Red Arrows + Glowing Cage & Padlock
  const brickWallGroup = new THREE.Group();
  const brickMat = toonMat(0xffffff, { map: makeDarkBrickTexture(3, 2) });
  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.38, 0.18), brickMat);
  wallFront.position.set(0, 0.69, 0.68);
  wallFront.castShadow = true;
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.38, 1.44), brickMat);
  wallLeft.position.set(-0.78, 0.69, 0);
  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.38, 1.44), brickMat);
  wallRight.position.set(0.78, 0.69, 0);
  brickWallGroup.add(wallFront, wallLeft, wallRight);
  addOutline(brickWallGroup, 0.013);

  const redArrows = [];
  const arrowsGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ag = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8), neonMat(RED));
    shaft.rotation.z = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), neonMat(RED));
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = 0.22;
    ag.add(shaft, tip);
    arrowsGroup.add(ag);
    redArrows.push(ag);
  }

  const cageGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.02, 8), neonMat(RED));
    bar.position.set(Math.cos(ang) * 0.72, 1.01, Math.sin(ang) * 0.72);
    cageGroup.add(bar);
  }
  const cageTop = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.025, 8, 28), neonMat(RED));
  cageTop.rotation.x = Math.PI / 2;
  cageTop.position.y = 2.02;
  const padlock = new THREE.Group();
  padlock.position.set(0, 2.18, 0.25);
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.10), neonMat(RED));
  const pShackle = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.024, 8, 16, Math.PI), neonMat(AMBER));
  pShackle.position.y = 0.12;
  padlock.add(pBody, pShackle);
  cageGroup.add(cageTop, padlock);

  // 7. Beat 7: Unplugged Cable + Spinning Logic Gear + Low Battery + Crossed-Out Moon (38.5–49.0s)
  const techGroup = new THREE.Group();
  const cableA = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 10), neonMat(AMBER));
  cableA.rotation.z = Math.PI / 2;
  cableA.position.set(-0.48, 1.38, 0);
  const plugHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.11), toonMat(0x2c323d));
  plugHead.position.set(-0.14, 1.38, 0);
  const cableB = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 10), neonMat(RED));
  cableB.rotation.z = Math.PI / 2;
  cableB.position.set(0.48, 1.38, 0);
  const socketHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), toonMat(0x2c323d));
  socketHead.position.set(0.14, 1.38, 0);
  const logicGear = new THREE.Mesh(createGearGeo(12, 0.34, 0.26, 0.09, 0.06), neonMat(AMBER));
  logicGear.position.set(0, 1.88, -0.15);
  techGroup.add(cableA, plugHead, cableB, socketHead, logicGear);
  addOutline(plugHead, 0.01);
  addOutline(socketHead, 0.01);

  const exhaustGroup = new THREE.Group();
  const batFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.30, 0.08), toonMat(0x1f1b19));
  const batBorder = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.06), neonMat(RED));
  const batCap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), neonMat(RED));
  batCap.position.x = 0.37;
  const batLowBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.20, 0.095), neonMat(RED));
  batLowBar.position.x = -0.22;
  const battery3D = new THREE.Group();
  battery3D.position.set(-0.34, 1.72, 0.05);
  battery3D.add(batBorder, batFrame, batCap, batLowBar);

  // Crossed-out crescent moon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(0.42, 1.72, 0.05);
  const moonArc = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 22, Math.PI * 1.25), neonMat(AMBER));
  moonArc.rotation.z = 0.65;
  const slash = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.042, 0.04), neonMat(RED));
  slash.rotation.z = -Math.PI / 4;
  slash.position.z = 0.06;
  moonGroup.add(moonArc, slash);
  exhaustGroup.add(battery3D, moonGroup);

  // 8. Beat 8: Warm Glowing 3D Heart + Expanding Golden Floor Ripples (49.0–58.0s)
  const glowingHeart = new THREE.Group();
  const heartMesh = new THREE.Mesh(
    createHeartGeo(),
    toonMat(0xff8c5a, { emissive: 0xff9f38, emissiveIntensity: 0.72 })
  );
  const heartHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    neonMat(AMBER, 0.22)
  );
  heartHalo.userData.noOutline = true;
  glowingHeart.add(heartMesh, heartHalo);
  addOutline(heartMesh, 0.01);

  const goldenRipples = new THREE.Group();
  const rippleRings = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 8, 42), neonMat(AMBER, 0.75));
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.025;
    goldenRipples.add(r);
    rippleRings.push(r);
  }

  return {
    warningTriangle,
    forceField,
    haBubbles,
    staircase,
    joyDial,
    needlePivot,
    chestEmpty,
    redNerves,
    nerveLines,
    killSwitch,
    leverPivot,
    neonShield,
    weightBlock,
    scaleGroup,
    beamPivot,
    limbicCore,
    brickWallGroup,
    arrowsGroup,
    redArrows,
    cageGroup,
    padlock,
    techGroup,
    logicGear,
    exhaustGroup,
    batLowBar,
    glowingHeart,
    goldenRipples,
    rippleRings,
  };
}
