import { Router, Request, Response } from 'express';
import { callerFromEnv, LIMITS, reviewPrompt } from '../coach/promptCoach';

const router = Router();

// Simple in-memory rate limit: protects the OpenAI key from abuse.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, number[]>();

export function rateLimited(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) || []).filter(t => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

router.post('/review', async (req: Request, res: Response): Promise<void> => {
  const { questId, prompt, inputText, contextText } = req.body || {};

  if (typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'PROMPT TEXT IS REQUIRED' });
    return;
  }
  if (prompt.length > LIMITS.prompt
    || (inputText !== undefined && (typeof inputText !== 'string' || inputText.length > LIMITS.inputText))
    || (contextText !== undefined && (typeof contextText !== 'string' || contextText.length > LIMITS.contextText))) {
    res.status(400).json({ error: 'PROMPT, INPUT OR CONTEXT IS TOO LONG' });
    return;
  }
  if (questId !== undefined && (typeof questId !== 'string' || !/^w\d+-m\d+$/.test(questId))) {
    res.status(400).json({ error: 'INVALID QUEST ID' });
    return;
  }

  if (rateLimited(req.ip || 'unknown')) {
    res.status(429).json({ error: 'COACH IS COOLING DOWN. TRY AGAIN IN A MINUTE.' });
    return;
  }

  const { caller, model } = callerFromEnv();
  const result = await reviewPrompt({ questId, prompt, inputText, contextText }, caller, model);
  if (result.fallbackReason) console.warn('[coach] fallback to rubric:', result.fallbackReason);
  // The fallback reason may contain provider error details; keep it server-side.
  const { fallbackReason, ...publicResult } = result;
  res.json({ review: publicResult });
});

export default router;
