/**
 * Aurora Observatory — Main browser entry point.
 * Wires levels, procedural Canvas2D scene rendering, state machine, HUD overlays,
 * pointer/keyboard input, and muted-safe WebAudio effects with HiDPI scaling.
 */

import './levels.js';
import './scene.js';
import { createGameState } from './state.js';
import { renderGameFrame, VIEW_HEIGHT, VIEW_WIDTH } from './hud.js';
import { attachInputHandlers } from './input.js';
import { createAudioEngine } from './audio.js';

function bootAuroraObservatory() {
  const canvas = document.getElementById('game');
  const statusEl = document.getElementById('status');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const game = createGameState();
  const audio = createAudioEngine();

  // Support deterministic ?demo=1 and ?shot=cover|levels|level2|win states.
  game.applyQueryState(window.location.search);

  let viewport = { scale: 1, offsetX: 0, offsetY: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT };

  function resizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(320, window.innerWidth);
    const cssH = Math.max(240, window.innerHeight);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const scale = Math.min(cssW / VIEW_WIDTH, cssH / VIEW_HEIGHT);
    const offsetX = (cssW - VIEW_WIDTH * scale) * 0.5;
    const offsetY = (cssH - VIEW_HEIGHT * scale) * 0.5;
    viewport = { scale, offsetX, offsetY, width: cssW, height: cssH, dpr };
  }

  function screenToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - viewport.offsetX) / viewport.scale;
    const y = (clientY - rect.top - viewport.offsetY) / viewport.scale;
    return { x, y };
  }

  const input = attachInputHandlers({
    canvas,
    game,
    audio,
    screenToLogical,
    onStatus(message) {
      if (statusEl) statusEl.textContent = message;
    },
  });

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let lastTime = performance.now();

  function frame(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    input.stepKeyboardCursor(dt);
    game.step(dt);

    ctx.save();
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    ctx.fillStyle = '#070d1c';
    ctx.fillRect(0, 0, viewport.width, viewport.height);
    ctx.translate(viewport.offsetX, viewport.offsetY);
    ctx.scale(viewport.scale, viewport.scale);
    renderGameFrame(ctx, game.state, audio.isMuted());
    ctx.restore();

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootAuroraObservatory();
