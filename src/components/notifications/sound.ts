/**
 * The notification chime, synthesised with the Web Audio API so there's no sound file to ship.
 * Browsers only allow audio after the user has interacted with the page, so the audio context
 * is created (or resumed) on the first click or key press.
 */
let ctx: AudioContext | null = null;

function context() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

/** Call once on mount: unlocks audio at the first user gesture. */
export function unlockAudioOnGesture() {
  const unlock = () => {
    void context()?.resume();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  return unlock;
}

/** A short two-note chime. Silently does nothing if audio isn't available or still locked. */
export function playChime() {
  const ac = context();
  if (!ac || ac.state !== "running") return;
  const now = ac.currentTime;
  [880, 1318.5].forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const t = now + i * 0.12;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.55);
  });
}

const SOUND_KEY = "sfa:notification-sound";
export const soundEnabled = () => typeof window !== "undefined" && localStorage.getItem(SOUND_KEY) !== "off";
export const setSoundEnabled = (on: boolean) => localStorage.setItem(SOUND_KEY, on ? "on" : "off");

/**
 * With several tabs open, only the first tab to see a notification plays the chime.
 * Returns true for that tab.
 */
export function claimChime(notificationId: string) {
  try {
    const key = "sfa:last-chime";
    if (localStorage.getItem(key) === notificationId) return false;
    localStorage.setItem(key, notificationId);
  } catch {
    // Storage blocked: play anyway.
  }
  return true;
}
