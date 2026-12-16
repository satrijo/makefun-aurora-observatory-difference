/**
 * Game state management, difference hit-testing, star rating, and deterministic
 * demo/screenshot staging for Aurora Observatory.
 */

import { LEVELS, PANEL_HEIGHT, PANEL_WIDTH } from './levels.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_LEVELS = 'levels';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';

/** Compute 1-3 star rating from completion time, mistakes, and hints used. */
export function computeStars(level, elapsedSeconds, mistakes, hintsUsed) {
  let score = 3;
  if (mistakes >= 3 || hintsUsed >= 2 || elapsedSeconds > level.parSeconds * 1.45) {
    score = 2;
  }
  if (mistakes >= 6 || hintsUsed >= 3 || elapsedSeconds > level.parSeconds * 2.1) {
    score = 1;
  }
  return score;
}

/** Format elapsed seconds as MM:SS. */
export function formatTimer(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createGameState() {
  const state = {
    screen: SCREEN_PLAY,
    levelIndex: 0,
    foundIds: [],
    mistakes: 0,
    hintsLeft: LEVELS[0].maxHints,
    hintsUsed: 0,
    elapsedSeconds: 0,
    animTime: 0,
    shakeTimer: 0,
    shakePanel: null,
    activeHint: null, // { diffId, x, y, radius, remaining }
    missFlashes: [], // [{ x, y, panel, remaining }]
    foundBursts: [], // [{ x, y, remaining }]
    toast: 'Spot all 7 differences between the two alpine scenes.',
    toastKind: 'info', // 'info' | 'found' | 'miss' | 'hint'
    cursor: {
      x: PANEL_WIDTH * 0.5,
      y: PANEL_HEIGHT * 0.5,
      active: false,
    },
    hoveredButton: null,
    progress: LEVELS.map(() => ({ completed: false, bestStars: 0, bestSeconds: null })),
    lastWinStats: null,
    staticShotMode: false,
  };

  function currentLevel() {
    return LEVELS[state.levelIndex];
  }

  function loadLevel(index, keepScreen = false) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const level = LEVELS[safeIdx];
    state.levelIndex = safeIdx;
    state.foundIds = [];
    state.mistakes = 0;
    state.hintsLeft = level.maxHints;
    state.hintsUsed = 0;
    state.elapsedSeconds = 0;
    state.shakeTimer = 0;
    state.shakePanel = null;
    state.activeHint = null;
    state.missFlashes = [];
    state.foundBursts = [];
    state.toast = `Level ${safeIdx + 1}: ${level.title} — Spot all ${level.differences.length} differences.`;
    state.toastKind = 'info';
    state.lastWinStats = null;
    if (!keepScreen) {
      state.screen = SCREEN_PLAY;
    }
  }

  function remainingCount() {
    return currentLevel().differences.length - state.foundIds.length;
  }

  /**
   * Inspect panel coordinates (px, py) on either left ('left') or right ('right') panel.
   * Returns { outcome: 'found' | 'already' | 'miss', diff?: object, won?: boolean }.
   */
  function inspectSpot(px, py, panelSide) {
    if (state.screen !== SCREEN_PLAY) return { outcome: 'ignored' };
    const level = currentLevel();

    // Check unfound differences first, choosing the closest match inside radius.
    let bestDiff = null;
    let bestDist = Infinity;
    for (const diff of level.differences) {
      const dist = Math.hypot(px - diff.x, py - diff.y);
      if (dist <= diff.radius + 6) {
        if (state.foundIds.includes(diff.id)) {
          return { outcome: 'already', diff };
        }
        if (dist < bestDist) {
          bestDist = dist;
          bestDiff = diff;
        }
      }
    }

    if (bestDiff) {
      state.foundIds.push(bestDiff.id);
      state.foundBursts.push({ x: bestDiff.x, y: bestDiff.y, remaining: 0.75 });
      if (state.activeHint && state.activeHint.diffId === bestDiff.id) {
        state.activeHint = null;
      }
      state.toast = `Found: ${bestDiff.label}`;
      state.toastKind = 'found';

      const won = state.foundIds.length >= level.differences.length;
      if (won) {
        const stars = computeStars(level, state.elapsedSeconds, state.mistakes, state.hintsUsed);
        const rec = state.progress[state.levelIndex];
        rec.completed = true;
        rec.bestStars = Math.max(rec.bestStars, stars);
        if (rec.bestSeconds === null || state.elapsedSeconds < rec.bestSeconds) {
          rec.bestSeconds = state.elapsedSeconds;
        }
        state.lastWinStats = {
          levelIndex: state.levelIndex,
          title: level.title,
          elapsedSeconds: state.elapsedSeconds,
          mistakes: state.mistakes,
          hintsUsed: state.hintsUsed,
          stars,
          totalDiffs: level.differences.length,
        };
        state.screen = SCREEN_WIN;
        state.toast = `${level.title} complete! Earned ${stars} of 3 stars.`;
      }
      return { outcome: 'found', diff: bestDiff, won };
    }

    // Wrong spot: record mistake, penalty flash, and subtle panel shake.
    state.mistakes += 1;
    state.shakeTimer = 0.32;
    state.shakePanel = panelSide;
    state.missFlashes.push({ x: px, y: py, panel: panelSide, remaining: 0.65 });
    state.toast = 'No difference there — study both panels closely (+1 mistake).';
    state.toastKind = 'miss';
    return { outcome: 'miss' };
  }

  function triggerHint() {
    if (state.screen !== SCREEN_PLAY) return false;
    if (state.hintsLeft <= 0) {
      state.toast = 'No hints left on this level.';
      state.toastKind = 'miss';
      return false;
    }
    const level = currentLevel();
    const unfound = level.differences.find((d) => !state.foundIds.includes(d.id));
    if (!unfound) return false;

    state.hintsLeft -= 1;
    state.hintsUsed += 1;
    state.activeHint = {
      diffId: unfound.id,
      x: unfound.x,
      y: unfound.y,
      radius: unfound.radius + 10,
      remaining: 4.0,
    };
    state.toast = `Hint active: inspect the glowing golden ring (${state.hintsLeft} left).`;
    state.toastKind = 'hint';
    return true;
  }

  function togglePause() {
    if (state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSE;
      state.toast = 'Game paused. Press P or click Resume to continue.';
      state.toastKind = 'info';
    } else if (state.screen === SCREEN_PAUSE) {
      state.screen = SCREEN_PLAY;
      state.toast = 'Resumed — keep spotting differences!';
      state.toastKind = 'info';
    }
  }

  function openLevels() {
    state.screen = SCREEN_LEVELS;
  }

  function moveCursor(dx, dy) {
    if (state.screen !== SCREEN_PLAY) return;
    state.cursor.active = true;
    state.cursor.x = Math.max(18, Math.min(PANEL_WIDTH - 18, state.cursor.x + dx));
    state.cursor.y = Math.max(18, Math.min(PANEL_HEIGHT - 18, state.cursor.y + dy));
  }

  function step(dt) {
    const clamped = Math.min(0.1, Math.max(0, dt));
    state.animTime += clamped;
    if (state.screen === SCREEN_PLAY && !state.staticShotMode) {
      state.elapsedSeconds += clamped;
    }
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - clamped);
      if (state.shakeTimer === 0) state.shakePanel = null;
    }
    if (state.activeHint && !state.staticShotMode) {
      state.activeHint.remaining -= clamped;
      if (state.activeHint.remaining <= 0) state.activeHint = null;
    }
    for (let i = state.missFlashes.length - 1; i >= 0; i -= 1) {
      state.missFlashes[i].remaining -= clamped;
      if (state.missFlashes[i].remaining <= 0) state.missFlashes.splice(i, 1);
    }
    for (let i = state.foundBursts.length - 1; i >= 0; i -= 1) {
      state.foundBursts[i].remaining -= clamped;
      if (state.foundBursts[i].remaining <= 0) state.foundBursts.splice(i, 1);
    }
  }

  /**
   * Apply deterministic URL query state for ?demo=1 or ?shot=cover|levels|level2|win.
   * Ensures reproducible screenshots with realistic mid-game, level-select, and win frames.
   */
  function applyQueryState(search) {
    const params = new URLSearchParams(search || '');
    const demo = params.get('demo');
    const shot = params.get('shot');
    const mode = shot || (demo === '1' || demo === 'true' ? 'cover' : null);
    if (!mode) return false;

    state.staticShotMode = true;
    state.animTime = 2.4;

    if (mode === 'cover') {
      loadLevel(0);
      const level = LEVELS[0];
      state.foundIds = [...level.demoPreFound];
      state.elapsedSeconds = 74;
      state.mistakes = 1;
      state.hintsLeft = 3;
      state.toast = 'Found: Red fox moved along the snowbank — 4 differences remain!';
      state.toastKind = 'found';
      return true;
    }

    if (mode === 'levels' || mode === 'start') {
      loadLevel(0, true);
      state.progress[0] = { completed: true, bestStars: 3, bestSeconds: 82 };
      state.progress[1] = { completed: true, bestStars: 2, bestSeconds: 118 };
      state.foundIds = [...LEVELS[0].demoPreFound];
      state.screen = SCREEN_LEVELS;
      return true;
    }

    if (mode === 'level2' || mode === 'midnight') {
      loadLevel(1);
      const level = LEVELS[1];
      state.foundIds = [...level.demoPreFound];
      state.elapsedSeconds = 96;
      state.mistakes = 1;
      state.hintsLeft = 2;
      state.hintsUsed = 1;
      const hintTarget = level.differences.find((d) => d.id === 'mid_owl');
      state.activeHint = {
        diffId: hintTarget.id,
        x: hintTarget.x,
        y: hintTarget.y,
        radius: hintTarget.radius + 10,
        remaining: 2.6,
      };
      state.toast = 'Hint active: inspect the glowing golden ring (2 hints left).';
      state.toastKind = 'hint';
      return true;
    }

    if (mode === 'win' || mode === 'end') {
      loadLevel(0);
      const level = LEVELS[0];
      state.foundIds = level.differences.map((d) => d.id);
      state.elapsedSeconds = 88;
      state.mistakes = 0;
      state.hintsLeft = 2;
      state.hintsUsed = 1;
      state.progress[0] = { completed: true, bestStars: 3, bestSeconds: 88 };
      state.lastWinStats = {
        levelIndex: 0,
        title: level.title,
        elapsedSeconds: 88,
        mistakes: 0,
        hintsUsed: 1,
        stars: 3,
        totalDiffs: level.differences.length,
      };
      state.screen = SCREEN_WIN;
      state.toast = 'Dusk Aurora complete! Earned 3 of 3 stars.';
      state.toastKind = 'found';
      return true;
    }

    return false;
  }

  return {
    state,
    currentLevel,
    loadLevel,
    remainingCount,
    inspectSpot,
    triggerHint,
    togglePause,
    openLevels,
    moveCursor,
    step,
    applyQueryState,
  };
}
