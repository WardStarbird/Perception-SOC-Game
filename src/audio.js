const CUES = new Set(['mark', 'shot', 'pulse', 'shield', 'repair', 'swarm', 'hit', 'chapter', 'win', 'lose']);

export function createSoundscape() {
  let context;
  let master;
  let enabled = false;
  let paused = true;
  const lastCue = new Map();

  function updateMix() {
    if (!master) return;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(enabled && !paused ? 0.4 : 0, now, 0.06);
  }

  function note(frequency, duration, volume, type = 'sine', delay = 0, destination = frequency) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(destination, start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.addEventListener('ended', () => { oscillator.disconnect(); envelope.disconnect(); }, { once: true });
  }

  function initialize() {
    if (!globalThis.AudioContext) throw new Error('This browser does not support Web Audio.');
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const room = context.createBiquadFilter();
    room.type = 'lowpass';
    room.frequency.value = 180;
    const roomGain = context.createGain();
    roomGain.gain.value = 0.018;
    room.connect(roomGain);
    roomGain.connect(master);
    for (const frequency of [55, 82.4]) {
      const oscillator = context.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.connect(room);
      oscillator.start();
    }
  }

  return {
    get enabled() { return enabled; },
    async setEnabled(value) {
      if (value) {
        if (!context) initialize();
        await context.resume();
      }
      enabled = Boolean(value);
      updateMix();
      return enabled;
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      updateMix();
    },
    cue(kind) {
      if (!CUES.has(kind)) throw new RangeError(`Unknown sound cue: ${kind}`);
      if (!enabled || paused || context.state !== 'running') return;
      const now = context.currentTime;
      const interval = kind === 'shot' ? 0.09 : 0.3;
      if (now - (lastCue.get(kind) ?? -Infinity) < interval) return;
      lastCue.set(kind, now);
      if (kind === 'shot') note(520, 0.065, 0.045, 'triangle', 0, 130);
      if (kind === 'mark') { note(660, 0.12, 0.07); note(990, 0.15, 0.05, 'sine', 0.07); }
      if (kind === 'pulse') { note(180, 0.45, 0.11, 'triangle', 0, 42); note(720, 0.22, 0.045, 'sine', 0, 80); }
      if (kind === 'shield') { note(390, 0.24, 0.06, 'sine', 0, 780); note(1170, 0.35, 0.025); }
      if (kind === 'repair') for (const [index, frequency] of [392, 494, 587].entries()) note(frequency, 0.3, 0.055, 'sine', index * 0.085);
      if (kind === 'swarm') for (let index = 0; index < 5; index++) note(110 + index * 55, 0.35, 0.065, 'triangle', index * 0.065, 440 + index * 55);
      if (kind === 'hit') note(105, 0.13, 0.07, 'triangle', 0, 52);
      if (kind === 'chapter') { note(330, 0.4, 0.055); note(495, 0.45, 0.04, 'sine', 0.15); }
      if (kind === 'win') for (const [index, frequency] of [262, 330, 392, 523].entries()) note(frequency, 1.2, 0.055, 'sine', index * 0.12);
      if (kind === 'lose') { note(220, 0.7, 0.065, 'triangle', 0, 110); note(165, 0.9, 0.045, 'sine', 0.12, 82.5); }
    },
  };
}
