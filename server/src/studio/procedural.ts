// Procedural mental-maths generator: used when the AI is unavailable, and to top up a
// game when too many AI questions fail the answer check. Every question carries the
// expression that produces its answer, so it goes through the same verifier.

import { DraftQuestion } from './types';

type Rng = () => number;

/** Small seeded PRNG (mulberry32) so tests and demos are reproducible. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Builds 4 options: the answer plus three plausible, distinct wrong answers. */
function withDistractors(rng: Rng, answer: number, nearMisses: number[], fmt: (n: number) => string = String) {
  const wrong = new Set<number>();
  for (const n of nearMisses) if (n !== answer && n >= 0 && Number.isFinite(n)) wrong.add(n);
  let spread = Math.max(2, Math.round(Math.abs(answer) * 0.1));
  while (wrong.size < 3) {
    const n = answer + (rng() < 0.5 ? -1 : 1) * int(rng, 1, spread);
    if (n !== answer && n >= 0) wrong.add(n);
    spread += 1;
  }
  const options = shuffle(rng, [answer, ...[...wrong].slice(0, 3)]);
  return { options: options.map(fmt), answerIndex: options.indexOf(answer) };
}

type Maker = (rng: Rng, grade: number) => DraftQuestion;

const MAKERS: Record<string, Maker> = {
  addition: (rng, g) => {
    const a = int(rng, g >= 5 ? 120 : 15, g >= 5 ? 899 : 99), b = int(rng, g >= 5 ? 45 : 8, g >= 5 ? 399 : 89);
    return { question: `What is ${a} + ${b}?`, expression: `${a} + ${b}`, kind: 'math',
      ...withDistractors(rng, a + b, [a + b + 10, a + b - 10, a + b + 1]),
      hint: 'Add the hundreds, then the tens, then the ones.', explanation: `${a} + ${b} = ${a + b}.` };
  },
  subtraction: (rng, g) => {
    const a = int(rng, g >= 5 ? 300 : 40, g >= 5 ? 999 : 99), b = int(rng, g >= 5 ? 50 : 9, a - 1);
    return { question: `What is ${a} − ${b}?`, expression: `${a} - ${b}`, kind: 'math',
      ...withDistractors(rng, a - b, [a - b + 10, a - b - 10, a + b]),
      hint: 'Try counting up from the smaller number.', explanation: `${a} − ${b} = ${a - b}.` };
  },
  multiplication: (rng, g) => {
    const a = int(rng, g >= 6 ? 11 : 3, g >= 6 ? 25 : 12), b = int(rng, 3, g >= 6 ? 15 : 12);
    return { question: `What is ${a} × ${b}?`, expression: `${a} * ${b}`, kind: 'math',
      ...withDistractors(rng, a * b, [a * (b + 1), a * (b - 1), (a + 1) * b]),
      hint: `Think of ${a} groups of ${b}, or split ${a} into tens and ones.`, explanation: `${a} × ${b} = ${a * b}.` };
  },
  division: (rng, g) => {
    const b = int(rng, 3, g >= 6 ? 15 : 10), q = int(rng, 4, g >= 6 ? 25 : 12), a = b * q;
    return { question: `What is ${a} ÷ ${b}?`, expression: `${a} / ${b}`, kind: 'math',
      ...withDistractors(rng, q, [q + 1, q - 1, q + b]),
      hint: `Which number times ${b} makes ${a}?`, explanation: `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.` };
  },
  fractions: (rng) => {
    const d = [2, 3, 4, 5, 6, 8, 10][int(rng, 0, 6)], n = int(rng, 1, d - 1), whole = d * int(rng, 3, 12);
    const ans = (whole / d) * n;
    return { question: `What is ${n}/${d} of ${whole}?`, expression: `${n}/${d} * ${whole}`, kind: 'math',
      ...withDistractors(rng, ans, [whole / d, ans + whole / d, whole - ans]),
      hint: `First find 1/${d} of ${whole}, then multiply by ${n}.`, explanation: `${whole} ÷ ${d} = ${whole / d}, and ${whole / d} × ${n} = ${ans}.` };
  },
  percentages: (rng) => {
    const p = [10, 20, 25, 50, 75, 5, 15][int(rng, 0, 6)], base = int(rng, 2, 20) * 20, ans = (p * base) / 100;
    return { question: `A toy costs ₹${base}. How much is ${p}% of the price?`, expression: `${p}% of ${base}`, kind: 'math',
      ...withDistractors(rng, ans, [ans * 2, base - ans, ans + 10], n => `₹${n}`),
      hint: '10% is the price divided by 10. Build your percent from that.', explanation: `${p}% of ₹${base} = ${p}/100 × ${base} = ₹${ans}.` };
  },
  squares: (rng) => {
    const a = int(rng, 4, 20);
    return { question: `What is ${a}²?`, expression: `${a}^2`, kind: 'math',
      ...withDistractors(rng, a * a, [a * 2, a * a + a, (a - 1) * (a - 1)]),
      hint: `${a}² means ${a} × ${a}.`, explanation: `${a} × ${a} = ${a * a}.` };
  },
  bodmas: (rng) => {
    const a = int(rng, 2, 20), b = int(rng, 2, 9), c = int(rng, 2, 9);
    return { question: `What is ${a} + ${b} × ${c}?`, expression: `${a} + ${b} * ${c}`, kind: 'math',
      ...withDistractors(rng, a + b * c, [(a + b) * c, a * b + c, a + b + c]),
      hint: 'BODMAS: multiply before you add.', explanation: `First ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${a + b * c}.` };
  },
  equations: (rng) => {
    const x = int(rng, 2, 30), a = int(rng, 3, 40);
    return { question: `If x + ${a} = ${x + a}, what is x?`, expression: `${x + a} - ${a}`, kind: 'math',
      ...withDistractors(rng, x, [x + a, x + 1, x + a * 2]),
      hint: `Take ${a} away from both sides.`, explanation: `x = ${x + a} − ${a} = ${x}.` };
  },
};

