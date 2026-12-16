/**
 * Procedural Canvas2D scene painter for Aurora Observatory.
 * Draws the snowy alpine observatory village in six depth layers with
 * warm-light vs cool-snow contrast. Both left and right panels use the exact
 * same routine; only the active level's difference flags vary on the right panel.
 */

import { PANEL_HEIGHT, PANEL_WIDTH } from './levels.js';

/** Deterministic pseudo-random generator for stars, snow texture, and trees. */
function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build deterministic star coordinates once per module load. */
const STARS = (() => {
  const rand = mulberry32(20261216);
  const out = [];
  for (let i = 0; i < 115; i += 1) {
    out.push({
      x: 10 + rand() * (PANEL_WIDTH - 20),
      y: 8 + rand() * 195,
      r: 0.65 + rand() * 1.55,
      phase: rand() * Math.PI * 2,
      sparkle: i < 11,
      tint: i % 5 === 0 ? '#ffe9c4' : i % 7 === 0 ? '#bfe6ff' : '#ffffff',
    });
  }
  return out;
})();

/** Snowfall flakes for subtle winter atmosphere. */
const SNOWFLAKES = (() => {
  const rand = mulberry32(99173);
  const out = [];
  for (let i = 0; i < 42; i += 1) {
    out.push({
      x: rand() * PANEL_WIDTH,
      y: rand() * PANEL_HEIGHT,
      r: 0.9 + rand() * 1.4,
      alpha: 0.25 + rand() * 0.45,
      drift: (rand() - 0.5) * 14,
      speed: 8 + rand() * 14,
    });
  }
  return out;
})();

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSkyAndStars(ctx, palette, animTime, fullMoon) {
  const sky = ctx.createLinearGradient(0, 0, 0, 310);
  sky.addColorStop(0.0, palette.skyStops[0]);
  sky.addColorStop(0.28, palette.skyStops[1]);
  sky.addColorStop(0.58, palette.skyStops[2]);
  sky.addColorStop(0.84, palette.skyStops[3]);
  sky.addColorStop(1.0, palette.skyStops[4]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_WIDTH, 320);

  // Subtle diagonal Milky Way glow band.
  ctx.save();
  ctx.translate(220, 95);
  ctx.rotate(-0.34);
  const nebula = ctx.createLinearGradient(0, -48, 0, 48);
  nebula.addColorStop(0, 'rgba(255,255,255,0)');
  nebula.addColorStop(0.5, palette.nebulaColor);
  nebula.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(-340, -48, 760, 96);
  ctx.restore();

  // Twinkling stars.
  for (let i = 0; i < STARS.length; i += 1) {
    const s = STARS[i];
    const twinkle = 0.65 + 0.35 * Math.sin(animTime * 1.4 + s.phase);
    const alpha = palette.starAlpha * twinkle;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.sparkle) {
      ctx.strokeStyle = s.tint;
      ctx.lineWidth = 0.9;
      const arm = s.r * 3.1;
      ctx.beginPath();
      ctx.moveTo(s.x - arm, s.y);
      ctx.lineTo(s.x + arm, s.y);
      ctx.moveTo(s.x, s.y - arm);
      ctx.lineTo(s.x, s.y + arm);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Moon at upper right (516, 74).
  const mx = 516;
  const my = 74;
  const mr = 21;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.4);
  halo.addColorStop(0, palette.moonGlow);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = palette.moonColor;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();

  if (fullMoon) {
    // Full moon subtle maria craters.
    ctx.fillStyle = 'rgba(130, 148, 178, 0.22)';
    ctx.beginPath();
    ctx.arc(mx - 6, my - 4, 5.5, 0, Math.PI * 2);
    ctx.arc(mx + 6, my + 5, 4.2, 0, Math.PI * 2);
    ctx.arc(mx + 2, my - 9, 3.0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crescent shadow carved with sky tone.
    ctx.fillStyle = palette.skyStops[1];
    ctx.beginPath();
    ctx.arc(mx + 8, my - 4, mr * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAuroraCurtains(ctx, palette, animTime) {
  for (let b = 0; b < palette.auroraBands.length; b += 1) {
    const band = palette.auroraBands[b];
    const ribbonHeight = 76;
    ctx.save();
    ctx.beginPath();
    const steps = 28;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = -10 + t * (PANEL_WIDTH + 20);
      const wave =
        Math.sin(t * Math.PI * 2.2 + band.phase + animTime * 0.28) * band.amp +
        Math.cos(t * Math.PI * 4.1 - band.phase * 0.7) * (band.amp * 0.32);
      const y = band.y + wave - t * 22;
      pts.push({ x, y });
    }

    ctx.moveTo(pts[0].x, pts[0].y - ribbonHeight);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y - ribbonHeight);
    }
    for (let i = pts.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(pts[i].x, pts[i].y + 18);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, band.y - ribbonHeight, 0, band.y + 24);
    grad.addColorStop(0.0, band.top);
    grad.addColorStop(0.54, band.mid);
    grad.addColorStop(0.84, band.low);
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Luminous lower aurora edge core.
    ctx.strokeStyle = band.mid;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y + 8);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y + 8);
    }
    ctx.stroke();

    // Vertical luminous shimmer shafts along the aurora curtain.
    ctx.lineWidth = 1.8;
    for (let i = 2; i < pts.length - 1; i += 2) {
      const p = pts[i];
      ctx.globalAlpha = 0.24 + 0.16 * Math.sin(i * 1.1 + animTime);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 10);
      ctx.lineTo(p.x + 5, p.y - ribbonHeight * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMountainRanges(ctx, palette) {
  // Far jagged alpine range with lit vs shaded mountain facets.
  const farPeaks = [
    { x0: -20, px: 68, py: 156, x1: 168, base: 278 },
    { x0: 112, px: 222, py: 128, x1: 342, base: 282 },
    { x0: 266, px: 372, py: 148, x1: 472, base: 280 },
    { x0: 410, px: 536, py: 122, x1: 635, base: 286 },
  ];
  for (const m of farPeaks) {
    // Shaded left face.
    ctx.fillStyle = palette.farPeakShade;
    ctx.beginPath();
    ctx.moveTo(m.x0, m.base);
    ctx.lineTo(m.px, m.py);
    ctx.lineTo(m.px + 12, m.base);
    ctx.closePath();
    ctx.fill();

    // Moonlit right face.
    ctx.fillStyle = palette.farPeakLit;
    ctx.beginPath();
    ctx.moveTo(m.px, m.py);
    ctx.lineTo(m.x1, m.base);
    ctx.lineTo(m.px + 10, m.base);
    ctx.closePath();
    ctx.fill();

    // Crisp snow cap highlight.
    ctx.fillStyle = palette.snowMid;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(m.px, m.py);
    ctx.lineTo(m.px + 34, m.py + 44);
    ctx.lineTo(m.px + 10, m.py + 36);
    ctx.lineTo(m.px - 22, m.py + 46);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Mid-ground sweeping ridge silhouette (left valley dipping into right observatory peak).
  ctx.fillStyle = palette.midRidgeShade;
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(0, 224);
  ctx.quadraticCurveTo(95, 200, 185, 232);
  ctx.quadraticCurveTo(278, 260, 354, 236);
  ctx.quadraticCurveTo(445, 198, 535, 214);
  ctx.lineTo(PANEL_WIDTH, 226);
  ctx.lineTo(PANEL_WIDTH, 325);
  ctx.lineTo(0, 325);
  ctx.closePath();
  ctx.fill();

  // Lit snowy shoulder on observatory hill (right side).
  ctx.fillStyle = palette.midRidgeLit;
  ctx.beginPath();
  ctx.moveTo(322, 292);
  ctx.quadraticCurveTo(426, 206, 518, 220);
  ctx.lineTo(PANEL_WIDTH, 240);
  ctx.lineTo(PANEL_WIDTH, 340);
  ctx.lineTo(310, 340);
  ctx.closePath();
  ctx.fill();
}

function drawSkiLift(ctx, flags) {
  // Cable from left ridge tower (44, 218) up to observatory ridge tower (302, 134).
  const x1 = 42;
  const y1 = 216;
  const x2 = 304;
  const y2 = 132;

  // Support towers.
  const drawTower = (tx, ty, h) => {
    ctx.strokeStyle = '#334866';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx - 6, ty + h);
    ctx.lineTo(tx, ty);
    ctx.lineTo(tx + 6, ty + h);
    ctx.moveTo(tx - 12, ty + 3);
    ctx.lineTo(tx + 12, ty + 3);
    ctx.stroke();
    ctx.fillStyle = '#89a7c7';
    ctx.beginPath();
    ctx.arc(tx - 10, ty + 3, 2.2, 0, Math.PI * 2);
    ctx.arc(tx + 10, ty + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawTower(x1, y1, 34);
  drawTower(x2, y2, 46);

  // Dual steel cables.
  ctx.strokeStyle = 'rgba(185, 212, 240, 0.62)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 2);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 8, x2, y2 + 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(155, 185, 218, 0.36)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 6);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 12, x2, y2 + 6);
  ctx.stroke();

  const cableY = (t) => {
    const mt = 1 - t;
    const cy = (y1 + y2) / 2 + 8;
    return mt * mt * (y1 + 2) + 2 * mt * t * cy + t * t * (y2 + 2);
  };

  const drawGondola = (t, bodyColor, roofColor) => {
    const gx = x1 + (x2 - x1) * t;
    const gy = cableY(t);
    // Hanger bar.
    ctx.strokeStyle = '#adc4de';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + 11);
    ctx.stroke();

    // Gondola cabin.
    drawRoundedRectPath(ctx, gx - 9, gy + 10, 18, 13, 3.5);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.strokeStyle = '#18263b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Snow-dusted roof cap.
    ctx.fillStyle = roofColor;
    ctx.fillRect(gx - 8, gy + 9.5, 16, 3);

    // Warm glowing cabin windows.
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(gx - 6, gy + 13.5, 5, 5);
    ctx.fillRect(gx + 1, gy + 13.5, 5, 5);
  };

  // Gondola 1 (lower left).
  drawGondola(0.14, '#3a88c8', '#dce9f9');
  // Gondola 2 (center-left at ~138, 194): Level 1 difference (crimson -> gold).
  const g2Color = flags.dusk_gondola ? '#f5c242' : '#d94848';
  drawGondola(0.366, g2Color, '#eef5ff');
  // Gondola 3 (upper at ~224, 162): Level 3 difference (present vs missing).
  if (!flags.dawn_gondola) {
    drawGondola(0.695, '#3cc6b5', '#eef5ff');
  }
}

function drawObservatory(ctx, palette, flags) {
  const cx = 458;
  const baseY = 236;

  // Organic snow-draped observatory summit mound curving down into the village hill.
  const moundGrad = ctx.createLinearGradient(0, 224, 0, 315);
  moundGrad.addColorStop(0, palette.snowBright);
  moundGrad.addColorStop(0.65, palette.snowMid);
  moundGrad.addColorStop(1, palette.snowDeep);
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.moveTo(340, 312);
  ctx.quadraticCurveTo(368, 254, 412, 238);
  ctx.quadraticCurveTo(460, 224, 524, 240);
  ctx.quadraticCurveTo(568, 256, 594, 312);
  ctx.closePath();
  ctx.fill();

  // Warm observatory glow wash on snow.
  const glow = ctx.createRadialGradient(cx, 228, 10, cx, 232, 95);
  glow.addColorStop(0, palette.windowHalo);
  glow.addColorStop(1, 'rgba(255, 198, 92, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, 232, 95, 0, Math.PI * 2);
  ctx.fill();

  // Side turret on right of dome (492, 174..242).
  ctx.fillStyle = '#405371';
  ctx.fillRect(480, 196, 24, 46);
  ctx.fillStyle = '#2b3a54';
  ctx.fillRect(494, 196, 10, 46);
  // Turret conical cap.
  ctx.fillStyle = palette.domeBody;
  ctx.beginPath();
  ctx.moveTo(476, 197);
  ctx.lineTo(492, 180);
  ctx.lineTo(508, 197);
  ctx.closePath();
  ctx.fill();
  // Turret glowing slit window.
  ctx.fillStyle = palette.windowGlow;
  ctx.fillRect(489, 208, 6, 12);

  // Turret flagpole & pennant at (492, 174): Level 2 difference (teal -> crimson).
  ctx.strokeStyle = '#c5d6ea';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(492, 181);
  ctx.lineTo(492, 162);
  ctx.stroke();
  ctx.fillStyle = flags.mid_pennant ? '#f2556b' : '#40e8d4';
  ctx.beginPath();
  ctx.moveTo(492, 163);
  ctx.lineTo(513, 168);
  ctx.lineTo(492, 174);
  ctx.closePath();
  ctx.fill();

  // Brass telescope protruding left-upward from dome slit (centered near 422, 162).
  // Level 1 difference: elevated angle + bright golden aperture collar.
  ctx.save();
  ctx.translate(446, 174);
  const angle = flags.dusk_telescope ? -2.38 : -2.74;
  ctx.rotate(angle);
  // Main tube.
  const brass = ctx.createLinearGradient(0, -6, 0, 6);
  brass.addColorStop(0, '#ffe39a');
  brass.addColorStop(0.5, '#c9943e');
  brass.addColorStop(1, '#6f4b18');
  ctx.fillStyle = brass;
  ctx.fillRect(0, -5, 42, 10);
  // Flared eyepiece / objective lens hood.
  ctx.fillStyle = flags.dusk_telescope ? '#ffdf6b' : '#b88538';
  ctx.fillRect(36, -7, 10, 14);
  // Blue lens glint.
  ctx.fillStyle = '#9fe8ff';
  ctx.fillRect(44, -5.5, 3, 11);
  ctx.restore();

  // Hemispherical copper/slate observatory dome.
  const domeGrad = ctx.createRadialGradient(cx - 16, 164, 6, cx, 184, 52);
  domeGrad.addColorStop(0, palette.domeHighlight);
  domeGrad.addColorStop(0.6, palette.domeBody);
  domeGrad.addColorStop(1, palette.domeShade);
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(cx, 194, 42, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Dome viewing shutter slit.
  ctx.fillStyle = '#111d2f';
  ctx.beginPath();
  ctx.moveTo(cx - 24, 194);
  ctx.quadraticCurveTo(cx - 18, 162, cx - 2, 153);
  ctx.lineTo(cx + 5, 155);
  ctx.quadraticCurveTo(cx - 9, 165, cx - 12, 194);
  ctx.closePath();
  ctx.fill();

  // Dome ribs.
  ctx.strokeStyle = 'rgba(210, 232, 248, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, 194, 42, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 12, 154);
  ctx.quadraticCurveTo(cx + 25, 170, cx + 26, 194);
  ctx.stroke();

  // Level 3 difference: ornate golden dome trim & summit star finial at (458, 144).
  if (!flags.dawn_dome_star) {
    ctx.strokeStyle = '#f8cf68';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 42, 191);
    ctx.lineTo(cx + 42, 191);
    ctx.stroke();

    // Summit finial spire + 4-point gold star.
    ctx.strokeStyle = '#ffd978';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, 152);
    ctx.lineTo(cx, 141);
    ctx.stroke();
    ctx.fillStyle = '#ffe285';
    ctx.beginPath();
    ctx.moveTo(cx, 134);
    ctx.lineTo(cx + 2.6, 140);
    ctx.lineTo(cx + 8, 142);
    ctx.lineTo(cx + 2.6, 144);
    ctx.lineTo(cx, 150);
    ctx.lineTo(cx - 2.6, 144);
    ctx.lineTo(cx - 8, 142);
    ctx.lineTo(cx - 2.6, 140);
    ctx.closePath();
    ctx.fill();
  }

  // Cylindrical stone tower base.
  const towerGrad = ctx.createLinearGradient(cx - 44, 0, cx + 44, 0);
  towerGrad.addColorStop(0, '#5a6e8d');
  towerGrad.addColorStop(0.55, '#435573');
  towerGrad.addColorStop(1, '#26344d');
  ctx.fillStyle = towerGrad;
  ctx.fillRect(cx - 44, 194, 88, 50);

  // Balcony cornice with snow ledge.
  ctx.fillStyle = '#293852';
  ctx.fillRect(cx - 50, 193, 100, 6);
  ctx.fillStyle = palette.snowBright;
  ctx.fillRect(cx - 50, 191, 100, 3);

  // Arched glowing observatory windows.
  const drawArchWindow = (wx, wy, ww, wh) => {
    ctx.fillStyle = '#222f47';
    ctx.beginPath();
    ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2 + 1.5, Math.PI, 0);
    ctx.lineTo(wx + ww + 1.5, wy + wh + 1.5);
    ctx.lineTo(wx - 1.5, wy + wh + 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.windowGlow;
    ctx.beginPath();
    ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.lineTo(wx, wy + wh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.windowBright;
    ctx.fillRect(wx + 2, wy + 5, ww - 4, wh - 9);
    ctx.strokeStyle = '#6c4921';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.55);
    ctx.lineTo(wx + ww, wy + wh * 0.55);
    ctx.stroke();
  };
  drawArchWindow(cx - 32, 207, 14, 22);
  drawArchWindow(cx - 7, 205, 14, 24);
  drawArchWindow(cx + 18, 207, 14, 22);

  // Snow drift at tower base.
  ctx.fillStyle = palette.snowBright;
  ctx.beginPath();
  ctx.moveTo(cx - 54, baseY + 10);
  ctx.quadraticCurveTo(cx, baseY + 2, cx + 58, baseY + 12);
  ctx.lineTo(cx + 62, baseY + 22);
  ctx.lineTo(cx - 58, baseY + 22);
  ctx.closePath();
  ctx.fill();
}

function drawViaductAndTrain(ctx, palette, flags) {
  const deckY = 272;
  const bridgeEnd = 264;

  // Stone viaduct deck and piers.
  ctx.fillStyle = palette.viaductStone;
  ctx.fillRect(0, deckY, bridgeEnd, 38);

  // Carve 5 stone arches using deep valley color.
  ctx.fillStyle = palette.midRidgeShade;
  for (let i = 0; i < 5; i += 1) {
    const ax = 16 + i * 50;
    ctx.beginPath();
    ctx.arc(ax + 16, deckY + 22, 16, Math.PI, 0);
    ctx.lineTo(ax + 32, deckY + 42);
    ctx.lineTo(ax, deckY + 42);
    ctx.closePath();
    ctx.fill();
  }

  // Snow-capped parapet rail along viaduct top.
  ctx.fillStyle = palette.snowBright;
  ctx.fillRect(0, deckY - 2, bridgeEnd, 3.5);
  ctx.fillStyle = palette.viaductShade;
  ctx.fillRect(0, deckY + 2, bridgeEnd, 2.5);

  // Train headlight beam (Level 3 difference: glowing beam vs off at 186, 264).
  if (!flags.dawn_headlight) {
    const beam = ctx.createLinearGradient(184, 263, 256, 263);
    beam.addColorStop(0, 'rgba(255, 236, 152, 0.72)');
    beam.addColorStop(0.55, 'rgba(255, 224, 130, 0.28)');
    beam.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(183, 261);
    ctx.lineTo(256, 249);
    ctx.lineTo(256, 274);
    ctx.lineTo(183, 266);
    ctx.closePath();
    ctx.fill();
  }

  // Helper for passenger car.
  const drawCar = (x, bodyColor) => {
    drawRoundedRectPath(ctx, x, 256, 36, 15, 2.5);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.fillStyle = '#e7f1fb';
    ctx.fillRect(x - 1, 254.5, 38, 2.5);
    // Warm lit passenger windows.
    ctx.fillStyle = palette.windowBright;
    for (let w = 0; w < 3; w += 1) {
      ctx.fillRect(x + 4 + w * 10.5, 259, 7, 6);
    }
    // Wheels.
    ctx.fillStyle = '#182234';
    ctx.beginPath();
    ctx.arc(x + 8, 271.5, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 28, 271.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };

  // Level 2 difference: extra red caboose car on left end of train (x: 24..60).
  if (flags.mid_train_car) {
    drawCar(26, '#c8414b');
    ctx.strokeStyle = '#1b2638';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(62, 266);
    ctx.lineTo(68, 266);
    ctx.stroke();
  }

  // Standard two passenger cars + locomotive.
  drawCar(68, '#2d5c88');
  drawCar(109, '#2d5c88');

  // Couplers.
  ctx.strokeStyle = '#1b2638';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(104, 266);
  ctx.lineTo(109, 266);
  ctx.moveTo(145, 266);
  ctx.lineTo(150, 266);
  ctx.stroke();

  // Vintage alpine locomotive (x: 150..184).
  drawRoundedRectPath(ctx, 150, 255, 34, 16, 3);
  ctx.fillStyle = '#b93b44';
  ctx.fill();
  ctx.fillStyle = '#24344c';
  ctx.fillRect(166, 256, 17, 14);
  ctx.fillStyle = '#e7f1fb';
  ctx.fillRect(149, 253.5, 20, 2.5);
  // Smokestack & tiny steam puffs.
  ctx.fillStyle = '#1d2738';
  ctx.fillRect(174, 249, 5, 7);
  ctx.fillStyle = 'rgba(235, 244, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(172, 244, 3.5, 0, Math.PI * 2);
  ctx.arc(165, 239, 4.5, 0, Math.PI * 2);
  ctx.arc(156, 235, 5.2, 0, Math.PI * 2);
  ctx.fill();
  // Cab window + headlight lamp.
  ctx.fillStyle = palette.windowBright;
  ctx.fillRect(154, 258.5, 8, 6);
  ctx.fillStyle = flags.dawn_headlight ? '#5d6b7d' : '#fff4a8';
  ctx.beginPath();
  ctx.arc(183, 263, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPineTree(ctx, x, baseY, scale, palette, darkBack = false) {
  const h = 58 * scale;
  const w = 28 * scale;
  // Trunk.
  ctx.fillStyle = '#332626';
  ctx.fillRect(x - 2.4 * scale, baseY - 8 * scale, 4.8 * scale, 9 * scale);

  // 3 snow-draped foliage tiers.
  const tiers = [
    { yOff: 0.12, width: 1.0, height: 0.44 },
    { yOff: 0.38, width: 0.8, height: 0.40 },
    { yOff: 0.64, width: 0.56, height: 0.38 },
  ];
  for (const tier of tiers) {
    const ty = baseY - h * tier.yOff;
    const th = h * tier.height;
    const tw = w * tier.width;

    ctx.fillStyle = darkBack ? palette.pineDark : palette.pineMid;
    ctx.beginPath();
    ctx.moveTo(x, ty - th);
    ctx.lineTo(x + tw * 0.54, ty);
    ctx.lineTo(x - tw * 0.54, ty);
    ctx.closePath();
    ctx.fill();

    // Snow cap on upper boughs.
    ctx.fillStyle = palette.pineSnow;
    ctx.globalAlpha = darkBack ? 0.62 : 0.88;
    ctx.beginPath();
    ctx.moveTo(x, ty - th);
    ctx.lineTo(x + tw * 0.34, ty - th * 0.36);
    ctx.quadraticCurveTo(x + tw * 0.10, ty - th * 0.48, x, ty - th * 0.34);
    ctx.quadraticCurveTo(x - tw * 0.14, ty - th * 0.46, x - tw * 0.34, ty - th * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawSnowOwl(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Perched body.
  ctx.fillStyle = '#eef5ff';
  ctx.beginPath();
  ctx.ellipse(0, 2, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing speckle.
  ctx.fillStyle = '#b9cce3';
  ctx.beginPath();
  ctx.ellipse(2.5, 4, 4.2, 7.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Round head.
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.arc(0, -8.5, 6.2, 0, Math.PI * 2);
  ctx.fill();
  // Bright amber owl eyes + beak.
  ctx.fillStyle = '#ffbe3b';
  ctx.beginPath();
  ctx.arc(-2.4, -9, 1.8, 0, Math.PI * 2);
  ctx.arc(2.4, -9, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141a26';
  ctx.beginPath();
  ctx.arc(-2.4, -9, 0.9, 0, Math.PI * 2);
  ctx.arc(2.4, -9, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d98a2b';
  ctx.beginPath();
  ctx.moveTo(0, -7.2);
  ctx.lineTo(-1.8, -5.2);
  ctx.lineTo(1.8, -5.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVillageTerraceAndCabins(ctx, palette, level, flags) {
  // Sweeping snowy village hillside blending seamlessly down to the lake shore.
  const hillGrad = ctx.createLinearGradient(0, 290, 0, PANEL_HEIGHT);
  hillGrad.addColorStop(0.0, palette.snowMid);
  hillGrad.addColorStop(0.24, palette.snowBright);
  hillGrad.addColorStop(0.56, palette.snowBright);
  hillGrad.addColorStop(0.84, palette.snowMid);
  hillGrad.addColorStop(1.0, palette.snowDeep);
  ctx.fillStyle = hillGrad;
  ctx.beginPath();
  ctx.moveTo(0, 302);
  ctx.quadraticCurveTo(160, 286, 330, 306);
  ctx.quadraticCurveTo(470, 286, PANEL_WIDTH, 300);
  ctx.lineTo(PANEL_WIDTH, PANEL_HEIGHT);
  ctx.lineTo(0, PANEL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Gentle rolling snowbank contour behind the village & above the frozen lake.
  ctx.fillStyle = palette.snowShadow;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.moveTo(0, 404);
  ctx.bezierCurveTo(130, 390, 240, 412, 360, 400);
  ctx.bezierCurveTo(460, 390, 540, 406, PANEL_WIDTH, 398);
  ctx.lineTo(PANEL_WIDTH, 426);
  ctx.bezierCurveTo(510, 434, 410, 418, 290, 424);
  ctx.bezierCurveTo(160, 430, 70, 418, 0, 428);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Winding snowy footpath from observatory down through village.
  ctx.fillStyle = palette.snowShadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.moveTo(445, 295);
  ctx.quadraticCurveTo(385, 342, 355, 392);
  ctx.quadraticCurveTo(338, 415, 315, 434);
  ctx.lineTo(356, 434);
  ctx.quadraticCurveTo(378, 405, 405, 355);
  ctx.quadraticCurveTo(445, 316, 476, 296);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Back pine forest treeline.
  const backTrees = [
    [22, 326, 0.92], [48, 318, 0.78], [162, 322, 0.85], [180, 316, 0.72],
    [328, 324, 0.90], [358, 316, 1.04], [392, 320, 0.84], [426, 318, 0.92],
    [456, 325, 0.78], [582, 332, 0.96],
  ];
  for (const [tx, ty, sc] of backTrees) {
    drawPineTree(ctx, tx, ty, sc, palette, true);
  }

  // Snowy owl perched in the tall pine at x=358 (Level 2 difference: lower vs higher bough).
  drawSnowOwl(ctx, 358, flags.mid_owl ? 260 : 288);

  // ---- CABIN 1: Left A-Frame Chalet (x: 48..154, y: 318..388) ----
  const drawLeftChalet = () => {
    // Stone chimney (x: 84..97, y: 306..328).
    ctx.fillStyle = '#5c667d';
    ctx.fillRect(84, 306, 13, 24);
    ctx.fillStyle = palette.snowBright;
    ctx.fillRect(82, 304, 17, 3.5);

    // Chimney smoke puffs near (96, 294): Level 1 difference (present vs missing).
    if (!flags.dusk_smoke) {
      ctx.fillStyle = 'rgba(235, 244, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(92, 299, 5.2, 0, Math.PI * 2);
      ctx.arc(98, 290, 7.0, 0, Math.PI * 2);
      ctx.arc(107, 281, 8.2, 0, Math.PI * 2);
      ctx.arc(118, 274, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm light pool on snow in front of chalet.
    const pool = ctx.createRadialGradient(102, 392, 8, 102, 392, 58);
    pool.addColorStop(0, palette.windowHalo);
    pool.addColorStop(1, 'rgba(255, 198, 92, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(102, 394, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Timber walls.
    ctx.fillStyle = '#6b4738';
    ctx.fillRect(58, 344, 88, 44);
    ctx.fillStyle = '#523429';
    ctx.fillRect(128, 344, 18, 44);
    // Horizontal log lines.
    ctx.strokeStyle = 'rgba(34, 20, 16, 0.35)';
    ctx.lineWidth = 1;
    for (let ly = 352; ly < 388; ly += 8) {
      ctx.beginPath();
      ctx.moveTo(58, ly);
      ctx.lineTo(146, ly);
      ctx.stroke();
    }

    // Steep pitched roof + thick snow blanket.
    ctx.fillStyle = '#3f2b29';
    ctx.beginPath();
    ctx.moveTo(46, 348);
    ctx.lineTo(102, 308);
    ctx.lineTo(158, 348);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.snowBright;
    ctx.beginPath();
    ctx.moveTo(44, 346);
    ctx.lineTo(102, 303);
    ctx.lineTo(160, 346);
    ctx.lineTo(154, 351);
    ctx.lineTo(102, 313);
    ctx.lineTo(50, 351);
    ctx.closePath();
    ctx.fill();

    // Warm glowing multi-pane windows.
    const drawPane = (wx, wy, ww, wh) => {
      ctx.fillStyle = '#38241d';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ctx.fillStyle = palette.windowGlow;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = palette.windowBright;
      ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      ctx.strokeStyle = '#6c4529';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
    };
    drawPane(67, 354, 18, 17);
    drawPane(120, 354, 18, 17);
    // Attic gable window.
    ctx.fillStyle = palette.windowBright;
    ctx.beginPath();
    ctx.arc(102, 330, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4e3124';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Cozy timber door (centered at 102, 368).
    ctx.fillStyle = '#44281d';
    drawRoundedRectPath(ctx, 93, 354, 18, 34, 3);
    ctx.fill();
    ctx.fillStyle = '#f2c15a';
    ctx.beginPath();
    ctx.arc(107, 372, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Door wreath at (102, 364): Level 2 difference (present vs missing).
    if (!flags.mid_wreath) {
      ctx.strokeStyle = '#2fa35a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(102, 364, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e23e4b';
      ctx.beginPath();
      ctx.arc(102, 358.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawLeftChalet();

  // ---- CABIN 2: Center Alpine Lodge & Signboard (x: 186..312, y: 296..390) ----
  const drawCenterLodge = () => {
    // Snow light pool.
    const pool = ctx.createRadialGradient(248, 395, 10, 248, 395, 76);
    pool.addColorStop(0, palette.windowHalo);
    pool.addColorStop(1, 'rgba(255, 198, 92, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(248, 396, 76, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone base + timber upper story.
    ctx.fillStyle = '#5c4237';
    ctx.fillRect(194, 334, 108, 54);
    ctx.fillStyle = '#48322a';
    ctx.fillRect(284, 334, 18, 54);
    // Stone foundation strip.
    ctx.fillStyle = '#5a677e';
    ctx.fillRect(193, 376, 110, 12);

    // Wide lodge roof with heavy snow overhang.
    ctx.fillStyle = '#3a2a2c';
    ctx.beginPath();
    ctx.moveTo(182, 338);
    ctx.lineTo(248, 294);
    ctx.lineTo(314, 338);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.snowBright;
    ctx.beginPath();
    ctx.moveTo(180, 336);
    ctx.lineTo(248, 289);
    ctx.lineTo(316, 336);
    ctx.lineTo(310, 342);
    ctx.lineTo(248, 299);
    ctx.lineTo(186, 342);
    ctx.closePath();
    ctx.fill();

    // Glowing lodge windows.
    const winPositions = [204, 236, 268];
    for (const wx of winPositions) {
      ctx.fillStyle = '#37231b';
      ctx.fillRect(wx - 2, 344, 24, 22);
      ctx.fillStyle = palette.windowGlow;
      ctx.fillRect(wx, 346, 20, 18);
      ctx.fillStyle = palette.windowBright;
      ctx.fillRect(wx + 2, 348, 16, 14);
      ctx.strokeStyle = '#6c4529';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx + 10, 346);
      ctx.lineTo(wx + 10, 364);
      ctx.moveTo(wx, 355);
      ctx.lineTo(wx + 20, 355);
      ctx.stroke();
    }

    // Hanging wooden lodge signboard centered at (248, 318):
    // Sign text difference on ALL 3 levels (dusk_sign, mid_sign, dawn_sign)!
    const signChanged = Boolean(flags.dusk_sign || flags.mid_sign || flags.dawn_sign);
    const signText = signChanged ? level.signRight : level.signLeft;
    drawRoundedRectPath(ctx, 206, 307, 84, 21, 4);
    ctx.fillStyle = '#322019';
    ctx.fill();
    ctx.strokeStyle = '#e5b968';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#fff0c2';
    ctx.font = 'bold 11px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signText, 248, 318);
  };
  drawCenterLodge();

  // ---- CABIN 3: Right Watchman's Hut (x: 486..556, y: 324..386) ----
  const drawWatchmanHut = () => {
    const windowLit = !flags.dusk_hut_window;
    if (windowLit) {
      const pool = ctx.createRadialGradient(522, 390, 6, 522, 390, 44);
      pool.addColorStop(0, palette.windowHalo);
      pool.addColorStop(1, 'rgba(255, 198, 92, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(522, 392, 44, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#53454a';
    ctx.fillRect(492, 344, 60, 42);
    ctx.fillStyle = '#3e3338';
    ctx.fillRect(540, 344, 12, 42);

    // Hut roof + snow.
    ctx.fillStyle = '#322833';
    ctx.beginPath();
    ctx.moveTo(484, 347);
    ctx.lineTo(522, 316);
    ctx.lineTo(560, 347);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.snowBright;
    ctx.beginPath();
    ctx.moveTo(482, 345);
    ctx.lineTo(522, 312);
    ctx.lineTo(562, 345);
    ctx.lineTo(557, 349);
    ctx.lineTo(522, 321);
    ctx.lineTo(487, 349);
    ctx.closePath();
    ctx.fill();

    // Watchman hut arched window at (522, 356): Level 1 difference (warm golden vs dark blue).
    ctx.fillStyle = '#251d24';
    ctx.fillRect(512, 348, 20, 19);
    ctx.fillStyle = windowLit ? palette.windowGlow : '#1c2c4a';
    ctx.fillRect(514, 350, 16, 15);
    if (windowLit) {
      ctx.fillStyle = palette.windowBright;
      ctx.fillRect(516, 352, 12, 11);
    }
    ctx.strokeStyle = '#4c3832';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(522, 350);
    ctx.lineTo(522, 365);
    ctx.moveTo(514, 357.5);
    ctx.lineTo(530, 357.5);
    ctx.stroke();

    // Firewood stack beside hut at (560, 374): Level 3 difference (present vs missing).
    if (!flags.dawn_firewood) {
      const logs = [
        [554, 381], [561, 381], [568, 381],
        [557, 375], [564, 375],
        [561, 369],
      ];
      for (const [lx, ly] of logs) {
        ctx.fillStyle = '#6c422c';
        ctx.beginPath();
        ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c49668';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Snow cap on firewood pile.
      ctx.fillStyle = palette.snowBright;
      ctx.beginPath();
      ctx.ellipse(561, 366, 9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawWatchmanHut();

  // Warm Victorian street lanterns along the village terrace.
  const drawLanternPost = (lx, baseY) => {
    const glow = ctx.createRadialGradient(lx, baseY - 34, 2, lx, baseY - 34, 28);
    glow.addColorStop(0, 'rgba(255, 224, 126, 0.52)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, baseY - 34, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f293c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lx, baseY);
    ctx.lineTo(lx, baseY - 34);
    ctx.stroke();

    ctx.fillStyle = '#ffdf86';
    ctx.fillRect(lx - 3.2, baseY - 38, 6.4, 7.5);
    ctx.fillStyle = '#1f293c';
    ctx.beginPath();
    ctx.moveTo(lx - 5, baseY - 38);
    ctx.lineTo(lx, baseY - 43);
    ctx.lineTo(lx + 5, baseY - 38);
    ctx.closePath();
    ctx.fill();
  };
  drawLanternPost(170, 396);
  drawLanternPost(326, 396);
  drawLanternPost(468, 396);

  // Strolling villager on village path at (364, 378): Level 3 difference (cobalt -> crimson parka).
  const vx = 364;
  const vy = 378;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(20, 35, 62, 0.25)';
  ctx.beginPath();
  ctx.ellipse(vx, vy + 18, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots.
  ctx.strokeStyle = '#1b2434';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(vx - 3, vy + 9);
  ctx.lineTo(vx - 4, vy + 17);
  ctx.moveTo(vx + 3, vy + 9);
  ctx.lineTo(vx + 5, vy + 17);
  ctx.stroke();
  // Parka coat.
  ctx.fillStyle = flags.dawn_coat ? '#dc424f' : '#2e6bc2';
  ctx.beginPath();
  ctx.moveTo(vx - 7.5, vy + 10);
  ctx.lineTo(vx - 5.5, vy - 5);
  ctx.lineTo(vx + 5.5, vy - 5);
  ctx.lineTo(vx + 7.5, vy + 10);
  ctx.closePath();
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#ffd56b';
  ctx.fillRect(vx - 5.5, vy - 6, 11, 3);
  // Head + knit hat.
  ctx.fillStyle = '#f6cfb0';
  ctx.beginPath();
  ctx.arc(vx, vy - 10, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24354f';
  ctx.beginPath();
  ctx.arc(vx, vy - 11.5, 4.6, Math.PI, 0);
  ctx.fill();
  // Handheld warm lantern.
  ctx.fillStyle = '#ffe588';
  ctx.beginPath();
  ctx.arc(vx + 10, vy + 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFrozenLakeAndForeground(ctx, palette, level, flags) {
  // Soft layered foreground snow drifts cradling the lake shoreline (no hard horizontal seam).
  ctx.fillStyle = palette.snowShadow;
  ctx.globalAlpha = 0.12;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(96, 548, 224, 566);
  ctx.quadraticCurveTo(410, 582, PANEL_WIDTH, 536);
  ctx.lineTo(PANEL_WIDTH, PANEL_HEIGHT);
  ctx.lineTo(0, PANEL_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Frozen alpine lake oval mirror (centered ~282, 502).
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(86, 488);
  ctx.bezierCurveTo(100, 438, 250, 426, 378, 444);
  ctx.bezierCurveTo(476, 456, 492, 514, 436, 548);
  ctx.bezierCurveTo(364, 578, 178, 576, 114, 542);
  ctx.bezierCurveTo(82, 524, 78, 508, 86, 488);
  ctx.closePath();

  const lakeGrad = ctx.createLinearGradient(0, 436, 0, 568);
  lakeGrad.addColorStop(0, palette.lakeStops[0]);
  lakeGrad.addColorStop(0.35, palette.lakeStops[1]);
  lakeGrad.addColorStop(0.7, palette.lakeStops[2]);
  lakeGrad.addColorStop(1, palette.lakeStops[3]);
  ctx.fillStyle = lakeGrad;
  ctx.fill();

  // Clip reflections & skate marks inside lake ice.
  ctx.clip();

  // Soft reflected aurora ribbons on frozen ice.
  const refl = ctx.createLinearGradient(110, 450, 430, 545);
  refl.addColorStop(0, 'rgba(0,0,0,0)');
  refl.addColorStop(0.32, palette.lakeAuroraTint);
  refl.addColorStop(0.66, 'rgba(130, 148, 255, 0.16)');
  refl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(75, 435, 420, 140);

  // Shimmering reflected cabin window light pillars on ice.
  const warmRefls = [115, 248, 398];
  for (const rx of warmRefls) {
    const rg = ctx.createRadialGradient(rx, 462, 4, rx, 488, 54);
    rg.addColorStop(0, 'rgba(255, 212, 118, 0.25)');
    rg.addColorStop(1, 'rgba(255, 212, 118, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(rx - 54, 435, 108, 95);
  }

  // Crisp ice sheen diagonals and carved white skate arcs.
  ctx.strokeStyle = 'rgba(235, 246, 255, 0.30)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(148, 514);
  ctx.quadraticCurveTo(212, 534, 276, 518);
  ctx.moveTo(240, 486);
  ctx.quadraticCurveTo(306, 516, 370, 496);
  ctx.moveTo(174, 474);
  ctx.quadraticCurveTo(222, 464, 266, 478);
  ctx.stroke();
  ctx.restore();

  // Snowy ice rim highlight around lake shore.
  ctx.strokeStyle = 'rgba(230, 242, 255, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(86, 488);
  ctx.bezierCurveTo(100, 438, 250, 426, 378, 444);
  ctx.bezierCurveTo(476, 456, 492, 514, 436, 548);
  ctx.bezierCurveTo(364, 578, 178, 576, 114, 542);
  ctx.bezierCurveTo(82, 524, 78, 508, 86, 488);
  ctx.stroke();

  // ---- WOODEN LAKE PIER & DOCK LANTERN (x: 392..468, y: 458..480) ----
  ctx.fillStyle = '#5a3b2e';
  ctx.fillRect(392, 469, 64, 9);
  ctx.fillStyle = '#3b251c';
  for (let px = 398; px <= 448; px += 16) {
    ctx.fillRect(px, 478, 4.5, 10);
  }
  ctx.fillStyle = palette.snowBright;
  ctx.fillRect(393, 467.5, 62, 2.5);
  // Pier lantern post at (400, 458): Level 2 difference (hanging glowing lantern vs bare hook).
  ctx.strokeStyle = '#36231a';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(400, 471);
  ctx.lineTo(400, 448);
  ctx.lineTo(408, 448);
  ctx.stroke();
  if (!flags.mid_pier_lantern) {
    const dg = ctx.createRadialGradient(408, 456, 2, 408, 456, 26);
    dg.addColorStop(0, 'rgba(255, 224, 120, 0.65)');
    dg.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(408, 456, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf78';
    ctx.fillRect(404.5, 451, 7, 9);
    ctx.fillStyle = '#2a1d17';
    ctx.fillRect(403.5, 449.5, 9, 2);
  }

  // ---- ICE SKATERS ON THE FROZEN LAKE ----
  const drawSkater = (sx, sy, coatColor, scarfColor, facingRight) => {
    const dir = facingRight ? 1 : -1;
    ctx.save();
    ctx.translate(sx, sy);
    // Ice reflection shadow.
    ctx.fillStyle = 'rgba(10, 22, 40, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 19, 11, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs + ice skates.
    ctx.strokeStyle = '#1b263b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2 * dir, 7);
    ctx.lineTo(-7 * dir, 17);
    ctx.moveTo(3 * dir, 7);
    ctx.lineTo(8 * dir, 16);
    ctx.stroke();
    ctx.strokeStyle = '#e6f3ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11 * dir, 18);
    ctx.lineTo(-3 * dir, 18);
    ctx.moveTo(4 * dir, 17);
    ctx.lineTo(12 * dir, 17);
    ctx.stroke();

    // Flowing winter scarf!
    ctx.strokeStyle = scarfColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2 * dir, -5);
    ctx.quadraticCurveTo(-13 * dir, -8, -20 * dir, -2);
    ctx.stroke();

    // Winter jacket.
    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.moveTo(-8, 9);
    ctx.lineTo(-5, -6);
    ctx.lineTo(6, -6);
    ctx.lineTo(9, 9);
    ctx.closePath();
    ctx.fill();

    // Outstretched arms.
    ctx.strokeStyle = coatColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(12 * dir, -6);
    ctx.moveTo(0, -2);
    ctx.lineTo(-10 * dir, 2);
    ctx.stroke();

    // Head + cozy pom-pom beanie.
    ctx.fillStyle = '#f8d2b4';
    ctx.beginPath();
    ctx.arc(1 * dir, -11.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scarfColor;
    ctx.beginPath();
    ctx.arc(1 * dir, -13, 5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1 * dir, -18.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Skater 1 (left, at 196, 500): Level 3 difference (violet -> sunlit gold jacket).
  drawSkater(196, 500, flags.dawn_skater ? '#f0b83a' : '#6c429c', '#5ce0d0', true);
  // Skater 2 (center, at 296, 492): Level 1 difference (crimson -> mint scarf).
  drawSkater(296, 492, '#2d5c9a', flags.dusk_scarf ? '#3de8b0' : '#e84351', false);

  // ---- CHEERFUL SNOWMAN ON LEFT BANK (74, 478) ----
  const drawSnowman = () => {
    const sx = 74;
    const sy = 486;
    ctx.fillStyle = 'rgba(28, 46, 76, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 14, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stick arms.
    ctx.strokeStyle = '#5a3a28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy - 6);
    ctx.lineTo(sx - 21, sy - 14);
    ctx.moveTo(sx + 9, sy - 6);
    ctx.lineTo(sx + 22, sy - 12);
    ctx.stroke();

    // Three snowballs.
    ctx.fillStyle = '#eef6ff';
    ctx.beginPath();
    ctx.arc(sx, sy + 4, 12.5, 0, Math.PI * 2);
    ctx.arc(sx, sy - 9, 9.2, 0, Math.PI * 2);
    ctx.arc(sx, sy - 21, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Scarf & buttons.
    ctx.fillStyle = '#d94854';
    ctx.fillRect(sx - 7, sy - 16, 14, 3.5);
    ctx.fillRect(sx + 2, sy - 15, 3.5, 9);
    ctx.fillStyle = '#1b2638';
    ctx.beginPath();
    ctx.arc(sx, sy - 9, 1.4, 0, Math.PI * 2);
    ctx.arc(sx, sy - 4, 1.4, 0, Math.PI * 2);
    ctx.arc(sx - 2.3, sy - 22.5, 1.1, 0, Math.PI * 2);
    ctx.arc(sx + 2.3, sy - 22.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // Carrot nose.
    ctx.fillStyle = '#f28c28';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 20.5);
    ctx.lineTo(sx + 7, sy - 19);
    ctx.lineTo(sx, sy - 18);
    ctx.closePath();
    ctx.fill();

    // Hat at (74, 462): Level 2 difference (charcoal top hat vs red pom-pom beanie).
    if (flags.mid_snowman) {
      ctx.fillStyle = '#e03e4b';
      ctx.beginPath();
      ctx.arc(sx, sy - 25.5, 7.2, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 7.5, sy - 27, 15, 3);
      ctx.beginPath();
      ctx.arc(sx, sy - 33.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1e2738';
      ctx.fillRect(sx - 9.5, sy - 27.5, 19, 2.8);
      ctx.fillRect(sx - 6.2, sy - 37.5, 12.4, 10.5);
      ctx.fillStyle = '#d94854';
      ctx.fillRect(sx - 6.2, sy - 29.8, 12.4, 2.4);
    }
  };
  drawSnowman();

  // ---- RED FOX ON RIGHT SNOWBANK (near 494, 506) ----
  // Level 1 difference: fox sits shifted left & faces right!
  const drawRedFox = (fx, fy, faceRight) => {
    const d = faceRight ? 1 : -1;
    ctx.save();
    ctx.translate(fx, fy);
    // Shadow.
    ctx.fillStyle = 'rgba(24, 40, 68, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bushy curled tail with crisp white tip.
    ctx.fillStyle = '#dc6328';
    ctx.beginPath();
    ctx.moveTo(-6 * d, 8);
    ctx.quadraticCurveTo(-22 * d, 4, -18 * d, -7);
    ctx.quadraticCurveTo(-11 * d, -4, -5 * d, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.arc(-18 * d, -6, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Sitting body.
    ctx.fillStyle = '#e56d2e';
    ctx.beginPath();
    ctx.ellipse(0, 3, 10, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // White chest fur.
    ctx.fillStyle = '#fff5ea';
    ctx.beginPath();
    ctx.ellipse(4 * d, 4, 4.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Alert triangular fox head + pointed ears.
    ctx.fillStyle = '#e56d2e';
    ctx.beginPath();
    ctx.moveTo(1 * d, -12);
    ctx.lineTo(13 * d, -5);
    ctx.lineTo(1 * d, -1);
    ctx.lineTo(-4 * d, -7);
    ctx.closePath();
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(-2 * d, -10);
    ctx.lineTo(-4 * d, -18);
    ctx.lineTo(2 * d, -12);
    ctx.moveTo(2 * d, -11);
    ctx.lineTo(6 * d, -18);
    ctx.lineTo(7 * d, -10);
    ctx.fill();
    // Dark nose & bright eye.
    ctx.fillStyle = '#18202c';
    ctx.beginPath();
    ctx.arc(13 * d, -5, 1.5, 0, Math.PI * 2);
    ctx.arc(5 * d, -8, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (flags.dusk_fox) {
    drawRedFox(482, 508, true);
  } else {
    drawRedFox(504, 506, false);
  }

  // White alpine snow hare beside fox at (540, 514): Level 3 difference (present vs missing).
  if (!flags.dawn_hare) {
    const hx = 540;
    const hy = 516;
    ctx.fillStyle = 'rgba(24, 40, 68, 0.22)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 6, 8.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f9ff';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 7.5, 6, 0, 0, Math.PI * 2);
    ctx.arc(hx - 5, hy - 5, 4.2, 0, Math.PI * 2);
    ctx.arc(hx + 7.5, hy + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Tall ears.
    ctx.beginPath();
    ctx.ellipse(hx - 6, hy - 12, 1.9, 5.4, -0.15, 0, Math.PI * 2);
    ctx.ellipse(hx - 3, hy - 12, 1.9, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2638';
    ctx.beginPath();
    ctx.arc(hx - 6.5, hy - 5.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- FOREGROUND FRAMING PINES & TRAIL SIGNPOST (48, 534) ----
  drawPineTree(ctx, 20, 466, 1.15, palette, false);
  drawPineTree(ctx, 578, 492, 1.24, palette, false);
  drawPineTree(ctx, 558, 572, 0.96, palette, false);

  // Foreground wooden trail signpost at (48, 534): Level 3 difference (LAKE → vs ← PEAK).
  const signLeftward = Boolean(flags.dawn_trail_sign);
  const trailLabel = signLeftward ? level.trailSignRight : level.trailSignLeft;
  const px = 48;
  const py = 534;
  ctx.fillStyle = '#472d20';
  ctx.fillRect(px - 3, py - 10, 6, 40);
  // Arrow plank.
  ctx.fillStyle = '#6a432d';
  ctx.beginPath();
  if (signLeftward) {
    ctx.moveTo(px + 26, py - 8);
    ctx.lineTo(px - 20, py - 8);
    ctx.lineTo(px - 30, py);
    ctx.lineTo(px - 20, py + 8);
    ctx.lineTo(px + 26, py + 8);
  } else {
    ctx.moveTo(px - 26, py - 8);
    ctx.lineTo(px + 20, py - 8);
    ctx.lineTo(px + 30, py);
    ctx.lineTo(px + 20, py + 8);
    ctx.lineTo(px - 26, py + 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#331f16';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = '#fff3d2';
  ctx.font = 'bold 9.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(trailLabel, px + (signLeftward ? 1 : -1), py + 0.5);
}

function drawGentleSnowfall(ctx, animTime) {
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < SNOWFLAKES.length; i += 1) {
    const f = SNOWFLAKES[i];
    const x = (f.x + Math.sin(animTime * 0.6 + i) * 6 + PANEL_WIDTH) % PANEL_WIDTH;
    const y = (f.y + animTime * f.speed) % PANEL_HEIGHT;
    ctx.globalAlpha = f.alpha;
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Paint one complete 604x586 panel of Aurora Observatory.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} level - Level config from LEVELS
 * @param {boolean} isRightPanel - True applies the level's deliberate visual differences
 * @param {number} animTime - Seconds for gentle star twinkle, aurora sway, and snow
 */
export function paintObservatoryScene(ctx, level, isRightPanel, animTime = 0) {
  const palette = level.palette;
  const flags = {};
  if (isRightPanel) {
    for (const diff of level.differences) {
      flags[diff.id] = true;
    }
  }

  ctx.save();
  drawSkyAndStars(ctx, palette, animTime, Boolean(flags.mid_moon));
  drawAuroraCurtains(ctx, palette, animTime);
  drawMountainRanges(ctx, palette);
  drawSkiLift(ctx, flags);
  drawObservatory(ctx, palette, flags);
  drawViaductAndTrain(ctx, palette, flags);
  drawVillageTerraceAndCabins(ctx, palette, level, flags);
  drawFrozenLakeAndForeground(ctx, palette, level, flags);
  drawGentleSnowfall(ctx, animTime);
  ctx.restore();
}
