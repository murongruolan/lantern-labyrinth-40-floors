export class LanternSound {
  constructor() { this.enabled = false; this.context = null; }
  unlock() {
    if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)();
    if (this.context.state === 'suspended') this.context.resume();
  }
  tone(frequency, duration = 0.12, wave = 'sine', delay = 0, volume = 0.04) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(volume, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(envelope).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }
  play(event) {
    if (event === 'step') { if (Math.random() < 0.45) this.tone(90 + Math.random() * 30, 0.045, 'triangle', 0, 0.012); return; }
    if (event === 'hurt' || event === 'death') { this.tone(80, 0.3, 'sawtooth', 0, 0.025); return; }
    const notes = event === 'complete' ? [261.63, 329.63, 392, 523.25, 659.25] : event === 'key' || event === 'relic' ? [523.25, 659.25, 783.99] : event === 'pulse' ? [196, 392, 784] : [220, 330];
    notes.forEach((note, i) => this.tone(note, 0.32, 'sine', i * 0.085));
  }
}
