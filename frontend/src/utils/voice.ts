// Voice narration for Explorer Ellie. Audio is PRE-GENERATED (see
// scripts/gen-voice.ts) into public/voice/<hash>.mp3 using a neural girl voice,
// so playback is instant, offline and identical on every device — no runtime TTS.
// The generator and the player derive the same filename from the exact text via
// hashLine(), so a line only speaks if its file was generated.

/** Deterministic djb2 hash → base36. Must match the generator exactly. */
export function hashLine(text: string): string {
  const s = text.normalize('NFC').trim();
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function voiceSrc(text: string): string {
  return `/voice/${hashLine(text)}.mp3`;
}

const MUTE_KEY = 'aiquest_voice_muted';
export function isVoiceMuted(): boolean {
  return localStorage.getItem(MUTE_KEY) === '1';
}
export function setVoiceMuted(muted: boolean) {
  localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

let current: HTMLAudioElement | null = null;

/** Stop whatever is currently speaking. */
export function stopVoice() {
  if (current) {
    current.pause();
    current.src = '';
    current = null;
  }
}

/**
 * Speak a line. Returns the audio element (or null if muted / unsupported) so the
 * caller can sync captions to its duration. Missing files fail silently.
 */
export function speak(text: string, onReady?: (audio: HTMLAudioElement) => void): HTMLAudioElement | null {
  stopVoice();
  if (isVoiceMuted() || !text) return null;
  const audio = new Audio(voiceSrc(text));
  audio.preload = 'auto';
  current = audio;
  if (onReady) audio.addEventListener('loadedmetadata', () => onReady(audio), { once: true });
  audio.play().catch(() => { /* autoplay blocked until a user gesture — ignored */ });
  return audio;
}
