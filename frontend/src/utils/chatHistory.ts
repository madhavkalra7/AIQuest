// Ask Ellie chat history, saved in the browser (localStorage) per user, so old chats
// survive refreshes and can be reopened together with Ellie's "thinking" for every reply.

import type { TutorReply } from './tutor';

export interface ChatMsg {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  reply?: TutorReply;
  viaVoice?: boolean;
  at?: number;
  /** For assistant messages: the question this reply answers (shown in the Thinking panel). */
  question?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMsg[];
}

const MAX_SESSIONS = 40;
const MAX_MESSAGES = 80;

const keyFor = (userKey: string) => `aiquest_ellie_chats_${userKey || 'guest'}`;

export function newSessionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadSessions(userKey: string): ChatSession[] {
  try {
    const raw = localStorage.getItem(keyFor(userKey));
    const list = raw ? (JSON.parse(raw) as ChatSession[]) : [];
    return Array.isArray(list) ? list.filter(s => s && Array.isArray(s.messages)).sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

/** Keeps saved replies small: trims long note texts that only the Thinking panel previews. */
function compact(m: ChatMsg): ChatMsg {
  if (!m.reply) return m;
  const r = m.reply;
  return {
    ...m,
    reply: {
      ...r,
      retrieval: { ...r.retrieval, candidates: r.retrieval.candidates.map(c => ({ ...c, text: c.text.slice(0, 240) })) },
      citations: r.citations.map(c => ({ ...c, snippet: c.snippet.slice(0, 220) })),
    },
  };
}

export function titleFor(messages: ChatMsg[]): string {
  const first = messages.find(m => m.role === 'user')?.text || 'New chat';
  return first.length > 48 ? `${first.slice(0, 47)}…` : first;
}

/** Inserts or updates one session; drops the oldest chats if storage is full. */
export function saveSession(userKey: string, session: ChatSession): ChatSession[] {
  const others = loadSessions(userKey).filter(s => s.id !== session.id);
  let list = [{ ...session, messages: session.messages.slice(-MAX_MESSAGES).map(compact) }, ...others]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_SESSIONS);
  for (;;) {
    try {
      localStorage.setItem(keyFor(userKey), JSON.stringify(list));
      return list;
    } catch {
      if (list.length <= 1) return list; // nothing more we can drop
      list = list.slice(0, -1);
    }
  }
}

export function deleteSession(userKey: string, id: string): ChatSession[] {
  const list = loadSessions(userKey).filter(s => s.id !== id);
  try { localStorage.setItem(keyFor(userKey), JSON.stringify(list)); } catch { /* ignore */ }
  return list;
}

/** "Today", "Yesterday", "This week", "Older" buckets for the sidebar. */
export function dayBucket(ts: number, now = Date.now()): string {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const day = 86_400_000;
  if (ts >= start.getTime()) return 'Today';
  if (ts >= start.getTime() - day) return 'Yesterday';
  if (ts >= start.getTime() - 6 * day) return 'This week';
  return 'Older';
}
