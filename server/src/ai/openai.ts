// Small OpenAI helpers shared by Ask Ellie and the AI Game Studio.
// Every call has a timeout so a slow API never hangs a request.

const BASE = 'https://api.openai.com/v1';

export const MODELS = {
  chat: () => process.env.TUTOR_MODEL || process.env.COACH_MODEL || 'gpt-6-luna',
  embed: 'text-embedding-3-small',
  moderation: 'omni-moderation-latest',
  tts: 'gpt-4o-mini-tts',
};

export function hasOpenAI(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

async function post(path: string, body: unknown, timeoutMs: number): Promise<Response> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI ${path} returned ${res.status}: ${text.slice(0, 200)}`);
    }
    return res;
  } catch (err: any) {
    if (err?.name === 'AbortError') throw new Error(`OpenAI ${path} timed out after ${timeoutMs} ms`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function embedTexts(texts: string[], timeoutMs = 20000): Promise<number[][]> {
  const res = await post('/embeddings', { model: MODELS.embed, input: texts }, timeoutMs);
  const json: any = await res.json();
  return (json.data as { index: number; embedding: number[] }[])
    .sort((a, b) => a.index - b.index)
    .map(d => d.embedding);
}

export interface ModerationResult {
  flagged: boolean;
  categories: string[];
}

export async function moderate(text: string, timeoutMs = 8000): Promise<ModerationResult> {
  const res = await post('/moderations', { model: MODELS.moderation, input: text }, timeoutMs);
  const json: any = await res.json();
  const r = json?.results?.[0];
  const categories = r?.categories ? Object.keys(r.categories).filter(k => r.categories[k]) : [];
  return { flagged: Boolean(r?.flagged), categories };
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/** Chat completion that must return a JSON object. Temperature is omitted (gpt-6-luna only allows the default). */
export async function chatJSON(messages: ChatMessage[], opts: { model?: string; maxTokens?: number; timeoutMs?: number } = {}): Promise<string> {
  const res = await post('/chat/completions', {
    model: opts.model || MODELS.chat(),
    messages,
    response_format: { type: 'json_object' },
    max_completion_tokens: opts.maxTokens ?? 1500,
  }, opts.timeoutMs ?? 30000);
  const json: any = await res.json();
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('OpenAI returned an empty message');
  return content;
}

/** Text to speech: returns MP3 bytes in Ellie's voice. */
export async function speech(text: string, timeoutMs = 20000): Promise<Buffer> {
  const res = await post('/audio/speech', {
    model: MODELS.tts,
    voice: 'shimmer',
    input: text,
    instructions: 'You are Ellie, a cheerful, warm explorer who teaches AI to 10-12 year olds. Speak clearly, upbeat and friendly, at a relaxed pace.',
    response_format: 'mp3',
  }, timeoutMs);
  return Buffer.from(await res.arrayBuffer());
}

/** Extracts the JSON object from a model reply (tolerates code fences / chatter). */
export function extractJSON(raw: string): any {
  const stripped = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Reply contained no JSON object');
  return JSON.parse(stripped.slice(start, end + 1));
}
