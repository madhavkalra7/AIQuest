// One-off generator for Explorer Ellie's voice lines.
// Run:  npm run gen-voice
// Produces public/voice/<hash>.mp3 for every narration line using a free neural
// girl voice (Microsoft Edge TTS — no API key). Re-running only regenerates
// missing files, so it's cheap to run after adding new text.

import { MsEdgeTTS, OUTPUT_FORMAT, ProsodyOptions } from 'msedge-tts';
import { createWriteStream, existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { DASHBOARD_TOUR_TEXT, WORLD6_FINALE_TEXT } from '../src/data/voiceLines';
import { quests } from '../src/data/curriculum';

// ---- keep this hash IN SYNC with src/utils/voice.ts ----
function hashLine(text: string): string {
  const s = text.normalize('NFC').trim();
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const VOICE = 'en-US-AriaNeural'; // bright, expressive young-adult girl
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'public', 'voice');

// Strip emoji so the voice doesn't read "rocket" etc.
const clean = (t: string) => t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}️]/gu, '').replace(/\s+/g, ' ').trim();

function collectLines(): string[] {
  if (process.argv.includes('--world6-only')) return [...WORLD6_FINALE_TEXT];
  const set = new Set<string>();
  DASHBOARD_TOUR_TEXT.forEach((t) => set.add(t));
  WORLD6_FINALE_TEXT.forEach((t) => set.add(t));
  quests.forEach((q) => q.mentorScript.forEach((s) => set.add(s.text)));
  return [...set].filter(Boolean);
}

async function synth(tts: MsEdgeTTS, text: string, outPath: string): Promise<void> {
  const spoken = clean(text);
  if (!spoken) return;
  const opts = new ProsodyOptions();
  opts.rate = '+4%';   // lively but natural; no pitch change keeps it mature
  const { audioStream } = tts.toStream(spoken, opts);
  await new Promise<void>((resolve, reject) => {
    const file = createWriteStream(outPath);
    audioStream.pipe(file);
    audioStream.on('end', () => file.close(() => resolve()));
    audioStream.on('error', reject);
    file.on('error', reject);
  });
}

async function main() {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  const existing = new Set(readdirSync(OUT_DIR));
  const lines = collectLines();

  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  let made = 0, skipped = 0;
  for (const text of lines) {
    const file = `${hashLine(text)}.mp3`;
    if (existing.has(file)) { skipped++; continue; }
    process.stdout.write(`🎙️  ${text.slice(0, 54)}${text.length > 54 ? '…' : ''}\n`);
    try {
      await synth(tts, text, join(OUT_DIR, file));
      made++;
    } catch (e) {
      console.error('   ✗ failed:', (e as Error).message);
    }
  }
  tts.close();
  console.log(`\n✅ Voice done — ${made} generated, ${skipped} already present, ${lines.length} total.`);
  console.log(`   Output: public/voice/`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
