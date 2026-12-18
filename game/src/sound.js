// Tiny synthesized sound effects (WebAudio oscillators, no audio files):
// card slide, hit thump, shield chime, heal arpeggio, win/lose stingers.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw() { tone(520, 0.09, 'triangle', 0.05, 760); },
  play() { tone(340, 0.14, 'triangle', 0.09, 620); },
  hit(big = false) { tone(big ? 130 : 180, 0.22, 'sawtooth', 0.14, 60); tone(90, 0.28, 'sine', 0.18, 45); },
  shield() { tone(880, 0.18, 'sine', 0.08); tone(1320, 0.24, 'sine', 0.06, null, 0.06); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, null, i * 0.09)); },
  poison() { tone(300, 0.3, 'square', 0.04, 140); },
  resonance() { [660, 880, 1100].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, null, i * 0.07)); },
  turn() { tone(440, 0.12, 'triangle', 0.06, 560); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.1, null, i * 0.18)); },
  click() { tone(700, 0.06, 'triangle', 0.05); },
};
