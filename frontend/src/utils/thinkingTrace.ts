import type { RetrievedChunk, TutorReply, TutorRoute } from './tutor';

/** Everything the panel needs, filled in live from stream events or rebuilt from a saved reply. */
export interface ThinkingTrace {
  question: string;
  startedAt: number;
  safety?: { status: 'ok' | 'pii' | 'moderation'; ms: number };
  retrieval?: { mode: 'embedding' | 'keyword'; threshold: number; candidates: RetrievedChunk[]; ms: number };
  generating?: { route: 'notes' | 'general'; model?: string };
  route?: TutorRoute;
  reply?: TutorReply;
  error?: string;
}

/** Rebuilds a full trace from a finished (possibly saved) reply. */
export function traceFromReply(question: string, reply: TutorReply): ThinkingTrace {
  const route: TutorRoute = reply.route
    ?? (reply.safety === 'pii' || reply.safety === 'moderation' ? 'blocked'
      : reply.safety === 'off-topic' ? 'refuse'
      : reply.source === 'general' ? 'general'
      : reply.source === 'guard' ? 'smalltalk' : 'notes');
  const r = reply.retrieval;
  return {
    question,
    startedAt: 0,
    safety: route === 'smalltalk' ? undefined
      : { status: reply.safety === 'pii' ? 'pii' : reply.safety === 'moderation' ? 'moderation' : 'ok', ms: reply.timings.moderationMs },
    retrieval: r.candidates.length ? { mode: r.mode, threshold: r.threshold, candidates: r.candidates, ms: reply.timings.retrievalMs } : undefined,
    generating: reply.source === 'llm' ? { route: 'notes', model: reply.model } : reply.source === 'general' ? { route: 'general', model: reply.model } : undefined,
    route,
    reply,
  };
}
