// All sound is synthesized with WebAudio: no audio files, no network, nothing to load.
// A soft plucked loop plays under the run (faster as the turkey speeds up), and short effects
// mark jumps, corn, hits, the farmer's shouts and the win/lose stings. Audio only starts after
// the player's first gesture, as browsers require, and M mutes everything.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  let tempo = 0.42;

  /** Pentatonic pluck pattern, warm and a little comic. */
  const MELODY = [392, 440, 523, 587, 659, 523, 440, 392, 330, 392, 440, 523];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function pluck(freq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.5, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(t0);
    osc.stop(t0 + 0.4);
  }

  function startMusic() {
    if (!ctx || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      pluck(MELODY[musicStep % MELODY.length]);
      if (musicStep % 4 === 2) pluck(MELODY[musicStep % MELODY.length] / 2);
      musicStep += 1;
    }, tempo * 1000);
  }

  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      startMusic();
    },
    setTempo(secondsPerBeat) {
      tempo = secondsPerBeat;
      if (musicTimer) {
        stopMusic();
        startMusic();
      }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(300, 0.16, 'sine', 0.25, 0, 620);
    },
    slide() {
      tone(500, 0.12, 'sine', 0.12, 0, 260);
    },
    corn(combo) {
      const base = 660 + Math.min(combo, 8) * 40;
      tone(base, 0.12, 'sine', 0.22);
      tone(base * 1.5, 0.14, 'sine', 0.15, 0.05);
    },
    feather() {
      tone(523, 0.12, 'sine', 0.22);
      tone(659, 0.12, 'sine', 0.22, 0.08);
      tone(784, 0.2, 'sine', 0.22, 0.16);
    },
    hit() {
      tone(140, 0.25, 'square', 0.25, 0, 60);
      tone(90, 0.3, 'sawtooth', 0.18, 0, 45);
    },
    gobble() {
      tone(520, 0.07, 'square', 0.16);
      tone(420, 0.07, 'square', 0.16, 0.08);
      tone(520, 0.09, 'square', 0.16, 0.16);
    },
    shout() {
      tone(180, 0.22, 'square', 0.22, 0, 320);
      tone(240, 0.18, 'square', 0.18, 0.05, 360);
    },
    trip() {
      tone(400, 0.1, 'square', 0.2, 0, 150);
      tone(300, 0.12, 'square', 0.2, 0.1, 120);
      tone(200, 0.2, 'square', 0.2, 0.22, 80);
    },
    hide() {
      tone(800, 0.15, 'sine', 0.08, 0, 300);
    },
    spotted() {
      tone(880, 0.1, 'square', 0.2);
      tone(880, 0.1, 'square', 0.2, 0.12);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, i * 0.13));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.22, i * 0.15));
    },
    stage() {
      tone(523, 0.12, 'triangle', 0.2);
      tone(784, 0.2, 'triangle', 0.2, 0.1);
    },
  };
}
