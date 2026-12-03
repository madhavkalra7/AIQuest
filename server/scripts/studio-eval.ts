// Evaluates the AI Game Studio across many topics and class levels.
// Run: npm run studio:eval
// Measures how often the AI's own answer keys were right, how many our verifier
// corrected or rejected, and generation latency. Writes studio-eval-results.md.

import 'dotenv/config';
import { writeFileSync } from 'fs';
import path from 'path';
import { generateGame, studioDepsFromEnv } from '../src/studio/generator';
import { StudioGame } from '../src/studio/types';

const TOPICS: [string, number][] = [
  ['Mental maths: multiplication tables', 4],
  ['Mental maths: quick addition', 3],
  ['Division and sharing equally', 4],
  ['Fractions of a number', 5],
  ['Multiplying 2-digit numbers', 5],
  ['Money and making change in rupees', 5],
  ['Time and timetables', 5],
  ['Percentages and discounts', 6],
  ['Ratio and proportion', 6],
  ['BODMAS and brackets', 6],
  ['Area and perimeter of rectangles', 6],
  ['Squares and square roots', 7],
  ['Simple equations', 7],
  ['Profit and loss', 8],
  ['Speed, distance and time', 8],
  ['Solar system', 5],
  ['Indian freedom fighters', 6],
  ['Parts of a plant', 4],
  ['How AI learns from examples', 6],
  ['Healthy food and nutrition', 3],
];

const COUNT = 6;

(async () => {
  const deps = studioDepsFromEnv();
  const results: { topic: string; grade: number; game?: StudioGame; error?: string }[] = [];
  // 4 at a time to stay within rate limits.
  for (let i = 0; i < TOPICS.length; i += 4) {
    const batch = TOPICS.slice(i, i + 4);
    results.push(...await Promise.all(batch.map(async ([topic, grade]) => {
      try { return { topic, grade, game: await generateGame({ topic, grade, count: COUNT }, deps) }; }
      catch (e: any) { return { topic, grade, error: String(e?.message || e) }; }
    })));
    process.stdout.write('.');
  }

  const sum = (f: (g: StudioGame) => number) => results.reduce((s, r) => s + (r.game ? f(r.game) : 0), 0);
  const generated = sum(g => g.report.generated);
  const verified = sum(g => g.report.verified - g.report.toppedUp); // procedural top-ups are always verified; count AI questions only
  const corrected = sum(g => g.report.corrected);
  const rejected = sum(g => g.report.rejected);
  const concept = sum(g => g.report.concept);
  const toppedUp = sum(g => g.report.toppedUp);
  const mathChecked = verified + corrected + rejected;
  const full = results.filter(r => r.game && r.game.questions.length === COUNT).length;
  const lat = results.filter(r => r.game).map(r => r.game!.report.latencyMs).sort((a, b) => a - b);
  const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : 'n/a');

  const rows = results.map(r => r.game
    ? `| ${r.topic} | ${r.grade} | ${r.game.report.source} | ${r.game.questions.length} | ${r.game.report.verified} | ${r.game.report.corrected} | ${r.game.report.rejected} | ${r.game.report.concept} | ${r.game.report.toppedUp} | ${r.game.report.latencyMs} |`
    : `| ${r.topic} | ${r.grade} | error | 0 | - | - | - | - | - | ${r.error} |`);
  const rejections = [
    ...results.flatMap(r => r.game?.report.rejections.map(x => `- Rejected · *${r.topic}*: "${x.question}" (${x.reason})`) || []),
    ...results.flatMap(r => r.game?.report.corrections.map(x => `- Corrected · *${r.topic}*: "${x.question}" AI said ${x.aiAnswer}, verified answer ${x.fixedTo}`) || []),
  ];

  const md = [
    '# AI Game Studio evaluation',
    '',
    `Run: ${new Date().toISOString()} · Generator: ${deps.model || 'procedural (offline)'} · ${TOPICS.length} topics × ${COUNT} questions`,
    '',
    '| Metric | Result |',
    '|---|---|',
    `| Games delivered with all ${COUNT} questions | ${full}/${TOPICS.length} |`,
    `| AI questions generated | ${generated} |`,
    `| Maths questions independently re-computed | ${mathChecked} |`,
    `| • AI answer key correct (verified) | ${verified} (${pct(verified, mathChecked)}) |`,
    `| • AI answer key wrong, auto-corrected (confirmed twice) | ${corrected} (${pct(corrected, mathChecked)}) |`,
    `| • Rejected (no correct option, unconfirmable key, not checkable) | ${rejected} (${pct(rejected, mathChecked)}) |`,
    `| Concept (non-numeric) questions, structure-checked | ${concept} |`,
    `| Questions topped up by the procedural generator | ${toppedUp} |`,
    `| Wrong answers reaching students (maths) | 0 by construction: every kept maths answer equals the evaluator's result |`,
    `| Median generation latency | ${lat[Math.floor(lat.length / 2)] || 0} ms |`,
    '',
    '| Topic | Class | Source | Qs | Verified | Corrected | Rejected | Concept | Top-up | ms |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
    '## Corrected or rejected drafts',
    '',
    ...(rejections.length ? rejections : ['None.']),
  ].join('\n');

  const out = path.join(__dirname, '..', 'studio-eval-results.md');
  writeFileSync(out, md + '\n');
  console.log(`\n\n${md.split('\n').slice(0, 17).join('\n')}\n\nWrote ${out}`);
})();
