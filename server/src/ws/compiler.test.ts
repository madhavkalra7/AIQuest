import { validateQuestGraph } from './compiler';

interface PipelineNode {
  id: string;
  type?: string;
  data: {
    label?: string;
    [key: string]: any;
  };
}

interface PipelineEdge {
  id: string;
  source: string;
  target: string;
}

let failed = false;

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    failed = true;
  } else {
    console.log(`✅ ${message}`);
  }
}

console.log('--- STARTING COMPILER GRAPH VALIDATION TESTS ---');

// Test Quest 1: Story Bot (w1-m1)
console.log('\n[TESTING QUEST 1: STORY BOT]');
const q1NodesValid: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'cats' } },
  { id: '2', type: 'prompt', data: { label: 'You are a story teller.' } },
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const q1EdgesValid: PipelineEdge[] = [
  { id: 'e1', source: '1', target: '2' },
  { id: 'e2', source: '2', target: '3' }
];
const resQ1Valid = validateQuestGraph('w1-m1', q1NodesValid as any, q1EdgesValid);
assert(resQ1Valid.success, 'Valid Story Bot graph passes');

const q1NodesNoRole: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'cats' } },
  { id: '2', type: 'prompt', data: { label: 'Write a story.' } }, // No role keyword
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ1NoRole = validateQuestGraph('w1-m1', q1NodesNoRole as any, q1EdgesValid);
assert(!resQ1NoRole.success && resQ1NoRole.error!.includes('ROLE'), 'Story Bot without Role fails validation');

const q1EdgesBroken: PipelineEdge[] = [
  { id: 'e1', source: '1', target: '3' } // Connects directly input -> LLM
];
const resQ1Broken = validateQuestGraph('w1-m1', q1NodesValid as any, q1EdgesBroken);
assert(!resQ1Broken.success && resQ1Broken.error!.includes('CONNECTION'), 'Story Bot with broken connections fails');


// Test Quest 2: Joke Generator (w1-m2)
console.log('\n[TESTING QUEST 2: JOKE GENERATOR]');
const q2NodesValid: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'cats' } },
  { id: '2', type: 'prompt', data: { label: 'Tell a funny joke about {topic}.' } },
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ2Valid = validateQuestGraph('w1-m2', q2NodesValid as any, q1EdgesValid);
assert(resQ2Valid.success, 'Valid Joke Generator graph passes');

const q2NodesNoVar: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'cats' } },
  { id: '2', type: 'prompt', data: { label: 'Tell a funny joke.' } }, // No {topic} placeholder
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ2NoVar = validateQuestGraph('w1-m2', q2NodesNoVar as any, q1EdgesValid);
assert(!resQ2NoVar.success && resQ2NoVar.error!.includes('variable'), 'Joke Generator without {topic} variable fails');

const q2NodesNoJoke: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'cats' } },
  { id: '2', type: 'prompt', data: { label: 'Write an essay on {topic}.' } }, // No joke keyword
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ2NoJoke = validateQuestGraph('w1-m2', q2NodesNoJoke as any, q1EdgesValid);
assert(!resQ2NoJoke.success && resQ2NoJoke.error!.includes('instruct the AI to write a joke'), 'Joke Generator without joke instructions fails');


// Test Quest 3: Homework Helper (w1-m3)
console.log('\n[TESTING QUEST 3: HOMEWORK HELPER]');
const q3NodesValid: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'Question?' } },
  { id: '4', type: 'context', data: { label: 'Context facts.' } },
  { id: '2', type: 'prompt', data: { label: 'You are a science tutor. Use Context: {context} to answer Question: {question}.' } },
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const q3EdgesValid: PipelineEdge[] = [
  { id: 'e1', source: '1', target: '2' },
  { id: 'e2', source: '4', target: '2' },
  { id: 'e3', source: '2', target: '3' }
];
const resQ3Valid = validateQuestGraph('w1-m3', q3NodesValid as any, q3EdgesValid);
assert(resQ3Valid.success, 'Valid Homework Helper graph passes');

const q3NodesNoContextNode: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'Question?' } },
  { id: '2', type: 'prompt', data: { label: 'You are a tutor. Question: {question}' } },
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ3NoContextNode = validateQuestGraph('w1-m3', q3NodesNoContextNode as any, q1EdgesValid);
assert(!resQ3NoContextNode.success && resQ3NoContextNode.error!.includes('MISSING CONTEXT'), 'Homework Helper missing Context node fails');

const q3NodesNoTutorRole: PipelineNode[] = [
  { id: '1', type: 'input', data: { label: 'Question?' } },
  { id: '4', type: 'context', data: { label: 'Context facts.' } },
  { id: '2', type: 'prompt', data: { label: 'Answer Context: {context} Question: {question}.' } }, // No tutor role keyword
  { id: '3', type: 'llm', data: { label: 'LLM' } }
];
const resQ3NoTutorRole = validateQuestGraph('w1-m3', q3NodesNoTutorRole as any, q3EdgesValid);
assert(!resQ3NoTutorRole.success && resQ3NoTutorRole.error!.includes('ROLE'), 'Homework Helper without Tutor Role fails');

console.log('\n--- GRAPH VALIDATION TESTS COMPLETED ---');
if (failed) {
  process.exit(1);
} else {
  console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
  process.exit(0);
}
