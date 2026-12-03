export interface DraftQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  kind: 'math' | 'concept';
  /** For maths questions: arithmetic expression whose value is the correct answer. */
  expression?: string;
  hint: string;
  explanation: string;
}

export type CheckStatus = 'verified' | 'corrected' | 'concept';

export interface GameQuestion extends DraftQuestion {
  id: string;
  check: CheckStatus;
  source: 'ai' | 'procedural';
}

export interface GenerationReport {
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
}

export interface StudioGame {
  title: string;
  intro: string;
  topic: string;
  grade: number;
  questions: GameQuestion[];
  report: GenerationReport;
}
