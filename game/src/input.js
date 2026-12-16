/**
 * Pointer and keyboard input controller for Aurora Observatory.
 * Maps screen clicks/moves into the 1280x720 logical playfield and binds
 * full keyboard play (Arrows/WASD cursor, Enter/Space mark, H/P/R/L/M shortcuts).
 */

import { LEVELS } from './levels.js';
import { LAYOUT } from './hud.js';
import { SCREEN_LEVELS, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_WIN } from './state.js';

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInputHandlers({ canvas, game, audio, screenToLogical, onStatus }) {
  const heldKeys = new Set();

  function announce(msg) {
    if (onStatus && msg) onStatus(msg);
  }

  function handleInspect(px, py, side) {
    const res = game.inspectSpot(px, py, side);
    if (res.outcome === 'found') {
      if (res.won) audio.playWin();
      else audio.playFound(game.state.foundIds.length);
      announce(game.state.toast);
    } else if (res.outcome === 'miss') {
      audio.playMiss();
      announce(game.state.toast);
    }
  }

  function activateHudButton(id) {
    if (id === 'hint') {
      if (game.triggerHint()) audio.playHint();
      else audio.playMiss();
      announce(game.state.toast);
      return;
    }
    if (id === 'levels') {
      audio.playClick();
      if (game.state.screen === SCREEN_LEVELS) game.state.screen = SCREEN_PLAY;
      else game.openLevels();
      return;
    }
    if (id === 'pause') {
      audio.playClick();
      game.togglePause();
      announce(game.state.toast);
      return;
    }
    if (id === 'restart') {
      audio.playClick();
      game.loadLevel(game.state.levelIndex);
      announce(game.state.toast);
      return;
    }
    if (id === 'mute') {
      audio.toggleMute();
      announce(audio.isMuted() ? 'Audio muted.' : 'Audio enabled.');
    }
  }

  function hitTestHover(lx, ly) {
    const screen = game.state.screen;
    for (const btn of LAYOUT.hudButtons) {
      if (pointInRect(lx, ly, btn)) return btn.id;
    }
    if (screen === SCREEN_LEVELS) {
      for (const card of LAYOUT.levelCards) {
        if (pointInRect(lx, ly, card)) return `level_${card.index}`;
      }
      if (pointInRect(lx, ly, LAYOUT.levelResumeBtn)) return LAYOUT.levelResumeBtn.id;
      return null;
    }
    if (screen === SCREEN_PAUSE) {
      for (const btn of LAYOUT.pauseButtons) {
        if (pointInRect(lx, ly, btn)) return btn.id;
      }
      return null;
    }
    if (screen === SCREEN_WIN) {
      for (const btn of LAYOUT.winButtons) {
        if (pointInRect(lx, ly, btn)) return btn.id;
      }
      return null;
    }
    return null;
  }

  function onPointerMove(ev) {
    const { x, y } = screenToLogical(ev.clientX, ev.clientY);
    const hovered = hitTestHover(x, y);
    game.state.hoveredButton = hovered;
    const overPanel =
      game.state.screen === SCREEN_PLAY &&
      (pointInRect(x, y, LAYOUT.leftPanel) || pointInRect(x, y, LAYOUT.rightPanel));
    canvas.style.cursor = hovered ? 'pointer' : overPanel ? 'crosshair' : 'default';
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    const { x, y } = screenToLogical(ev.clientX, ev.clientY);
    game.state.cursor.active = false;

    // Top HUD buttons work from any screen.
    for (const btn of LAYOUT.hudButtons) {
      if (pointInRect(x, y, btn)) {
        activateHudButton(btn.id);
        return;
      }
    }

    const screen = game.state.screen;
    if (screen === SCREEN_LEVELS) {
      for (const card of LAYOUT.levelCards) {
        if (pointInRect(x, y, card)) {
          audio.playClick();
          game.loadLevel(card.index);
          announce(game.state.toast);
          return;
        }
      }
      if (pointInRect(x, y, LAYOUT.levelResumeBtn)) {
        audio.playClick();
        game.state.screen = SCREEN_PLAY;
        return;
      }
      return;
    }

    if (screen === SCREEN_PAUSE) {
      for (const btn of LAYOUT.pauseButtons) {
        if (pointInRect(x, y, btn)) {
          audio.playClick();
          if (btn.id === 'resume') game.togglePause();
          else if (btn.id === 'restart') game.loadLevel(game.state.levelIndex);
          else if (btn.id === 'levels') game.openLevels();
          announce(game.state.toast);
          return;
        }
      }
      return;
    }

    if (screen === SCREEN_WIN) {
      for (const btn of LAYOUT.winButtons) {
        if (pointInRect(x, y, btn)) {
          audio.playClick();
          if (btn.id === 'next_level') {
            const nextIdx = (game.state.levelIndex + 1) % LEVELS.length;
            game.loadLevel(nextIdx);
          } else if (btn.id === 'replay') {
            game.loadLevel(game.state.levelIndex);
          } else if (btn.id === 'levels') {
            game.openLevels();
          }
          announce(game.state.toast);
          return;
        }
      }
      return;
    }

    // Main playfield: clicking EITHER panel inspects that scene coordinate.
    if (pointInRect(x, y, LAYOUT.leftPanel)) {
      handleInspect(x - LAYOUT.leftPanel.x, y - LAYOUT.leftPanel.y, 'left');
      return;
    }
    if (pointInRect(x, y, LAYOUT.rightPanel)) {
      handleInspect(x - LAYOUT.rightPanel.x, y - LAYOUT.rightPanel.y, 'right');
    }
  }

  function onKeyDown(ev) {
    const key = ev.key;
    const lower = key.toLowerCase();

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
      ev.preventDefault();
    }

    heldKeys.add(lower);

    if (lower === 'h') {
      activateHudButton('hint');
      return;
    }
    if (lower === 'p') {
      activateHudButton('pause');
      return;
    }
    if (lower === 'r') {
      activateHudButton('restart');
      return;
    }
    if (lower === 'm') {
      activateHudButton('mute');
      return;
    }
    if (lower === 'l' || key === 'Escape') {
      if (game.state.screen === SCREEN_PAUSE) {
        game.togglePause();
      } else {
        activateHudButton('levels');
      }
      return;
    }

    if (game.state.screen === SCREEN_LEVELS && ['1', '2', '3'].includes(key)) {
      audio.playClick();
      game.loadLevel(Number(key) - 1);
      announce(game.state.toast);
      return;
    }

    if (key === 'Enter' || key === ' ') {
      if (game.state.screen === SCREEN_PLAY) {
        game.state.cursor.active = true;
        handleInspect(game.state.cursor.x, game.state.cursor.y, 'right');
      } else if (game.state.screen === SCREEN_PAUSE) {
        audio.playClick();
        game.togglePause();
      } else if (game.state.screen === SCREEN_WIN) {
        audio.playClick();
        game.loadLevel((game.state.levelIndex + 1) % LEVELS.length);
      } else if (game.state.screen === SCREEN_LEVELS) {
        audio.playClick();
        game.state.screen = SCREEN_PLAY;
      }
    }
  }

  function onKeyUp(ev) {
    heldKeys.delete(ev.key.toLowerCase());
  }

  function stepKeyboardCursor(dt) {
    if (game.state.screen !== SCREEN_PLAY) return;
    let dx = 0;
    let dy = 0;
    if (heldKeys.has('arrowleft') || heldKeys.has('a')) dx -= 1;
    if (heldKeys.has('arrowright') || heldKeys.has('d')) dx += 1;
    if (heldKeys.has('arrowup') || heldKeys.has('w')) dy -= 1;
    if (heldKeys.has('arrowdown') || heldKeys.has('s')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const speed = heldKeys.has('shift') ? 130 : 285;
      const len = Math.hypot(dx, dy);
      game.moveCursor((dx / len) * speed * dt, (dy / len) * speed * dt);
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    stepKeyboardCursor,
    destroy() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
