import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, expressionInQuestion, optionValue } from './mathEval';
import { generateGame, sanitizeQuestion, StudioInputError, validateStudioRequest, verifyQuestion } from './generator';
import { proceduralQuestions } from './procedural';
import { DraftQuestion } from './types';

test('evaluator: precedence, brackets, powers, percent, "of", unicode operators', () => {
  assert.equal(evaluate('2 + 3 * 4'), 14);
  assert.equal(evaluate('(2 + 3) * 4'), 20);
  assert.equal(evaluate('2^3^1'), 8);
  assert.equal(evaluate('-3 + 5'), 2);
  assert.equal(evaluate('25% of 80'), 20);
  assert.equal(evaluate('3/4 * 20'), 15);
  assert.equal(evaluate('36 × 4'), 144);
  assert.equal(evaluate('144 ÷ 12'), 12);
  assert.equal(evaluate('7 x 8'), 56);
  assert.equal(evaluate('sqrt(81) + 1'), 10);
  assert.equal(evaluate('₹1,250 - 250'), 1000);
});

test('evaluator rejects anything that is not arithmetic', () => {
  assert.throws(() => evaluate('process.exit(1)'));
  assert.throws(() => evaluate('alert(1)'));
  assert.throws(() => evaluate('5 / 0'), /Division by zero/);
  assert.throws(() => evaluate('2 +'));
  assert.throws(() => evaluate('2 ^ 99'), /Exponent too large/);
});

test('option parsing handles money, units, fractions and percents', () => {
  assert.equal(optionValue('₹1,250'), 1250);
  assert.equal(optionValue('45 cm'), 45);
  assert.equal(optionValue('3/4'), 0.75);
  assert.equal(optionValue('1 1/2'), 1.5);
  assert.equal(optionValue('x = 8'), 8);
  assert.equal(optionValue('25%'), 25);
  assert.equal(optionValue('-7'), -7);
  assert.equal(optionValue('Jupiter'), null);
  assert.equal(optionValue('2 hours 30 minutes'), null);
});

test('arithmetic is found inside question text', () => {
  assert.equal(evaluate(expressionInQuestion('What is 36 × 4?')!), 144);
  assert.equal(evaluate(expressionInQuestion('Find 25% of 80.')!), 20);
  assert.equal(expressionInQuestion('Which planet is the largest?'), null);
});

const q = (over: Partial<DraftQuestion>): DraftQuestion => ({
  question: 'What is 12 × 12?', options: ['124', '144', '142', '154'], answerIndex: 1,
  kind: 'math', expression: '12*12', hint: 'h', explanation: 'e', ...over,
});

test('verifier: correct key is verified, wrong key is corrected', () => {
  assert.deepEqual(verifyQuestion(q({})), { ok: true, status: 'verified', answerIndex: 1, value: 144, checkedWith: '12*12' });
  const fixed = verifyQuestion(q({ answerIndex: 3 }));
  assert.equal(fixed.ok && fixed.status, 'corrected');
  assert.equal(fixed.ok && fixed.answerIndex, 1);
});

test('verifier: a wrong key in a word problem is dropped, not guessed', () => {
  const word = verifyQuestion(q({ question: 'Riya has 12 boxes with 12 pens each. How many pens?', answerIndex: 0 }));
  assert.equal(!word.ok && word.reason, 'answer key disagrees with the working and could not be confirmed');
  const fine = verifyQuestion(q({ question: 'Riya has 12 boxes with 12 pens each. How many pens?' }));
  assert.equal(fine.ok && fine.status, 'verified');
});

test('verifier: rejects when no option matches, duplicates match, or nothing is checkable', () => {
  const none = verifyQuestion(q({ options: ['124', '143', '142', '154'] }));
  assert.equal(none.ok, false);
  const dup = verifyQuestion(q({ options: ['144', '₹144', '142', '154'] }));
  assert.equal(!dup.ok && dup.reason, 'two options have the same value');
  const unknowable = verifyQuestion(q({ question: 'How many sweets?', expression: 'lots' }));
  assert.equal(!unknowable.ok && unknowable.reason, 'no checkable expression');
});

