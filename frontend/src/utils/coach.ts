import { API_URL } from './api';

export type CriterionKey = 'role' | 'instruction' | 'variables' | 'format' | 'safety';

export interface CoachReview {
  source: 'llm' | 'heuristic';
  model?: string;
  questId: string;
  scores: Record<CriterionKey, number>;
  total: number;
  maxTotal: number;
  verdict: 'great' | 'good' | 'needs-work';
  strengths: string[];
  tip: string;
  latencyMs: number;
}

export const CRITERIA_LABELS: { key: CriterionKey; label: string }[] = [
  { key: 'role', label: 'Role' },
  { key: 'instruction', label: 'Clear task' },
  { key: 'variables', label: 'Inputs' },
  { key: 'format', label: 'Output format' },
  { key: 'safety', label: 'Kid-safe' },
];

/** Pulls the prompt, input and context text out of the pipeline graph. */
export function extractPipelineText(nodes: { id: string; type?: string; data?: any }[]) {
  const input = nodes.find(n => n.type === 'input');
  const prompt = nodes.find(n => n.type === 'prompt' || String(n.data?.label || '').includes('PROMPT'));
  const context = nodes.find(n => n.type === 'context' || (n.type === 'input' && n.id !== input?.id));
  const clean = (v: unknown) => String(v ?? '').trim();
  return {
    prompt: clean(prompt?.data?.label).replace(/^PROMPT:\s*/i, ''),
    inputText: clean(input?.data?.label) || undefined,
    contextText: clean(context?.data?.label) || undefined,
  };
}

export async function requestCoachReview(body: {
  questId?: string;
  prompt: string;
  inputText?: string;
  contextText?: string;
}): Promise<CoachReview> {
  const res = await fetch(`${API_URL}/api/coach/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...body,
      inputText: body.inputText?.slice(0, 1000),
      contextText: body.contextText?.slice(0, 2000),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Coach unavailable (${res.status})`);
  return data.review as CoachReview;
}
