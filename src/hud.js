import { clamp01, remap, easeOutBack } from './character.js';

const AMBER = '#ffcf70';
const RED = '#ff4b4b';
const WHITE = '#ffffff';

/**
 * Large bold uppercase 1–2 word lower-third captions (WHITE default, RED or GOLD on emotional keywords)
 * synced deterministically across the 58-second voiceover.
 */
const CAPTIONS = [
  // 0.0s – 7.0s
  { s: 0.1, e: 1.0, text: 'THE MOST', col: WHITE },
  { s: 1.0, e: 2.0, text: 'DANGEROUS', col: RED },
  { s: 2.0, e: 3.1, text: 'SYMPTOM', col: WHITE },
  { s: 3.1, e: 4.1, text: "ISN'T SADNESS", col: AMBER },
  { s: 4.1, e: 5.5, text: 'STOP FEELING', col: RED },
  { s: 5.5, e: 6.95, text: 'ANYTHING', col: WHITE },

  // 7.0s – 11.0s
  { s: 7.0, e: 8.5, text: 'ANHEDONIA', col: AMBER },
  { s: 8.5, e: 9.6, text: 'YOU LAUGH', col: WHITE },
  { s: 9.6, e: 10.95, text: "DOESN'T REACH", col: RED },

  // 11.0s – 18.0s
  { s: 11.0, e: 12.6, text: 'ACHIEVE GOALS', col: AMBER },
  { s: 12.6, e: 14.1, text: 'UNMOVED', col: WHITE },
  { s: 14.1, e: 15.6, text: 'SHOULD FEEL', col: WHITE },
  { s: 15.6, e: 16.7, text: 'HAPPY', col: AMBER },
  { s: 16.7, e: 17.95, text: 'JUST BLANK', col: RED },

  // 18.0s – 25.0s
  { s: 18.0, e: 19.8, text: 'OVERLOADED', col: RED },
  { s: 19.8, e: 21.3, text: 'NERVOUS SYSTEM', col: WHITE },
  { s: 21.3, e: 23.1, text: 'KILL SWITCH', col: RED },
  { s: 23.1, e: 24.95, text: 'SELF-PROTECTION', col: AMBER },

  // 25.0s – 33.0s
  { s: 25.0, e: 26.8, text: 'TOO HEAVY', col: RED },
  { s: 26.8, e: 28.4, text: 'TOO LONG', col: WHITE },
  { s: 28.4, e: 30.1, text: 'FEELING NOTHING', col: AMBER },
  { s: 30.1, e: 31.4, text: 'IS SAFER', col: WHITE },
  { s: 31.4, e: 32.95, text: 'EVERYTHING', col: RED },

  // 33.0s – 38.5s
  { s: 33.0, e: 34.7, text: 'INVISIBLE WALL', col: AMBER },
  { s: 34.7, e: 36.2, text: 'KEEP PAIN OUT', col: RED },
  { s: 36.2, e: 38.45, text: 'TRAPPING YOU', col: RED },

  // 38.5s – 49.0s
  { s: 38.5, e: 40.3, text: 'REAL DANGER', col: RED },
  { s: 40.3, e: 41.9, text: "YOU'RE NUMB", col: RED },
  { s: 41.9, e: 43.7, text: 'MORE LOGICAL', col: AMBER },
  { s: 43.7, e: 45.2, text: 'DETACHED', col: WHITE },
  { s: 45.2, e: 47.0, text: 'EXHAUSTED', col: RED },
  { s: 47.0, e: 48.95, text: 'SLEEP CANNOT FIX', col: AMBER },

  // 49.0s – 58.0s
  { s: 49.0, e: 50.8, text: 'HEALING', col: AMBER },
  { s: 50.8, e: 52.4, text: 'NOT FORCING JOY', col: WHITE },
  { s: 52.4, e: 54.4, text: 'GUARD DOWN', col: AMBER },
  { s: 54.4, e: 56.1, text: 'SLOWLY', col: AMBER },
  { s: 56.1, e: 58.0, text: 'NO EXPECTATIONS', col: WHITE },
];

/**
 * Draws a crisp glowing neon ECG heartbeat wave (active pulse -> flatline -> healing return).
 */
