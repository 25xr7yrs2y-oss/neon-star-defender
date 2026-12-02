// Each voice is [waveform, pitch in Hz, end pitch, duration, gain, delay].
const voices = {
  start: [
    ['triangle', 196, 196, .19, .13, 0],
    ['triangle', 293.66, 293.66, .23, .12, .09],
    ['sine', 440, 440, .32, .14, .18],
  ],
  shoot: [['triangle', 470, 165, .065, .059, 0]],
  burst: [
    ['sawtooth', 127, 38, .16, .094, 0],
    ['triangle', 768, 202, .12, .075, .024],
  ],
  dash: [
    ['triangle', 115, 715, .16, .092, 0],
    ['sine', 228, 886, .13, .085, .028],
  ],
  cut: [
    ['triangle', 589, 1120, .16, .11, 0],
    ['sine', 844, 1464, .15, .1, .033],
  ],
  nova: [
    ['sawtooth', 79, 40, .51, .19, 0],
    ['triangle', 223, 880, .42, .13, 0],
    ['sine', 660, 1100, .39, .13, .07],
    ['sine', 983, 220, .44, .08, .2],
  ],
  hit: [
    ['sawtooth', 97, 30, .31, .17, 0],
    ['triangle', 281, 110, .23, .13, .018],
  ],
  pickup: [
    ['sine', 392, 493.88, .12, .098, 0],
    ['triangle', 587.33, 783.99, .22, .116, .054],
    ['sine', 880, 1174.66, .22, .082, .113],
  ],
  wave: [
    ['triangle', 130.81, 130.81, .22, .14, 0],
    ['triangle', 196, 196, .27, .11, .08],
    ['sine', 293.66, 293.66, .35, .1, .16],
  ],
  boss: [
    ['sawtooth', 73.42, 73.42, .33, .11, 0],
    ['triangle', 110, 110, .32, .12, .16],
    ['sawtooth', 65.41, 32.70, .48, .1, .33],
  ],
  over: [
    ['triangle', 349.23, 329.63, .24, .12, 0],
    ['triangle', 261.63, 246.94, .26, .11, .15],
    ['sine', 164.81, 146.83, .55, .14, .34],
  ],
};

export function createAudio() {
  let context;
  let master;
  let ready;
  let muted = false;

  function unlock() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = muted ? 0 : .56;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') ready = context.resume().catch(() => {});
  }

  function play(event) {
    if (!context || muted || !Object.hasOwn(voices, event)) return;
    if (context.state !== 'running') {
      if (event === 'start') ready?.then(() => {
        if (context.state === 'running') play(event);
      });
      return;
    }
    const now = context.currentTime;
    for (const [type, startHz, endHz, duration, strength, delay] of voices[event]) {
      const start = now + delay;
      const end = start + duration;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(startHz, start);
      oscillator.frequency.exponentialRampToValueAtTime(endHz, end);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(strength, start + .009);
      envelope.gain.exponentialRampToValueAtTime(.001, end);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(start);
      oscillator.stop(end);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : .56, context.currentTime, .02);
    return muted;
  }

  return { unlock, play, toggleMute };
}
