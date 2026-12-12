import * as THREE from 'three';
import {
  resetPose,
  setExpression,
  applyBreathing,
  poseClimb,
  clamp01,
  remap,
  lerp,
  easeInOutCubic,
  easeOutCubic,
  easeOutBack,
} from './character.js';

const camLook = new THREE.Vector3();

const AMBER = 0xffcf70;
const RED = 0xff4b4b;

/**
 * Deterministic 58-second (1740-frame @ 30fps) Spotlight Toon + Neon HUD timeline.
 */
export function applyTimeline(ctx, rawT) {
  const t = Math.max(0, Math.min(58.0, Number(rawT) || 0));
  const { camera, stage, hero, props, propDock } = ctx;

  // Hide all focal props and reset character pose deterministically
  const hideList = [
    props.warningTriangle,
    props.forceField,
    props.staircase,
    props.joyDial,
    props.chestEmpty,
    props.redNerves,
    props.killSwitch,
    props.neonShield,
    props.weightBlock,
    props.scaleGroup,
    props.brickWallGroup,
    props.arrowsGroup,
    props.cageGroup,
    props.techGroup,
    props.exhaustGroup,
    props.glowingHeart,
    props.goldenRipples,
  ];
  for (const p of hideList) {
    if (p.parent !== propDock) propDock.add(p);
    p.visible = false;
    p.position.set(0, 0, 0);
    p.rotation.set(0, 0, 0);
    p.scale.setScalar(1);
  }

  hero.root.visible = true;
  resetPose(hero);
  stage.focusOn(0, 1.0, 0, AMBER, 0.055);

  // =========================================================================
  // BEAT 1 (0.0s – 7.0s): Spotlight Standing — Gold ECG -> Red Warning -> Blank Flatline
  // =========================================================================
  if (t < 7.0) {
    const isBlank = t >= 4.2;
    setExpression(hero, isBlank ? 'blank' : 'exhausted');
    applyBreathing(hero, t, isBlank ? 0.35 : 0.9);

    stage.focusOn(0, 1.0, 0, t >= 3.2 && t < 5.0 ? RED : AMBER, 0.06);

    // Flashing red 3D warning triangle beside character's head (2.2 -> 5.2s)
    if (t >= 2.2 && t <= 5.2) {
      const flash = Math.sin(t * 16.0) > -0.35;
      props.warningTriangle.visible = flash;
      props.warningTriangle.position.set(0.42, 1.66, 0.05);
      props.warningTriangle.scale.setScalar(easeOutBack(remap(t, 2.2, 2.6)) * 0.85);
    }

    const zP = easeInOutCubic(remap(t, 0.0, 7.0));
    camera.fov = lerp(52, 42, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.18, 0.0, zP), lerp(1.48, 1.44, zP), lerp(3.05, 2.05, zP));
    camLook.set(0, lerp(1.18, 1.38, zP), 0);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // BEAT 2 (7.0s – 11.0s): ANHEDONIA — Forced Smile Inside Circular Force-Field + "ha" Bubbles
  // =========================================================================
  else if (t < 11.0) {
    setExpression(hero, 'forcedSmile');
    applyBreathing(hero, t, 0.8);
    hero.head.rotation.z = Math.sin((t - 7.0) * 3.5) * 0.05;

    props.forceField.visible = true;
    const pop = easeOutBack(remap(t, 7.0, 7.55), 1.3);
    props.forceField.scale.setScalar(Math.max(0.01, pop));

    // 6 glowing "ha" bubbles bouncing radially off the circular force-field perimeter
    props.haBubbles.forEach((b, idx) => {
      const cycle = ((t - 7.0) * 0.9 + idx / 6) % 1;
      const ang = (idx / 6) * Math.PI * 2 + 0.35;
      const dist = cycle < 0.45 ? lerp(1.45, 0.78, cycle / 0.45) : lerp(0.78, 1.35, (cycle - 0.45) / 0.55);
      const y = 0.72 + (idx % 3) * 0.36 + Math.sin(cycle * Math.PI) * 0.14;
      b.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist * 0.55);
      b.scale.setScalar(0.75 + Math.sin(cycle * Math.PI) * 0.25);
    });

    const pP = easeInOutCubic(remap(t, 7.0, 11.0));
    camera.fov = lerp(52, 44, pP);
    camera.updateProjectionMatrix();
    camera.position.set(0, 1.46, lerp(2.95, 2.25, pP));
    camLook.set(0, 1.24, 0);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // BEAT 3 (11.0s – 18.0s): Illuminated Stairs + JOY Dial at 0 -> Chest X-Ray EMPTY
  // =========================================================================
  else if (t < 18.0) {
    props.staircase.visible = true;
    props.staircase.position.set(-0.9, 0, 0);

    const climbP = easeInOutCubic(remap(t, 11.0, 14.8));
    const stepIdx = climbP * 4.0;
    const hx = -0.9 + stepIdx * 0.44;
    const hy = 0.24 * (Math.floor(stepIdx) + 1) + (stepIdx % 1) * 0.24;

    hero.root.position.set(hx, Math.min(1.2, hy), 0);
    hero.root.rotation.y = t < 15.0 ? Math.PI / 2 : lerp(Math.PI / 2, 0, easeInOutCubic(remap(t, 15.0, 15.8)));
    if (climbP < 0.98) poseClimb(hero, (t - 11.0) * 6.5);
    setExpression(hero, 'blank');
    stage.focusOn(hx, hy + 0.8, 0, AMBER, 0.05);

    if (t < 15.2) {
      // Side tracking shot up illuminated stairs + JOY 0-10 dial stuck trembling at 0
      props.joyDial.visible = true;
      props.joyDial.position.set(hx - 0.15, hy + 2.02, 0.12);
      props.joyDial.scale.setScalar(easeOutBack(remap(t, 11.4, 12.0)) * 0.82);
      // Needle points straight to 0 (bottom-left ~ +2.15 rad) trembling slightly
      props.needlePivot.rotation.z = 2.15 + Math.sin(t * 28.0) * 0.055;

      camera.fov = 52;
      camera.updateProjectionMatrix();
      camera.position.set(hx + 0.15, hy + 1.55, 3.25);
      camLook.set(hx + 0.15, hy + 1.25, 0);
      camera.lookAt(camLook);
    } else {
      // Zoom-in directly to glowing chest X-ray outline labeled EMPTY!
      const zP = easeInOutCubic(remap(t, 15.2, 18.0));
      props.chestEmpty.visible = true;
      props.chestEmpty.position.set(hx, hy + 1.12, 0.26);
      props.chestEmpty.scale.setScalar(easeOutBack(remap(t, 15.4, 16.0)) * 0.95);

      camera.fov = lerp(48, 38, zP);
      camera.updateProjectionMatrix();
      camera.position.set(hx, hy + 1.22, lerp(2.35, 1.55, zP));
      camLook.set(hx, hy + 1.10, 0.10);
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // BEAT 4 (18.0s – 25.0s): Red Electric Nerves (OVERLOADED) -> Whip-Cut to EMOTIONS ON/OFF
  // =========================================================================
  else if (t < 25.0) {
    if (t < 21.2) {
      stage.focusOn(0, 1.1, 0, RED, 0.085);
      setExpression(hero, 'strain');
      hero.head.rotation.x = 0.08;
      hero.armL.shoulder.rotation.set(-0.9, 0.3, 0.4);
      hero.armR.shoulder.rotation.set(-0.9, -0.3, -0.4);

      props.redNerves.visible = true;
      props.nerveLines.forEach((n, idx) => {
        const s = 0.92 + Math.sin(t * 22.0 + idx) * 0.14;
        n.scale.setScalar(s);
      });

      const zP = easeInOutCubic(remap(t, 18.0, 21.2));
      camera.fov = lerp(52, 42, zP);
      camera.updateProjectionMatrix();
      camera.position.set(0, 1.48, lerp(2.75, 1.98, zP));
      camLook.set(0, 1.38, 0);
      camera.lookAt(camLook);
    } else {
      // Whip-cut to giant glowing EMOTIONS ON/OFF lever + neon shield locking in!
      stage.focusOn(0, 1.2, 0, t >= 22.7 ? RED : AMBER, 0.065);
      hero.root.position.set(-0.56, 0, -0.15);
      hero.root.rotation.y = 0.45;
      setExpression(hero, 'blank');

      const flipP = easeOutBack(remap(t, 22.0, 22.85), 1.3);
      hero.armR.shoulder.rotation.set(lerp(-1.45, -0.82, flipP), -0.35, -0.2);
      hero.armR.elbow.rotation.set(-0.45, 0, 0);

      props.killSwitch.visible = true;
      props.killSwitch.position.set(0.28, 0, -0.15);
      props.killSwitch.rotation.y = -0.18;
      props.leverPivot.rotation.x = lerp(-0.68, 0.68, flipP);

      if (t >= 23.0) {
        const shP = easeOutBack(remap(t, 23.0, 23.7), 1.4);
        props.neonShield.visible = true;
        props.neonShield.position.set(-0.56, 1.18, 0.25);
        props.neonShield.scale.setScalar(Math.max(0.01, shP * 0.85));
        props.neonShield.rotation.z = (t - 23.0) * 0.45;
      }

      const whip = easeOutCubic(remap(t, 21.2, 21.6));
      const zP = easeInOutCubic(remap(t, 21.6, 25.0));
      camera.fov = lerp(54, 48, zP);
      camera.updateProjectionMatrix();
      camera.position.set(lerp(1.4, -0.08, whip), 1.46, lerp(3.25, 2.85, zP));
      camLook.set(lerp(0.8, -0.05, whip), 1.32, -0.15);
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // BEAT 5 (25.0s – 33.0s): Hunched Under WEIGHT Block -> Brain Limbic & NOTHING vs EVERYTHING
  // =========================================================================
  else if (t < 33.0) {
    if (t < 29.0) {
      // Orbiting push-in on character hunched heavily under textured WEIGHT block
      setExpression(hero, 'strain');
      hero.hips.position.y = 0.66;
      hero.spine.rotation.x = 0.48;
      hero.legL.hip.rotation.x = -0.55;
      hero.legL.knee.rotation.x = 0.95;
      hero.legR.hip.rotation.x = -0.45;
      hero.legR.knee.rotation.x = 0.85;
      hero.armL.shoulder.rotation.set(-2.2, 0.2, 0.35);
      hero.armL.elbow.rotation.set(-1.1, 0, 0);
      hero.armR.shoulder.rotation.set(-2.2, -0.2, -0.35);
      hero.armR.elbow.rotation.set(-1.1, 0, 0);

      props.weightBlock.visible = true;
      props.weightBlock.position.set(0, 1.54 + Math.sin(t * 9.0) * 0.012, 0.04);

      const orb = easeInOutCubic(remap(t, 25.0, 29.0));
      const ang = lerp(-0.45, 0.42, orb);
      const rad = lerp(2.85, 2.25, orb);
      camera.fov = lerp(52, 46, orb);
      camera.updateProjectionMatrix();
      camera.position.set(Math.sin(ang) * rad, lerp(1.52, 1.42, orb), Math.cos(ang) * rad);
      camLook.set(0, 1.18, 0);
      camera.lookAt(camLook);
    } else {
      // Cut to glowing Brain Limbic Outline + NOTHING vs EVERYTHING balance scale
      hero.root.visible = false;
      props.scaleGroup.visible = true;
      props.scaleGroup.position.set(0, 0.28, 0);

      const tipP = easeInOutCubic(remap(t, 29.4, 31.8));
      props.beamPivot.rotation.z = lerp(0.18, 0.34, tipP); // Tips down heavily on NOTHING side!
      props.limbicCore.scale.setScalar(1.0 + Math.sin(t * 7.5) * 0.16);

      const zP = easeInOutCubic(remap(t, 29.0, 33.0));
      camera.fov = lerp(54, 48, zP);
      camera.updateProjectionMatrix();
      camera.position.set(0, 1.48, lerp(3.25, 2.85, zP));
      camLook.set(0, 1.32, 0);
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // BEAT 6 (33.0s – 38.5s): Brick Wall Rises Deflecting Red Arrows -> Glowing Cage + Padlock
  // =========================================================================
  else if (t < 38.5) {
    setExpression(hero, 'blank');
    applyBreathing(hero, t, 0.6);

    // Brick wall rises out of the floor (33.0 -> 34.4s)
    const wallRise = easeOutCubic(remap(t, 33.0, 34.4));
    props.brickWallGroup.visible = true;
    props.brickWallGroup.position.y = lerp(-1.45, 0.0, wallRise);

    // Red arrows fly in and bounce off the outer brick wall (33.6 -> 36.2s)
    if (t >= 33.6 && t < 36.4) {
      props.arrowsGroup.visible = true;
      props.redArrows.forEach((a, idx) => {
        const c = ((t - 33.6) * 1.1 + idx * 0.25) % 1;
        const side = idx % 2 === 0 ? -1 : 1;
        const hitX = side * 0.92;
        const x = c < 0.5 ? lerp(side * 2.1, hitX, c / 0.5) : lerp(hitX, side * 1.7, (c - 0.5) / 0.5);
        const y = 0.72 + (idx % 2) * 0.38 - (c > 0.5 ? (c - 0.5) * 0.5 : 0);
        a.position.set(x, y, 0.25);
        a.rotation.z = side > 0 ? Math.PI : 0;
        if (c > 0.5) a.rotation.z += side * (c - 0.5) * 1.8;
      });
    }

    // Wall transforms into glowing red cage + red padlock snapping on top (35.8 -> 38.5s)
    if (t >= 35.8) {
      stage.focusOn(0, 1.1, 0, RED, 0.075);
      const cageRise = easeOutBack(remap(t, 35.8, 36.8), 1.2);
      props.cageGroup.visible = true;
      props.cageGroup.scale.set(1, Math.max(0.01, cageRise), 1);
      const lockPop = easeOutBack(remap(t, 36.6, 37.3), 1.5);
      props.padlock.scale.setScalar(Math.max(0.01, lockPop));
    }

    // Slow pull-back + slight tilt up
    const pb = easeInOutCubic(remap(t, 33.0, 38.5));
    camera.fov = lerp(50, 54, pb);
    camera.updateProjectionMatrix();
    camera.position.set(0, lerp(1.38, 1.24, pb), lerp(2.55, 3.45, pb));
    camLook.set(0, lerp(1.18, 1.46, pb), 0);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // BEAT 7 (38.5s – 49.0s): Unplugged Cable & Logic Gear -> Slumping + Low Battery & Moon
  // =========================================================================
  else if (t < 49.0) {
    if (t < 43.8) {
      // Zoom-in on unplugged glowing cable & spinning logic gear
      hero.root.position.set(0, 0, -0.55);
      setExpression(hero, 'blank');

      props.techGroup.visible = true;
      props.techGroup.position.set(0, 0.05, 0.25);
      props.logicGear.rotation.z = -(t - 38.5) * 1.4;

      const zP = easeInOutCubic(remap(t, 38.5, 43.8));
      camera.fov = lerp(52, 44, zP);
      camera.updateProjectionMatrix();
      camera.position.set(0, 1.52, lerp(2.75, 2.05, zP));
      camLook.set(0, 1.48, 0.15);
      camera.lookAt(camLook);
    } else {
      // Pan to character slumping beside flashing red low-battery & crossed-out crescent moon
      stage.focusOn(0, 0.85, 0, RED, 0.065);
      setExpression(hero, 'exhausted');
      hero.hips.position.y = 0.56;
      hero.spine.rotation.x = 0.34;
      hero.head.rotation.x = 0.24;
      hero.legL.hip.rotation.x = -1.25;
      hero.legL.knee.rotation.x = 1.45;
      hero.legR.hip.rotation.x = -1.15;
      hero.legR.knee.rotation.x = 1.35;
      hero.armL.shoulder.rotation.set(-0.35, 0, 0.22);
      hero.armR.shoulder.rotation.set(-0.35, 0, -0.22);

      props.exhaustGroup.visible = true;
      props.exhaustGroup.position.set(0, -0.14, 0.05);
      props.batLowBar.visible = Math.sin(t * 14.0) > -0.2;

      const panP = easeInOutCubic(remap(t, 43.8, 49.0));
      camera.fov = lerp(54, 48, panP);
      camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.35, 0.08, panP), lerp(1.38, 1.28, panP), lerp(3.05, 2.68, panP));
      camLook.set(0, 1.12, 0);
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // BEAT 8 (49.0s – 58.0s): Warm Glowing 3D Heart + Lowering Brick Wall + Golden Ripples
  // =========================================================================
  else {
    stage.focusOn(0, 1.1, 0, AMBER, 0.085);
    setExpression(hero, 'calmWarm');
    applyBreathing(hero, t, 1.0);

    // Character gently cradles the warm glowing 3D heart in both hands!
    hero.armL.shoulder.rotation.set(-0.92, 0.34, 0.16);
    hero.armL.elbow.rotation.set(-0.82, 0, -0.25);
    hero.armR.shoulder.rotation.set(-0.92, -0.34, -0.16);
    hero.armR.elbow.rotation.set(-0.82, 0, 0.25);

    hero.armR.handSlot.add(props.glowingHeart);
    props.glowingHeart.visible = true;
    props.glowingHeart.position.set(-0.14, 0.04, 0.10);
    // Counter-rotate shoulder + elbow pitch so the sculpted 3D heart stands upright facing the camera!
    props.glowingHeart.rotation.set(1.68, 0.18, 0);
    const beat = 1.0 + Math.pow(Math.max(0, Math.sin(t * 4.2)), 4) * 0.16;
    props.glowingHeart.scale.setScalar(beat);

    // Brick wall lowers smoothly back down into the floor!
    const wallLower = easeInOutCubic(remap(t, 49.5, 54.5));
    props.brickWallGroup.visible = wallLower < 0.99;
    props.brickWallGroup.position.y = lerp(-0.15, -1.55, wallLower);

    // Expanding warm golden ripples radiating outward across the floor
    props.goldenRipples.visible = true;
    props.rippleRings.forEach((r, idx) => {
      const p = ((t - 49.0) * 0.38 + idx * 0.25) % 1;
      const s = 0.5 + p * 4.8;
      r.scale.setScalar(s);
      r.material.opacity = (1.0 - p) * 0.72;
    });

    const zP = easeInOutCubic(remap(t, 49.0, 58.0));
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(0, lerp(1.52, 1.42, zP), lerp(2.95, 2.08, zP));
    camLook.set(0, lerp(1.18, 1.24, zP), 0);
    camera.lookAt(camLook);
  }
}