function drawECG(ctx, t, mode = 'pulse', color = AMBER, yBase = 265, opacity = 1.0) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;

  const x0 = 110;
  const x1 = 970;
  const width = x1 - x0;

  // Flatline progress when transitioning in Beat 1 (4.0 -> 5.4s) or returning in Beat 8 (50.0 -> 55.5s)
  let amp = 1.0;
  if (mode === 'flatline') amp = 0.0;
  else if (mode === 'dying') amp = 1.0 - clamp01((t - 3.6) / 1.4);
  else if (mode === 'returning') amp = clamp01((t - 50.2) / 3.2);

  ctx.beginPath();
  const samples = 140;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = x0 + u * width;
    const phase = (u * 3.0 - t * 1.15) % 1;
    const p = phase < 0 ? phase + 1 : phase;

    let spike = 0;
    if (p > 0.38 && p < 0.44) spike = -22 * Math.sin(((p - 0.38) / 0.06) * Math.PI);
    else if (p >= 0.46 && p < 0.50) spike = 28 * Math.sin(((p - 0.46) / 0.04) * Math.PI);
    else if (p >= 0.50 && p < 0.56) spike = -108 * Math.sin(((p - 0.50) / 0.06) * Math.PI);
    else if (p >= 0.56 && p < 0.61) spike = 44 * Math.sin(((p - 0.56) / 0.05) * Math.PI);
    else if (p >= 0.66 && p < 0.76) spike = -24 * Math.sin(((p - 0.66) / 0.10) * Math.PI);

    const y = yBase + spike * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Glowing scan dot at right tip
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x1, yBase, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderNeonHUD(ctx, t) {
  ctx.clearRect(0, 0, 1080, 1920);

  // Subtle dark vignette at top & bottom for theatrical spotlight contrast
  const topGrad = ctx.createLinearGradient(0, 0, 0, 220);
  topGrad.addColorStop(0, 'rgba(17, 14, 12, 0.72)');
  topGrad.addColorStop(1, 'rgba(17, 14, 12, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1080, 220);

  // 1. Overhead Neon ECG Heartbeat (Beat 1: 0–7s pulses then flatlines | Beat 8: 49.5–58s returns!)
  if (t < 7.0) {
    const isRed = t >= 3.4;
    const mode = t < 3.6 ? 'pulse' : t < 5.0 ? 'dying' : 'flatline';
    drawECG(ctx, t, mode, isRed ? RED : AMBER, 255, 1.0);
  } else if (t >= 49.5) {
    const fade = clamp01((t - 49.5) / 0.8);
    drawECG(ctx, t, 'returning', AMBER, 255, fade);
  }

  // 2. Bold ANHEDONIA Neon Title (Beat 2: 7.0–11.0s)
  if (t >= 7.0 && t < 11.0) {
    const pop = easeOutBack(remap(t, 7.0, 7.45), 1.6);
    ctx.save();
    ctx.translate(540, 255);
    ctx.scale(pop, pop);
    ctx.font = '900 104px "Arial Black", "Liberation Sans", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = AMBER;
    ctx.shadowBlur = 28;
    ctx.fillStyle = AMBER;
    ctx.fillText('ANHEDONIA', 0, 0);

    // Thin neon underline bar
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-310, 68);
    ctx.lineTo(310, 68);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Large Bold Uppercase 1–2 Word Lower-Third Captions (y = 1585)
  const cap = CAPTIONS.find((c) => t >= c.s && t < c.e);
  if (cap) {
    const pop = easeOutBack(clamp01((t - cap.s) / 0.14), 1.4);
    ctx.save();
    ctx.translate(540, 1585);
    ctx.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);

    ctx.font = '900 84px "Arial Black", "Liberation Sans", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    // Crisp black backing stroke + subtle neon glow on RED/GOLD keywords
    ctx.strokeStyle = '#090706';
    ctx.lineWidth = 18;
    ctx.strokeText(cap.text, 0, 0, 960);

    if (cap.col !== WHITE) {
      ctx.shadowColor = cap.col;
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = cap.col;
    ctx.fillText(cap.text, 0, 0, 960);
    ctx.restore();
  }
}
