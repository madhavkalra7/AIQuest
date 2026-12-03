import { Router, Request, Response } from 'express';
import { askEllie, LIMITS } from '../tutor/ellie';
import { hasOpenAI, speech } from '../ai/openai';
import { createRateLimiter } from '../utils/rateLimit';
import { CHUNKS } from '../tutor/retriever';
import { cleanForSpeech, edgeSpeech, ELLIE_VOICE } from '../ai/edgeVoice';

const router = Router();
const askLimited = createRateLimiter(20, 60_000);
const speakLimited = createRateLimiter(25, 60_000);

router.get('/status', (_req: Request, res: Response) => {
  res.json({ chunks: CHUNKS.length, llm: hasOpenAI(), voice: ELLIE_VOICE });
});

function validateAsk(req: Request, res: Response): { question: string; history?: any[] } | null {
  const { question, history } = req.body || {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'QUESTION IS REQUIRED' });
    return null;
  }
  if (question.length > LIMITS.question) {
    res.status(400).json({ error: `KEEP YOUR QUESTION UNDER ${LIMITS.question} CHARACTERS` });
    return null;
  }
  if (history !== undefined && (!Array.isArray(history) || history.length > 20)) {
    res.status(400).json({ error: 'INVALID HISTORY' });
    return null;
  }
  if (askLimited(req.ip || 'unknown')) {
    res.status(429).json({ error: 'ELLIE NEEDS A SHORT BREAK. TRY AGAIN IN A MINUTE.' });
    return null;
  }
  return { question, history };
}

router.post('/ask', async (req: Request, res: Response): Promise<void> => {
  const body = validateAsk(req, res);
  if (!body) return;
  try {
    res.json({ reply: await askEllie(body) });
  } catch (err) {
    console.error('[tutor] ask failed:', err);
    res.status(500).json({ error: 'ELLIE GOT CONFUSED. PLEASE TRY AGAIN.' });
  }
});

/**
 * Same as /ask, but streams Ellie's progress as newline-delimited JSON so the
 * Thinking panel can fill in live: {"type":"safety"...}\n{"type":"retrieval"...}\n ... {"type":"done","reply":{...}}
 */
router.post('/ask/stream', async (req: Request, res: Response): Promise<void> => {
  const body = validateAsk(req, res);
  if (!body) return;
  res.status(200).set({
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const write = (obj: unknown) => { if (!res.writableEnded) res.write(JSON.stringify(obj) + '\n'); };
  try {
    const reply = await askEllie(body, undefined, e => write(e));
    write({ type: 'done', reply });
  } catch (err) {
    console.error('[tutor] stream failed:', err);
    write({ type: 'error', error: 'ELLIE GOT CONFUSED. PLEASE TRY AGAIN.' });
  }
  res.end();
});

/** Ellie's voice: same Edge neural voice as the guided tour; OpenAI TTS as backup; the client falls back to the browser voice. */
router.post('/speak', async (req: Request, res: Response): Promise<void> => {
  const { text } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 800) {
    res.status(400).json({ error: 'TEXT IS REQUIRED (MAX 800 CHARACTERS)' });
    return;
  }
  if (speakLimited(req.ip || 'unknown')) {
    res.status(429).json({ error: 'VOICE IS COOLING DOWN' });
    return;
  }
  const spoken = cleanForSpeech(text);
  if (!spoken) {
    res.status(400).json({ error: 'NOTHING TO SAY' });
    return;
  }
  let audio: Buffer | null = null;
  let engine = 'edge';
  try {
    audio = await edgeSpeech(spoken);
  } catch (err) {
    console.warn('[tutor] edge voice failed, trying OpenAI TTS:', String((err as Error)?.message || err).slice(0, 120));
    if (hasOpenAI()) {
      try { audio = await speech(spoken); engine = 'openai'; } catch (e) { console.error('[tutor] OpenAI TTS failed:', e); }
    }
  }
  if (!audio) {
    res.status(502).json({ error: 'VOICE UNAVAILABLE' });
    return;
  }
  res.set({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', 'X-Voice-Engine': engine }).send(audio);
});

export default router;
