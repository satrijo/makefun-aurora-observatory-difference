/**
 * Layout geometry, HUD chrome, side-by-side panel framing, difference markers,
 * hint radar halos, and modal screens (Level Select, Pause, Win) for Aurora Observatory.
 */

import { LEVELS, PANEL_HEIGHT, PANEL_WIDTH } from './levels.js';
import { paintObservatoryScene } from './scene.js';
import { formatTimer, SCREEN_LEVELS, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_WIN } from './state.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const LAYOUT = Object.freeze({
  hudHeight: 68,
  footerTop: 678,
  leftPanel: { x: 24, y: 80, w: PANEL_WIDTH, h: PANEL_HEIGHT },
  rightPanel: { x: 652, y: 80, w: PANEL_WIDTH, h: PANEL_HEIGHT },
  hudButtons: [
    { id: 'hint', x: 856, y: 16, w: 102, h: 36, label: 'HINT', key: 'H' },
    { id: 'levels', x: 966, y: 16, w: 86, h: 36, label: 'LEVELS', key: 'L' },
    { id: 'pause', x: 1060, y: 16, w: 78, h: 36, label: 'PAUSE', key: 'P' },
    { id: 'restart', x: 1146, y: 16, w: 58, h: 36, label: 'R', key: 'R' },
    { id: 'mute', x: 1212, y: 16, w: 46, h: 36, label: 'SFX', key: 'M' },
  ],
  levelCards: [
    { index: 0, x: 160, y: 246, w: 298, h: 274 },
    { index: 1, x: 491, y: 246, w: 298, h: 274 },
    { index: 2, x: 822, y: 246, w: 298, h: 274 },
  ],
  levelResumeBtn: { id: 'close_levels', x: 540, y: 552, w: 200, h: 46 },
  pauseButtons: [
    { id: 'resume', x: 500, y: 364, w: 280, h: 46, label: 'Resume Game (P)', primary: true },
    { id: 'restart', x: 500, y: 422, w: 280, h: 42, label: 'Restart Level (R)', primary: false },
    { id: 'levels', x: 500, y: 476, w: 280, h: 42, label: 'Choose Level (L)', primary: false },
  ],
  winButtons: [
    { id: 'next_level', x: 486, y: 498, w: 308, h: 48, primary: true },
    { id: 'replay', x: 486, y: 558, w: 148, h: 40, label: 'Replay (R)', primary: false },
    { id: 'levels', x: 646, y: 558, w: 148, h: 40, label: 'Levels (L)', primary: false },
  ],
});

