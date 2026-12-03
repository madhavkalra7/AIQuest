export interface KnowledgeChunk {
  id: string;
  kind: 'concept' | 'mission' | 'lesson' | 'recap' | 'help';
  title: string;
  source: string;
  questId?: string;
  text: string;
}

export interface RetrievedChunk {
  id: string;
  title: string;
  source: string;
  kind: KnowledgeChunk['kind'];
  text: string;
  score: number;
  /** Share of the question's key words found in the chunk (0-1). Present in embedding mode. */
  keyword?: number;
}

export type SafetyFlag = 'ok' | 'pii' | 'moderation' | 'off-topic';

/** How Ellie decided to handle the question. */
export type TutorRoute = 'blocked' | 'smalltalk' | 'notes' | 'general' | 'refuse';

export interface TutorAnswer {
  answer: string;
  route: TutorRoute;
  /** 1-3 short, kid-friendly steps describing how Ellie worked out the answer (shown in the Thinking panel). */
  thoughts: string[];
  /** Chunks actually cited in the answer, numbered as in the answer text ([1], [2]...). */
  citations: { n: number; id: string; title: string; source: string; snippet: string }[];
  followUp?: string;
  safety: SafetyFlag;
  mood: 'happy' | 'thinking' | 'explaining' | 'cheer' | 'scared';
  retrieval: {
    mode: 'embedding' | 'keyword';
    query: string;
    threshold: number;
    candidates: RetrievedChunk[];
    usedIds: string[];
  };
  /** llm = grounded in AIQuest notes; general = general tech knowledge (no note matched); extractive = offline quote. */
  source: 'llm' | 'general' | 'extractive' | 'guard';
  model?: string;
  timings: { moderationMs: number; retrievalMs: number; generationMs: number; totalMs: number };
}

/** Live progress events streamed to the client while Ellie works (POST /api/tutor/ask/stream). */
export type TutorEvent =
  | { type: 'safety'; status: 'ok' | 'pii' | 'moderation'; ms: number }
  | { type: 'retrieval'; mode: 'embedding' | 'keyword'; threshold: number; candidates: RetrievedChunk[]; ms: number }
  | { type: 'route'; route: TutorRoute }
  | { type: 'generating'; route: 'notes' | 'general'; model?: string };
