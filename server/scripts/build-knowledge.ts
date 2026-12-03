// Builds Ask Ellie's knowledge base from the game curriculum.
// Run:  npm run tutor:build   (re-run whenever frontend/src/data/curriculum.ts changes)
// Output: src/tutor/knowledge.json  (text chunks only; embeddings are computed by the server at start-up)

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { conceptCards, quests } from '../../frontend/src/data/curriculum';
import type { KnowledgeChunk } from '../src/tutor/types';

const WORLD_NAMES: Record<string, string> = {
  w1: 'World 1: Prompt Village',
  w2: 'World 2: Logic Forest',
  w3: 'World 3: Memory Castle',
  w4: 'World 4: Agent City',
  w5: 'World 5: RAG Station',
};

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/\*\*/g, '').trim();

/** Groups sentences into chunks of at most ~maxChars so each chunk stays on one idea. */
function splitIntoChunks(texts: string[], maxChars = 650): string[] {
  const out: string[] = [];
  let cur = '';
  for (const t of texts.map(clean).filter(Boolean)) {
    if (cur && cur.length + t.length + 1 > maxChars) { out.push(cur); cur = ''; }
    cur = cur ? `${cur} ${t}` : t;
  }
  if (cur) out.push(cur);
  return out;
}

const chunks: KnowledgeChunk[] = [];
const add = (c: Omit<KnowledgeChunk, 'id'>, id: string) => chunks.push({ id, ...c, text: clean(c.text) });

// 1. Concept cards
for (const card of Object.values(conceptCards)) {
  add({ kind: 'concept', title: `Concept: ${card.title}`, source: 'Concept cards',
    text: `${card.title}: ${card.definition} Example: ${card.example}` }, `concept-${card.id}`);
}

// 2. Missions
for (const q of quests) {
  const world = WORLD_NAMES[q.id.split('-')[0]] || 'AIQuest';
  const missionTitle = `${q.title} (${world.split(':')[0]})`;
  add({ kind: 'mission', title: `${missionTitle}: overview`, source: world, questId: q.id,
    text: `${world}, mission "${q.title}". ${q.description} Concepts: ${q.concepts.join(', ')}. Goals: ${q.objectives.map(o => o.text).join('; ')}.` },
    `${q.id}-overview`);

  splitIntoChunks(q.mentorScript.map(s => s.text)).forEach((text, i) =>
    add({ kind: 'lesson', title: `${missionTitle}: lesson`, source: world, questId: q.id, text }, `${q.id}-lesson-${i + 1}`));

  const cfg = q.librarian || q.toolcity || q.ragstation;
  if (cfg) {
    add({ kind: 'recap', title: `${missionTitle}: recap`, source: world, questId: q.id,
      text: `${cfg.recap} Check question: ${cfg.conceptCheck.question} Answer: ${cfg.conceptCheck.options.find(o => o.correct)?.text || ''}. ${cfg.conceptCheck.explain}` },
      `${q.id}-recap`);
  }
  if (q.ragstation) {
    add({ kind: 'lesson', title: `${missionTitle}: RAG stations`, source: world, questId: q.id,
      text: q.ragstation.stations.map(s => `${s.name} (${s.stage}): ${s.teach}`).join(' ') },
      `${q.id}-stations`);
  }
}

// 3. Platform help (how the game itself works)
const HELP: [string, string, string][] = [
  ['help-xp', 'How XP, coins and levels work',
    'You earn XP and coins by finishing missions. Each mission shows its reward before you start. XP raises your level and your place on the Leaderboard. Coins can be spent in the Shop on new robot avatars.'],
  ['help-worlds', 'The six AIQuest worlds',
    'AIQuest has six worlds. World 1 Prompt Village teaches prompts and roles. World 2 Logic Forest teaches classifying and decision making. World 3 Memory Castle teaches how AI finds facts using embeddings and retrieval. World 4 Agent City teaches AI agents that use tools. World 5 RAG Station puts it all together into a full Retrieval-Augmented Generation pipeline. World 6 Creator Portal is the final capstone where you build your own AI.'],
  ['help-coach', 'The AI Prompt Coach',
    'In the mission workspace, open the COACH tab and press Review My Prompt. The Prompt Coach grades your prompt out of 10 on five things: role, clear task, inputs, output format and kid-safety, then gives you one tip to improve it.'],
  ['help-workspace', 'The mission workspace',
    'In pipeline missions you connect blocks: an Input block, a Prompt block and an LLM block. Edit the prompt, choose a model from the LLM list, then press Run to watch the AI answer live.'],
  ['help-safety', 'Staying safe with AI',
    'Never share personal information like your full name, address, phone number, school or passwords with an AI or online. AI can make mistakes, so check important facts with a teacher or a trusted adult.'],
  ['help-hallucination', 'Why AI sometimes makes things up',
    'Language models predict likely words, so without real facts they can confidently invent answers. This is called a hallucination. Giving the AI trusted documents to read first, which is what RAG does, keeps its answers grounded.'],
];
for (const [id, title, text] of HELP) add({ kind: 'help', title, source: 'AIQuest guide', text }, id);

const outPath = join(__dirname, '..', 'src', 'tutor', 'knowledge.json');
writeFileSync(outPath, JSON.stringify({ builtAt: new Date().toISOString(), chunks }, null, 1));
console.log(`Wrote ${chunks.length} chunks to ${outPath}`);