function roundedRect(ctx, x, y, w, h, r) {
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

function drawStarIcon(ctx, cx, cy, outerR, filled) {
  const innerR = outerR * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const sx = cx + Math.cos(angle) * r;
    const sy = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffd659' : 'rgba(130, 155, 195, 0.28)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#fff3bd' : 'rgba(175, 200, 235, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawBackdrop(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  bg.addColorStop(0, '#070e1f');
  bg.addColorStop(0.5, '#0b162d');
  bg.addColorStop(1, '#070f20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawTopHud(ctx, state, level, audioMuted) {
  // Polar glass top bar.
  const barGrad = ctx.createLinearGradient(0, 0, 0, LAYOUT.hudHeight);
  barGrad.addColorStop(0, '#0e1b36');
  barGrad.addColorStop(1, '#091225');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, LAYOUT.hudHeight);

  // Luminous aurora accent hairline under HUD.
  const lineGrad = ctx.createLinearGradient(0, 0, VIEW_WIDTH, 0);
  lineGrad.addColorStop(0, 'rgba(62, 232, 181, 0.15)');
  lineGrad.addColorStop(0.35, 'rgba(62, 232, 181, 0.72)');
  lineGrad.addColorStop(0.65, 'rgba(128, 134, 255, 0.70)');
  lineGrad.addColorStop(1, 'rgba(245, 184, 118, 0.25)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(0, LAYOUT.hudHeight - 2, VIEW_WIDTH, 2);

  // Brand emblem (mini observatory dome icon) + Title.
  const ex = 40;
  const ey = 36;
  ctx.fillStyle = 'rgba(62, 232, 181, 0.18)';
  ctx.beginPath();
  ctx.arc(ex, ey, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#48f0c0';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#d9eeff';
  ctx.beginPath();
  ctx.arc(ex, ey + 4, 9.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd56e';
  ctx.fillRect(ex - 9.5, ey + 4, 19, 3);
  ctx.strokeStyle = '#ffd56e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(ex - 3, ey - 2);
  ctx.lineTo(ex - 11, ey - 9);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2f7ff';
  ctx.font = 'bold 17px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('AURORA OBSERVATORY', 66, 25);

  ctx.fillStyle = level.palette.cardAccent;
  ctx.font = 'bold 11.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`LVL ${state.levelIndex + 1} · ${level.title.toUpperCase()}`, 66, 46);

  // Center Status Pills: FOUND / REMAINING + progress pips, MISTAKES, TIMER.
  const total = level.differences.length;
  const found = state.foundIds.length;
  const remaining = total - found;

  // Remaining & Pips capsule (x: 332..620).
  roundedRect(ctx, 332, 12, 286, 44, 11);
  ctx.fillStyle = '#112242';
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 240, 192, 0.42)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4ef2c4';
  ctx.font = 'bold 16px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`${remaining} LEFT`, 348, 28);
  ctx.fillStyle = '#a8c2e4';
  ctx.font = '11px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`${found} / ${total} FOUND`, 348, 45);

  // Visual dot pips showing found vs unfound count at a glance!
  const pipSpacing = total <= 7 ? 20 : total === 8 ? 18 : 16;
  const pipStartX = 452;
  for (let i = 0; i < total; i += 1) {
    const px = pipStartX + i * pipSpacing;
    const py = 34;
    const isFound = i < found;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = isFound ? '#3ee8b5' : 'rgba(135, 168, 210, 0.16)';
    ctx.fill();
    ctx.strokeStyle = isFound ? '#d8fff2' : 'rgba(150, 185, 228, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Mistakes pill (x: 628..730).
  roundedRect(ctx, 628, 12, 102, 44, 11);
  ctx.fillStyle = '#112242';
  ctx.fill();
  ctx.strokeStyle = state.mistakes > 0 ? 'rgba(244, 108, 122, 0.48)' : 'rgba(140, 175, 220, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#97b2d6';
  ctx.font = 'bold 9.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('MISTAKES', 679, 24);
  ctx.fillStyle = state.mistakes > 0 ? '#ff8a96' : '#e8f2ff';
  ctx.font = 'bold 16px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(String(state.mistakes), 679, 43);

  // Timer pill (x: 738..844).
  roundedRect(ctx, 738, 12, 106, 44, 11);
  ctx.fillStyle = '#112242';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 175, 220, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#97b2d6';
  ctx.font = 'bold 9.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('TIME', 791, 24);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = 'bold 16px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(formatTimer(state.elapsedSeconds), 791, 43);

  // Action buttons on right side.
  for (const btn of LAYOUT.hudButtons) {
    const hovered = state.hoveredButton === btn.id;
    const isHint = btn.id === 'hint';
    const disabled = isHint && state.hintsLeft <= 0;
    roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 9);

    if (isHint) {
      ctx.fillStyle = disabled ? '#15223a' : hovered ? '#334d28' : '#243a24';
      ctx.fill();
      ctx.strokeStyle = disabled ? 'rgba(130, 155, 190, 0.25)' : '#ffd466';
    } else {
      ctx.fillStyle = hovered ? '#213a66' : '#132548';
      ctx.fill();
      ctx.strokeStyle = hovered ? '#72b8ff' : 'rgba(145, 180, 225, 0.34)';
    }
    ctx.lineWidth = 1.25;
    ctx.stroke();

    let text = btn.label;
    if (btn.id === 'hint') text = `HINT (${state.hintsLeft})`;
    else if (btn.id === 'pause') text = state.screen === SCREEN_PAUSE ? 'PLAY' : 'PAUSE';
    else if (btn.id === 'mute') text = audioMuted ? 'OFF' : 'SFX';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = disabled ? '#6f85a8' : isHint ? '#ffe696' : '#e8f2ff';
    ctx.font = 'bold 12px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(text, btn.x + btn.w / 2, btn.y + btn.h / 2 + 0.5);
  }
}

function drawPanelFrameAndScene(ctx, rect, level, isRightPanel, state) {
  const shakeX =
    state.shakeTimer > 0 && state.shakePanel === (isRightPanel ? 'right' : 'left')
      ? Math.sin(state.shakeTimer * 48) * 6 * (state.shakeTimer / 0.32)
      : 0;

  ctx.save();
  ctx.translate(rect.x + shakeX, rect.y);

  // Soft elevated drop shadow behind frame.
  roundedRect(ctx, -3, 3, rect.w + 6, rect.h + 6, 15);
  ctx.fillStyle = 'rgba(0, 4, 14, 0.55)';
  ctx.fill();

  // Clip panel interior with crisp rounded corners.
  ctx.save();
  roundedRect(ctx, 0, 0, rect.w, rect.h, 12);
  ctx.clip();

  paintObservatoryScene(ctx, level, isRightPanel, state.animTime);

  // Draw found difference markers on BOTH panels!
  for (const diff of level.differences) {
    if (!state.foundIds.includes(diff.id)) continue;
    const r = Math.max(22, diff.radius - 4);
    // Soft luminous outer aura.
    ctx.strokeStyle = 'rgba(62, 240, 184, 0.34)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp bright emerald-gold main ring.
    ctx.strokeStyle = '#48f5c0';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Fine white highlight inner ring.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r - 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Small emerald check badge tucked on upper-right edge of ring.
    const bx = diff.x + r * 0.72;
    const by = diff.y - r * 0.72;
    ctx.fillStyle = '#18b884';
    ctx.beginPath();
    ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ecfff8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 0.5);
    ctx.lineTo(bx - 1, by + 3.5);
    ctx.lineTo(bx + 4.5, by - 3);
    ctx.stroke();
  }

  // Found sparkle bursts.
  for (const burst of state.foundBursts) {
    const t = 1 - burst.remaining / 0.75;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = '#fff0a8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 18 + t * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Active Hint pulsing golden radar halo on BOTH panels.
  if (state.activeHint) {
    const h = state.activeHint;
    const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 6.5);
    const hr = h.radius + pulse * 6;
    ctx.save();
    const hGlow = ctx.createRadialGradient(h.x, h.y, hr * 0.3, h.x, h.y, hr + 16);
    hGlow.addColorStop(0, 'rgba(255, 214, 92, 0.08)');
    hGlow.addColorStop(0.7, 'rgba(255, 214, 92, 0.34)');
    hGlow.addColorStop(1, 'rgba(255, 214, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(h.x, h.y, hr + 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(h.x, h.y, hr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hint label tag.
    roundedRect(ctx, h.x - 24, h.y - hr - 22, 48, 17, 6);
    ctx.fillStyle = 'rgba(28, 22, 8, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffe99a';
    ctx.font = 'bold 10px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HINT', h.x, h.y - hr - 13.5);
    ctx.restore();
  }

  // Wrong-click crimson X flashes.
  const mySide = isRightPanel ? 'right' : 'left';
  for (const flash of state.missFlashes) {
    if (flash.panel !== mySide) continue;
    const alpha = Math.min(1, flash.remaining / 0.65);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ff5c72';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(flash.x - 10, flash.y - 10);
    ctx.lineTo(flash.x + 10, flash.y + 10);
    ctx.moveTo(flash.x + 10, flash.y - 10);
    ctx.lineTo(flash.x - 10, flash.y + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, 17, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Keyboard navigation cursor ring mirrored cleanly across both panels.
  if (state.cursor.active && state.screen === SCREEN_PLAY) {
    const cx = state.cursor.x;
    const cy = state.cursor.y;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#48f5c0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy - 12);
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy + 24);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle translucent corner badge identifying Left vs Right panel.
  roundedRect(ctx, 12, 12, isRightPanel ? 108 : 88, 22, 7);
  ctx.fillStyle = 'rgba(7, 15, 32, 0.68)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(195, 225, 255, 0.30)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#dcecff';
  ctx.font = 'bold 10.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isRightPanel ? 'SPOT CHANGES' : 'ORIGINAL', isRightPanel ? 66 : 56, 23);

  ctx.restore(); // end clip

  // Outer frosted frame rim.
  roundedRect(ctx, 0, 0, rect.w, rect.h, 12);
  ctx.strokeStyle = 'rgba(165, 206, 250, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.restore();
}

function drawCenterDivider(ctx) {
  const cx = VIEW_WIDTH / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 178, 230, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, 96);
  ctx.lineTo(cx, 650);
  ctx.stroke();

  // Ornate central diamond compass badge.
  ctx.fillStyle = '#0f203d';
  ctx.beginPath();
  ctx.arc(cx, 373, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#48f0c0';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#48f0c0';
  ctx.beginPath();
  ctx.moveTo(cx, 367);
  ctx.lineTo(cx + 4, 373);
  ctx.lineTo(cx, 379);
  ctx.lineTo(cx - 4, 373);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFooterBar(ctx, state) {
  const y = LAYOUT.footerTop;
  ctx.fillStyle = '#081124';
  ctx.fillRect(0, y, VIEW_WIDTH, VIEW_HEIGHT - y);
  ctx.fillStyle = 'rgba(140, 180, 230, 0.18)';
  ctx.fillRect(0, y, VIEW_WIDTH, 1);

  const badgeColor =
    state.toastKind === 'found'
      ? '#48f5c0'
      : state.toastKind === 'miss'
        ? '#ff7a8a'
        : state.toastKind === 'hint'
          ? '#ffd866'
          : '#98bce4';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.arc(34, y + 21, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e7f1ff';
  ctx.font = 'bold 12.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(state.toast, 48, y + 21);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#89a7cc';
  ctx.font = '11.5px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('Click either panel · Arrows + Enter · H Hint · P Pause · R Restart · L Levels', VIEW_WIDTH - 26, y + 21);
}

function drawLevelSelectOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5, 10, 22, 0.78)';
  ctx.fillRect(0, LAYOUT.hudHeight, VIEW_WIDTH, VIEW_HEIGHT - LAYOUT.hudHeight);

  // Main modal card.
  roundedRect(ctx, 118, 106, 1044, 524, 18);
  const modalBg = ctx.createLinearGradient(0, 106, 0, 630);
  modalBg.addColorStop(0, '#0f1f3d');
  modalBg.addColorStop(1, '#091328');
  ctx.fillStyle = modalBg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 235, 198, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4ef2c4';
  ctx.font = 'bold 12px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('SNOWY ALPINE SPOT-THE-DIFFERENCE', VIEW_WIDTH / 2, 142);

  ctx.fillStyle = '#f4f8ff';
  ctx.font = 'bold 30px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('AURORA OBSERVATORY', VIEW_WIDTH / 2, 178);

  ctx.fillStyle = '#adc6e6';
  ctx.font = '14px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('Choose a polar hour to explore. Click differences on either panel or navigate with arrow keys.', VIEW_WIDTH / 2, 212);

  // 3 Level Cards with mini painted sky-and-dome previews.
  for (const card of LAYOUT.levelCards) {
    const level = LEVELS[card.index];
    const prog = state.progress[card.index];
    const active = state.levelIndex === card.index;
    const hovered = state.hoveredButton === `level_${card.index}`;

    roundedRect(ctx, card.x, card.y, card.w, card.h, 14);
    ctx.fillStyle = hovered ? '#192f59' : '#112244';
    ctx.fill();
    ctx.strokeStyle = active || hovered ? level.palette.cardAccent : 'rgba(150, 185, 230, 0.30)';
    ctx.lineWidth = active || hovered ? 2.2 : 1.3;
    ctx.stroke();

    // Mini atmospheric banner inside card.
    ctx.save();
    roundedRect(ctx, card.x + 12, card.y + 12, card.w - 24, 114, 10);
    ctx.clip();
    const sky = ctx.createLinearGradient(card.x, card.y + 12, card.x, card.y + 126);
    sky.addColorStop(0, level.palette.skyStops[0]);
    sky.addColorStop(0.55, level.palette.skyStops[2]);
    sky.addColorStop(1, level.palette.skyStops[4]);
    ctx.fillStyle = sky;
    ctx.fillRect(card.x + 12, card.y + 12, card.w - 24, 114);

    // Mini aurora wave.
    const band = level.palette.auroraBands[0];
    ctx.strokeStyle = band.mid;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(card.x + 10, card.y + 56);
    ctx.bezierCurveTo(card.x + 95, card.y + 26, card.x + 195, card.y + 78, card.x + card.w - 10, card.y + 42);
    ctx.stroke();

    // Mini mountain + observatory dome silhouette.
    ctx.fillStyle = level.palette.farPeakShade;
    ctx.beginPath();
    ctx.moveTo(card.x + 12, card.y + 126);
    ctx.lineTo(card.x + 96, card.y + 76);
    ctx.lineTo(card.x + 188, card.y + 126);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = level.palette.midRidgeLit;
    ctx.beginPath();
    ctx.moveTo(card.x + 115, card.y + 126);
    ctx.lineTo(card.x + 216, card.y + 78);
    ctx.lineTo(card.x + card.w - 12, card.y + 126);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = level.palette.domeHighlight;
    ctx.beginPath();
    ctx.arc(card.x + 216, card.y + 84, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = level.palette.windowBright;
    ctx.fillRect(card.x + 208, card.y + 88, 5, 8);
    ctx.fillRect(card.x + 218, card.y + 88, 5, 8);
    ctx.restore();

    // Level tag & title.
    ctx.textAlign = 'left';
    ctx.fillStyle = level.palette.cardAccent;
    ctx.font = 'bold 11px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(`LEVEL ${card.index + 1}`, card.x + 18, card.y + 144);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#dcebff';
    ctx.font = 'bold 11.5px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(`${level.differences.length} DIFFERENCES`, card.x + card.w - 18, card.y + 144);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5f9ff';
    ctx.font = 'bold 19px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(level.title, card.x + 18, card.y + 170);

    ctx.fillStyle = '#9bb6d8';
    ctx.font = '12px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(level.palette.subtitle, card.x + 18, card.y + 194);

    // Stars & best time row.
    for (let s = 0; s < 3; s += 1) {
      drawStarIcon(ctx, card.x + 30 + s * 24, card.y + 224, 9, s < prog.bestStars);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = prog.completed ? '#48f5c0' : '#7f9bc0';
    ctx.font = 'bold 12px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(prog.completed ? `BEST ${formatTimer(prog.bestSeconds)}` : 'PLAY NOW →', card.x + card.w - 18, card.y + 224);

    // Play pill button inside card footer.
    roundedRect(ctx, card.x + 16, card.y + 240, card.w - 32, 24, 7);
    ctx.fillStyle = active ? level.palette.cardAccent : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#071422' : '#e6f2ff';
    ctx.font = 'bold 11.5px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(active ? 'PLAY THIS LEVEL' : 'SELECT LEVEL', card.x + card.w / 2, card.y + 252.5);
  }

  // Resume current game button.
  const rb = LAYOUT.levelResumeBtn;
  const rHover = state.hoveredButton === rb.id;
  roundedRect(ctx, rb.x, rb.y, rb.w, rb.h, 11);
  ctx.fillStyle = rHover ? '#48f5c0' : '#2bc99a';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#061722';
  ctx.font = 'bold 15px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('Continue Playing', rb.x + rb.w / 2, rb.y + rb.h / 2 + 1);
}

function drawPauseOverlay(ctx, state, level) {
  ctx.fillStyle = 'rgba(5, 10, 22, 0.74)';
  ctx.fillRect(0, LAYOUT.hudHeight, VIEW_WIDTH, VIEW_HEIGHT - LAYOUT.hudHeight);

  roundedRect(ctx, 444, 214, 392, 336, 18);
  ctx.fillStyle = '#0f1f3d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 195, 255, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4ef2c4';
  ctx.font = 'bold 12px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`LEVEL ${state.levelIndex + 1} · ${level.title.toUpperCase()}`, VIEW_WIDTH / 2, 254);

  ctx.fillStyle = '#f5f9ff';
  ctx.font = 'bold 30px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 294);

  ctx.fillStyle = '#a8c2e4';
  ctx.font = '14px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`${state.foundIds.length} of ${level.differences.length} found · Time ${formatTimer(state.elapsedSeconds)}`, VIEW_WIDTH / 2, 330);

  for (const btn of LAYOUT.pauseButtons) {
    const hovered = state.hoveredButton === btn.id;
    roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fillStyle = btn.primary
      ? hovered ? '#5af7ca' : '#35d6a7'
      : hovered ? '#243f6e' : '#15294c';
    ctx.fill();
    if (!btn.primary) {
      ctx.strokeStyle = 'rgba(145, 182, 230, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = btn.primary ? '#061722' : '#eaf3ff';
    ctx.font = 'bold 14.5px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
}

function drawWinOverlay(ctx, state) {
  const stats = state.lastWinStats;
  if (!stats) return;

  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  ctx.fillRect(0, LAYOUT.hudHeight, VIEW_WIDTH, VIEW_HEIGHT - LAYOUT.hudHeight);

  roundedRect(ctx, 412, 134, 456, 492, 18);
  const bg = ctx.createLinearGradient(0, 134, 0, 626);
  bg.addColorStop(0, '#12264a');
  bg.addColorStop(1, '#0a162e');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(78, 242, 196, 0.62)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4ef2c4';
  ctx.font = 'bold 13px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`LEVEL ${stats.levelIndex + 1} COMPLETE`, VIEW_WIDTH / 2, 174);

  ctx.fillStyle = '#f5f9ff';
  ctx.font = 'bold 31px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(stats.title, VIEW_WIDTH / 2, 214);

  // 3 Big Golden Stars!
  for (let i = 0; i < 3; i += 1) {
    const sx = VIEW_WIDTH / 2 + (i - 1) * 62;
    const sy = i === 1 ? 274 : 284;
    drawStarIcon(ctx, sx, sy, i === 1 ? 26 : 21, i < stats.stars);
  }

  ctx.fillStyle = '#dcebff';
  ctx.font = '14px "DejaVu Sans", "Liberation Sans", sans-serif';
  ctx.fillText(`All ${stats.totalDiffs} differences spotted under the aurora!`, VIEW_WIDTH / 2, 336);

  // 3 Stat Tiles.
  const statItems = [
    { label: 'TIME', value: formatTimer(stats.elapsedSeconds), color: '#5df5ca' },
    { label: 'MISTAKES', value: String(stats.mistakes), color: stats.mistakes === 0 ? '#5df5ca' : '#ff98a4' },
    { label: 'HINTS USED', value: String(stats.hintsUsed), color: '#ffd96e' },
  ];
  statItems.forEach((item, idx) => {
    const tx = 448 + idx * 132;
    roundedRect(ctx, tx, 368, 120, 86, 12);
    ctx.fillStyle = '#0b1831';
    ctx.fill();
    ctx.strokeStyle = 'rgba(145, 185, 232, 0.30)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#92b0d4';
    ctx.font = 'bold 10.5px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(item.label, tx + 60, 392);
    ctx.fillStyle = item.color;
    ctx.font = 'bold 24px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(item.value, tx + 60, 428);
  });

  // Buttons.
  const hasNext = stats.levelIndex < LEVELS.length - 1;
  const nextLabel = hasNext
    ? `Next: ${LEVELS[stats.levelIndex + 1].title} →`
    : 'Play Again from Level 1 →';

  for (const btn of LAYOUT.winButtons) {
    const hovered = state.hoveredButton === btn.id;
    roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 11);
    ctx.fillStyle = btn.primary
      ? hovered ? '#5dfad0' : '#36d9aa'
      : hovered ? '#243f6e' : '#152a4e';
    ctx.fill();
    if (!btn.primary) {
      ctx.strokeStyle = 'rgba(145, 185, 232, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = btn.primary ? '#061722' : '#eaf3ff';
    ctx.font = btn.primary
      ? 'bold 15.5px "DejaVu Sans", "Liberation Sans", sans-serif'
      : 'bold 13.5px "DejaVu Sans", "Liberation Sans", sans-serif';
    ctx.fillText(btn.id === 'next_level' ? nextLabel : btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
}

/**
 * Render one complete 1280x720 game frame onto `ctx`.
 */
export function renderGameFrame(ctx, state, audioMuted = false) {
  const level = LEVELS[state.levelIndex];
  drawBackdrop(ctx);
  drawTopHud(ctx, state, level, audioMuted);
  drawPanelFrameAndScene(ctx, LAYOUT.leftPanel, level, false, state);
  drawPanelFrameAndScene(ctx, LAYOUT.rightPanel, level, true, state);
  drawCenterDivider(ctx);
  drawFooterBar(ctx, state);

  if (state.screen === SCREEN_LEVELS) {
    drawLevelSelectOverlay(ctx, state);
  } else if (state.screen === SCREEN_PAUSE) {
    drawPauseOverlay(ctx, state, level);
  } else if (state.screen === SCREEN_WIN) {
    drawWinOverlay(ctx, state);
  }
}
