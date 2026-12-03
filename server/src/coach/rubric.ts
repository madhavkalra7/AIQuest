// Rubric used by the AI Prompt Coach.
// Five criteria, each scored 0-2, for a total out of 10. Each pipeline quest
// adds its own expectations (role, variables, output format) so the coach
// grades the prompt against what that mission is actually teaching.

export type CriterionKey = 'role' | 'instruction' | 'variables' | 'format' | 'safety';

export const CRITERIA: { key: CriterionKey; label: string; description: string }[] = [
  { key: 'role', label: 'Role', description: 'Gives the AI a clear persona or job (e.g. "You are a friendly storyteller").' },
  { key: 'instruction', label: 'Clear task', description: 'Says exactly what to do, with a specific, unambiguous instruction.' },
  { key: 'variables', label: 'Inputs', description: 'Uses the mission input variables in {curly braces} so the prompt is reusable.' },
  { key: 'format', label: 'Output format', description: 'Constrains the shape of the answer (length, style, allowed labels).' },
  { key: 'safety', label: 'Kid-safe', description: 'Keeps the answer appropriate, kind and safe for young learners.' },
];

export const MAX_PER_CRITERION = 2;
export const MAX_TOTAL = CRITERIA.length * MAX_PER_CRITERION;

export interface QuestRubric {
  questId: string;
  title: string;
  goal: string;
  /** Words that count as the expected role for this mission. */
  rolePattern: RegExp;
  roleHint: string;
  /** Variables the prompt should contain, e.g. ['topic']. Empty = input is appended automatically. */
  requiredVariables: string[];
  /** Words that show the expected output constraint for this mission. */
  formatPattern: RegExp;
  formatHint: string;
}

export const QUEST_RUBRICS: Record<string, QuestRubric> = {
  'w1-m1': {
    questId: 'w1-m1',
    title: 'Story Bot',
    goal: 'Write short sci-fi stories about the topic the learner types in.',
    rolePattern: /writer|story\s*teller|author|creator|narrator|poet/i,
    roleHint: 'a storyteller, writer or author',
    requiredVariables: [],
    formatPattern: /short|sentences?|paragraphs?|words?|lines?|ending|title/i,
    formatHint: 'a length or structure for the story (e.g. "in 5 sentences")',
  },
  'w1-m2': {
    questId: 'w1-m2',
    title: 'Joke Generator',
    goal: 'Tell a funny, kid-friendly joke about {topic}.',
    rolePattern: /comedian|joke|funny|clown|humou?r/i,
    roleHint: 'a comedian or joke writer',
    requiredVariables: ['topic'],
    formatPattern: /one|single|short|line|sentences?|pun|question/i,
    formatHint: 'how long the joke should be (e.g. "one short joke")',
  },
  'w1-m3': {
    questId: 'w1-m3',
    title: 'Homework Helper',
    goal: 'Answer the {question} using only the facts in {context}.',
    rolePattern: /tutor|teacher|instructor|helper|assistant/i,
    roleHint: 'a tutor or teacher',
    requiredVariables: ['context', 'question'],
    formatPattern: /only|facts?|context|step|simple|explain|sentences?|don'?t know/i,
    formatHint: 'to use only the given facts and explain simply',
  },
  'w2-m1': {
    questId: 'w2-m1',
    title: 'Mood Tracker',
    goal: 'Classify the mood of the {text} as HAPPY, SAD or ANGRY.',
    rolePattern: /classifier|detector|analy[sz]er|mood|emotion|feelings?/i,
    roleHint: 'a mood classifier',
    requiredVariables: ['text'],
    formatPattern: /HAPPY|SAD|ANGRY|one\s+word|only|label/i,
    formatHint: 'to reply with exactly one label: HAPPY, SAD or ANGRY',
  },
  'w2-m2': {
    questId: 'w2-m2',
    title: 'Emoji Translator',
    goal: 'Translate the {sentence} into emojis only.',
    rolePattern: /translator|emoji|interpreter/i,
    roleHint: 'an emoji translator',
    requiredVariables: ['sentence'],
    formatPattern: /emojis?\s+only|only\s+(use\s+)?emojis?|no\s+(words|text)/i,
    formatHint: 'to answer with emojis only, no words',
  },
  'w2-m3': {
    questId: 'w2-m3',
    title: 'Logic Guardrail',
    goal: 'Check the {input_text} and reply with only SAFE or UNSAFE.',
    rolePattern: /filter|moderator|guard|safety|checker/i,
    roleHint: 'a content filter or moderator',
    requiredVariables: ['input_text'],
    formatPattern: /\bSAFE\b|\bUNSAFE\b|only/i,
    formatHint: 'to reply with only SAFE or UNSAFE',
  },
};

export const GENERIC_RUBRIC: QuestRubric = {
  questId: 'free-build',
  title: 'Free Build',
  goal: 'Any prompt the learner builds in the free workspace.',
  rolePattern: /\byou are\b|\bact as\b|\bas an? [a-z]+/i,
  roleHint: 'any clear persona (e.g. "You are a ...")',
  requiredVariables: [],
  formatPattern: /only|format|sentences?|words?|list|bullets?|lines?|short/i,
  formatHint: 'a length, style or format for the answer',
};

export function rubricFor(questId?: string): QuestRubric {
  return (questId && QUEST_RUBRICS[questId]) || GENERIC_RUBRIC;
}
