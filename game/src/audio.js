/**
 * Muted-safe WebAudio synthesizer for Aurora Observatory.
 * Produces soft crystalline chimes, subtle wooden error taps, hint pulses,
 * and an aurora victory chord without external sound files.
 */

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, startOffset, duration, type, gainPeak, endFreq) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const now = audio.currentTime + startOffset;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted environments.
    }
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playFound(foundCount) {
      const base = 523.25 * Math.pow(1.06, Math.min(foundCount, 9));
      playTone(base, 0, 0.24, 'triangle', 0.12);
      playTone(base * 1.5, 0.07, 0.34, 'sine', 0.11);
    },
    playMiss() {
      playTone(175, 0, 0.16, 'sawtooth', 0.06, 115);
    },
    playHint() {
      playTone(659.25, 0, 0.20, 'sine', 0.08);
      playTone(880, 0.09, 0.28, 'sine', 0.09);
      playTone(1174.66, 0.18, 0.35, 'triangle', 0.07);
    },
    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, idx) => {
        playTone(freq, idx * 0.085, 0.52, 'triangle', 0.10);
      });
    },
    playClick() {
      playTone(440, 0, 0.07, 'sine', 0.05);
    },
  };
}
