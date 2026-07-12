// End-of-rest alert — redundant, calm signals for a phone that isn't in hand:
// a short vibration and a quiet, neutral tone. iOS Safari has no Vibration
// API, so the tone and the visual "rest over" state carry the alert there.

let ctx: AudioContext | null = null;

/**
 * Create/resume the audio context inside a user gesture (logging the set) so
 * browsers allow the tone to play later, when the timer ends on its own.
 */
export function primeRestAlert(): void {
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // No audio available — vibration and the visual state still stand.
  }
}

function tone(at: number, freq: number): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.06, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.55);
}

/** Rest is over. Vibrate where supported, and play the quiet tone. */
export function fireRestAlert(): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate([140, 110, 140]);
  } catch {
    // Vibration is best-effort by design.
  }
  try {
    if (!ctx) primeRestAlert();
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    // A falling fifth, soft and short — settled, not celebratory.
    tone(t, 587.33);
    tone(t + 0.28, 392);
  } catch {
    // Sound is one of three layers; the visual state remains.
  }
}