const TOPIC_KEYS: [RegExp, string[]][] = [
  [/table|multipl|times|product/i, ['multiplication']],
  [/divi|share|quotient/i, ['division']],
  [/fraction|half|quarter/i, ['fractions']],
  [/percent|%|discount|profit|loss/i, ['percentages']],
  [/square|power|expon/i, ['squares']],
  [/bodmas|order of op|brackets/i, ['bodmas']],
  [/equation|algebra|unknown|variable/i, ['equations']],
  [/add|sum|plus/i, ['addition']],
  [/subtract|minus|difference/i, ['subtraction']],
];

const BY_GRADE: Record<number, string[]> = {
  3: ['addition', 'subtraction', 'multiplication'],
  4: ['addition', 'subtraction', 'multiplication', 'division'],
  5: ['multiplication', 'division', 'fractions', 'addition'],
  6: ['multiplication', 'fractions', 'percentages', 'bodmas', 'squares'],
  7: ['percentages', 'bodmas', 'squares', 'equations', 'fractions'],
  8: ['percentages', 'squares', 'equations', 'bodmas'],
};

export function isMathTopic(topic: string): boolean {
  return /math|mental|arithmetic|number|calculat|sum|table|money|rupee|area|perimeter|ratio|speed|distance|measure|decimal|integer/i.test(topic) || TOPIC_KEYS.some(([re]) => re.test(topic));
}

export function proceduralQuestions(topic: string, grade: number, count: number, seed = Date.now()): DraftQuestion[] {
  const rng = seededRng(seed);
  const matched = TOPIC_KEYS.filter(([re]) => re.test(topic)).flatMap(([, k]) => k);
  const pool = matched.length ? matched : BY_GRADE[Math.min(8, Math.max(3, grade))];
  const seen = new Set<string>();
  const out: DraftQuestion[] = [];
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const q = MAKERS[pool[out.length % pool.length]](rng, grade);
    if (seen.has(q.question)) continue;
    seen.add(q.question);
    out.push(q);
  }
  return out;
}
