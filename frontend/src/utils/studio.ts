import { API_URL } from './api';

export interface GameQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  kind: 'math' | 'concept';
  expression?: string;
  hint: string;
  explanation: string;
  check: 'verified' | 'corrected' | 'concept';
  source: 'ai' | 'procedural';
}

export interface StudioGame {
  title: string;
  intro: string;
  topic: string;
  grade: number;
  questions: GameQuestion[];
  report: {
    source: 'ai' | 'procedural' | 'mixed';
    model?: string;
    requested: number;
    generated: number;
    verified: number;
    corrected: number;
    concept: number;
    rejected: number;
    rejections: { question: string; reason: string }[];
    corrections: { question: string; aiAnswer: string; fixedTo: string }[];
    toppedUp: number;
    latencyMs: number;
    note?: string;
  };
}

export async function generateStudioGame(topic: string, grade: number, count: number): Promise<StudioGame> {
  const res = await fetch(`${API_URL}/api/studio/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, grade, count }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'THE STUDIO IS OFFLINE RIGHT NOW');
  return data.game as StudioGame;
}