test('verifier: falls back to the question text and catches mislabelled concept questions', () => {
  const noExpr = verifyQuestion(q({ expression: undefined, answerIndex: 0 }));
  assert.equal(noExpr.ok && noExpr.status, 'corrected');
  const sneaky = verifyQuestion(q({ kind: 'concept', expression: undefined, answerIndex: 2 }));
  assert.equal(sneaky.ok && sneaky.status, 'corrected');
  const concept = verifyQuestion(q({ kind: 'concept', question: 'Which planet is the largest?', options: ['Mars', 'Jupiter', 'Venus', 'Earth'], expression: undefined }));
  assert.equal(concept.ok && concept.status, 'concept');
});

test('sanitizer enforces 4 distinct options and a valid answer index', () => {
  assert.equal(sanitizeQuestion({ question: 'x', options: ['1', '2', '3'], answerIndex: 0 }), 'needs exactly 4 options');
  assert.equal(sanitizeQuestion({ question: 'x', options: ['1', '1', '3', '4'], answerIndex: 0 }), 'duplicate options');
  assert.equal(sanitizeQuestion({ question: 'x', options: ['1', '2', '3', '4'], answerIndex: 4 }), 'invalid answer index');
  const ok = sanitizeQuestion({ question: 'What is 2+2?', options: [4, 5, 6, 7], answerIndex: 0, expression: '2+2' });
  assert.equal(typeof ok === 'object' && ok.kind, 'math');
});

test('request validation', () => {
  assert.deepEqual(validateStudioRequest({ topic: 'Tables', grade: 5, count: 5 }), { topic: 'Tables', grade: 5, count: 5 });
  assert.throws(() => validateStudioRequest({ topic: '', grade: 5 }), StudioInputError);
  assert.throws(() => validateStudioRequest({ topic: 'x', grade: 12 }), /CLASS/);
  assert.throws(() => validateStudioRequest({ topic: 'x', grade: 5, count: 50 }), /QUESTIONS/);
});

test('procedural generator: every question verifies and is unique', () => {
  for (const topic of ['multiplication tables', 'fractions', 'percentages', 'BODMAS', 'mental maths']) {
    for (const grade of [3, 5, 6, 8]) {
      const qs = proceduralQuestions(topic, grade, 10, grade * 7 + topic.length);
      assert.equal(qs.length, 10);
      assert.equal(new Set(qs.map(x => x.question)).size, 10);
      for (const pq of qs) {
        const v = verifyQuestion(pq);
        assert.ok(v.ok && v.status === 'verified', `${topic}/${grade}: ${pq.question}`);
      }
    }
  }
});

test('generateGame: AI draft is verified, corrected and topped up', async () => {
  const draft = {
    title: 'Table Turbo', intro: 'Go!',
    questions: [
      { question: 'What is 6 × 7?', options: ['42', '48', '36', '49'], answerIndex: 0, kind: 'math', expression: '6*7', hint: 'h', explanation: 'e' },
      { question: 'What is 9 × 8?', options: ['72', '81', '64', '70'], answerIndex: 2, kind: 'math', expression: '9*8', hint: 'h', explanation: 'e' },
      { question: 'What is 7 × 7?', options: ['48', '47', '50', '42'], answerIndex: 0, kind: 'math', expression: '7*7', hint: 'h', explanation: 'e' },
    ],
  };
  const game = await generateGame({ topic: 'multiplication tables', grade: 5, count: 4, seed: 1 }, {
    generate: async () => JSON.stringify(draft), moderate: null, model: 'test-model',
  });
  assert.equal(game.title, 'Table Turbo');
  assert.equal(game.questions.length, 4);
  assert.equal(game.report.verified + game.report.corrected, 4);
  assert.equal(game.report.corrected, 1);
  assert.deepEqual(game.report.corrections, [{ question: 'What is 9 × 8?', aiAnswer: '64', fixedTo: '72' }]);
  assert.equal(game.report.rejected, 1); // 7 × 7 had no correct option
  assert.equal(game.report.toppedUp, 2);
  assert.equal(game.report.source, 'mixed');
  assert.equal(game.questions[1].answerIndex, 0);
});

test('generateGame: unsafe topics are refused; offline mode uses procedural maths', async () => {
  await assert.rejects(generateGame({ topic: 'x', grade: 5, count: 3 }, {
    generate: null, moderate: async () => ({ flagged: true, categories: ['violence'] }),
  }), StudioInputError);
  const offline = await generateGame({ topic: 'fractions', grade: 6, count: 5, seed: 3 }, { generate: null, moderate: null });
  assert.equal(offline.report.source, 'procedural');
  assert.equal(offline.questions.length, 5);
});
