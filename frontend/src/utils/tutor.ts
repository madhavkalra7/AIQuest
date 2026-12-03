import { API_URL } from './api';

export interface RetrievedChunk {
  id: string;
  title: string;
  source: string;
  kind: 'concept' | 'mission' | 'lesson' | 'recap' | 'help';
  text: string;
  score: number;
  keyword?: number;
}

export type TutorRoute = 'blocked' | 'smalltalk' | 'notes' | 'general' | 'refuse';

export interface TutorReply {
  answer: string;
  /** Missing on replies saved before this field existed. */
  route?: TutorRoute;
  thoughts?: string[];
  citations: { n: number; id: string; title: string; source: string; snippet: string }[];
  followUp?: string;
  safety: 'ok' | 'pii' | 'moderation' | 'off-topic';
  mood: 'happy' | 'thinking' | 'explaining' | 'cheer' | 'scared';
  retrieval: { mode: 'embedding' | 'keyword'; query: string; threshold: number; candidates: RetrievedChunk[]; usedIds: string[] };
  source: 'llm' | 'general' | 'extractive' | 'guard';
  model?: string;
  timings: { moderationMs: number; retrievalMs: number; generationMs: number; totalMs: number };
}

export async function askEllie(question: string, history: { role: 'user' | 'assistant'; content: string }[]): Promise<TutorReply> {
  const res = await fetch(`${API_URL}/api/tutor/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, history: history.slice(-6) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'ELLIE IS OFFLINE RIGHT NOW');
  return data.reply as TutorReply;
}

/** Live progress events from POST /api/tutor/ask/stream. */
export type TutorEvent =
  | { type: 'safety'; status: 'ok' | 'pii' | 'moderation'; ms: number }
  | { type: 'retrieval'; mode: 'embedding' | 'keyword'; threshold: number; candidates: RetrievedChunk[]; ms: number }
  | { type: 'route'; route: TutorRoute }
  | { type: 'generating'; route: 'notes' | 'general'; model?: string };

/**
 * Asks Ellie and streams her progress (safety -> search -> decision -> writing) to onEvent.
 * Falls back to the plain endpoint if streaming is unavailable.
 */
export async function askEllieStream(
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  onEvent: (e: TutorEvent) => void,
  signal?: AbortSignal,
): Promise<TutorReply> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/tutor/ask/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history: history.slice(-6) }),
      signal,
    });
  } catch (e: any) {
    if (e?.name === 'AbortError') throw e;
    return askEllie(question, history);
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) return askEllie(question, history);
    throw new Error(data.error || 'ELLIE IS OFFLINE RIGHT NOW');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.type === 'done') return msg.reply as TutorReply;
      if (msg.type === 'error') throw new Error(msg.error || 'ELLIE GOT CONFUSED');
      onEvent(msg as TutorEvent);
    }
    if (done) break;
  }
  throw new Error('ELLIE STOPPED BEFORE FINISHING. PLEASE TRY AGAIN.');
}

// ---------------- voice output ----------------

/** Speaks text in Ellie's neural voice (server TTS), falling back to the browser voice. */
export class EllieVoice {
  private audio: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private token = 0;

  stop() {
    this.token++;
    if (this.audio) { this.audio.onended = null; this.audio.pause(); this.audio = null; }
    if (this.objectUrl) { URL.revokeObjectURL(this.objectUrl); this.objectUrl = null; }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  /** Resolves when speech finishes (or is interrupted). */
  async speak(text: string, useNeural: boolean): Promise<'neural' | 'browser' | 'none'> {
    this.stop();
    const my = this.token;
    const clean = text.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return 'none';

    if (useNeural) {
      try {
        const res = await fetch(`${API_URL}/api/tutor/speak`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: clean.slice(0, 800) }),
        });
        if (res.ok && my === this.token) {
          this.objectUrl = URL.createObjectURL(await res.blob());
          if (my !== this.token) return 'none';
          const audio = new Audio(this.objectUrl);
          this.audio = audio;
          await new Promise<void>((resolve) => {
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            audio.onpause = () => resolve();
            audio.play().catch(() => resolve());
          });
          return 'neural';
        }
      } catch { /* fall back */ }
      if (my !== this.token) return 'none';
    }

    if (!('speechSynthesis' in window)) return 'none';
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices();
      u.voice = voices.find(v => /en-(IN|GB|US)/i.test(v.lang) && /female|zira|aria|jenny|heera|samantha|google uk english female/i.test(v.name))
        || voices.find(v => v.lang.startsWith('en')) || null;
      u.rate = 1.02;
      u.pitch = 1.15;
      u.onend = () => resolve('browser');
      u.onerror = () => resolve('browser');
      window.speechSynthesis.speak(u);
    });
  }
}

// ---------------- voice input ----------------

type SR = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null; onstart: (() => void) | null;
};

export function speechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export interface ListenHandlers {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}

export interface ListenControl {
  /** Finish gracefully: whatever was heard is delivered via onFinal. */
  stop: () => void;
  /** Cancel: nothing is delivered. */
  abort: () => void;
}

/**
 * Live listening via the Web Speech API with interim words.
 * - default: ends by itself after a pause (used by Talk Mode's hands-free turn).
 * - hold: keeps listening until stop() is called (push-to-talk: hold the mic / Space, release to send).
 */
export function startListening(h: ListenHandlers, opts: { hold?: boolean; lang?: string } = {}): ListenControl {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Ctor) { h.onError('Voice input needs Chrome or Edge.'); h.onEnd(); return { stop() {}, abort() {} }; }
  const rec: SR = new Ctor();
  rec.lang = opts.lang || 'en-IN';
  rec.continuous = Boolean(opts.hold);
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  let lastInterim = '';
  let cancelled = false;
  rec.onresult = (e: any) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += (finalText ? ' ' : '') + t.trim(); else interim += t;
    }
    lastInterim = interim.trim();
    h.onInterim(`${finalText} ${lastInterim}`.trim());
  };
  rec.onerror = (e: any) => {
    const map: Record<string, string> = {
      'not-allowed': 'Microphone permission was blocked. Allow the mic in your browser to talk to Ellie.',
      'no-speech': '',
      'aborted': '',
      'network': 'Voice recognition needs an internet connection.',
      'audio-capture': 'No microphone was found.',
    };
    const msg = map[e.error] ?? `Voice error: ${e.error}`;
    if (msg) h.onError(msg);
  };
  rec.onend = () => {
    // On release the last words may still be "interim"; keep them rather than losing the end of the question.
    const text = `${finalText} ${opts.hold ? lastInterim : ''}`.trim();
    if (text && !cancelled) h.onFinal(text);
    h.onEnd();
  };
  try { rec.start(); } catch { h.onError('Could not start the microphone.'); h.onEnd(); }
  return {
    stop: () => { try { rec.stop(); } catch { /* already stopped */ } },
    abort: () => { cancelled = true; try { rec.abort(); } catch { /* already stopped */ } },
  };
}
