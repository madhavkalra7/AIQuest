// Ellie's voice: the SAME Microsoft Edge neural voice and settings used for the
// pre-generated guided-tour lines (frontend/scripts/gen-voice.ts), so live answers
// sound exactly like the tour. Free, no API key.

import { MsEdgeTTS, OUTPUT_FORMAT, ProsodyOptions } from 'msedge-tts';

export const ELLIE_VOICE = 'en-US-AriaNeural'; // keep in sync with frontend/scripts/gen-voice.ts
const RATE = '+4%';                              // keep in sync with frontend/scripts/gen-voice.ts

/** Strip emoji so the voice doesn't read "rocket" etc. (same rule as the tour generator). */
export function cleanForSpeech(t: string): string {
  return t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}️]/gu, '')
    .replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
}

export async function edgeSpeech(text: string, timeoutMs = 15000): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  const timer = setTimeout(() => tts.close(), timeoutMs);
  try {
    await tts.setMetadata(ELLIE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const opts = new ProsodyOptions();
    opts.rate = RATE;
    const { audioStream } = tts.toStream(cleanForSpeech(text), opts);
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (c: Buffer) => chunks.push(c));
      audioStream.on('end', () => resolve());
      audioStream.on('close', () => resolve());
      audioStream.on('error', reject);
    });
    const audio = Buffer.concat(chunks);
    if (audio.length < 1000) throw new Error('Edge TTS returned no audio');
    return audio;
  } finally {
    clearTimeout(timer);
    tts.close();
  }
}
