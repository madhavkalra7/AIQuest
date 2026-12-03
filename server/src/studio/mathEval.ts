// A tiny, safe arithmetic evaluator (no eval / Function). Used to check that every
// maths question the AI writes actually has the answer it claims.
// Grammar:  expr := term (('+'|'-') term)*
//           term := unary (('*'|'/') unary | 'of' unary)*
//           unary := '-' unary | power
//           power := postfix ('^' unary)?
//           postfix := primary '%'*
//           primary := number | '(' expr ')' | 'sqrt' '(' expr ')'

type Tok = { t: 'num'; v: number } | { t: 'op'; v: string };

export function normalizeExpression(src: string): string {
  return src
    .replace(/[×✕]/g, '*')
    .replace(/(?<=[\d)]\s*)[xX](?=\s*[\d(])/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/√/g, 'sqrt')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/[₹$]/g, '')
    .replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/=\s*\??\s*$/, '')
    .trim();
}

function tokenize(src: string): Tok[] {
  const s = normalizeExpression(src);
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^\d+(?:\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    if (s.startsWith('sqrt', i)) { out.push({ t: 'op', v: 'sqrt' }); i += 4; continue; }
    if (/^of\b/i.test(s.slice(i))) { out.push({ t: 'op', v: 'of' }); i += 2; continue; }
    if ('+-*/^()%'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`Unexpected "${c}" in expression`);
  }
  if (out.length > 60) throw new Error('Expression too long');
  return out;
}

export function evaluate(src: string): number {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v;
  const expect = (v: string) => { if (!isOp(v)) throw new Error(`Expected "${v}"`); p++; };

  const primary = (): number => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.t === 'num') { p++; return tok.v; }
    if (tok.v === '(') { p++; const v = expr(); expect(')'); return v; }
    if (tok.v === 'sqrt') {
      p++; expect('('); const v = expr(); expect(')');
      if (v < 0) throw new Error('Square root of a negative number');
      return Math.sqrt(v);
    }
    throw new Error(`Unexpected "${tok.v}"`);
  };
  const postfix = (): number => { let v = primary(); while (isOp('%')) { p++; v /= 100; } return v; };
  const power = (): number => {
    const base = postfix();
    if (isOp('^')) { p++; const e = unary(); if (Math.abs(e) > 12) throw new Error('Exponent too large'); return Math.pow(base, e); }
    return base;
  };
  const unary = (): number => (isOp('-') ? (p++, -unary()) : isOp('+') ? (p++, unary()) : power());
  const term = (): number => {
    let v = unary();
    for (;;) {
      if (isOp('*') || isOp('of')) { p++; v *= unary(); }
      else if (isOp('/')) { p++; const d = unary(); if (d === 0) throw new Error('Division by zero'); v /= d; }
      else return v;
    }
  };
  const expr = (): number => {
    let v = term();
    for (;;) {
      if (isOp('+')) { p++; v += term(); }
      else if (isOp('-')) { p++; v -= term(); }
      else return v;
    }
  };

  const value = expr();
  if (p !== toks.length) throw new Error('Unexpected extra input in expression');
  if (!Number.isFinite(value)) throw new Error('Result is not a finite number');
  return value;
}

/**
 * Reads the numeric value of an answer option such as "144", "₹1,250", "3/4", "1 1/2",
 * "-7", "12.5 cm", "x = 8", "25%". Returns null if the option is not a single number.
 */
export function optionValue(option: string): number | null {
  let s = option.trim().replace(/^[a-z]\s*=\s*/i, '').replace(/[₹$]/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/[−–]/g, '-');
  // "25%" is compared as 25: the expression for a percent answer yields the percent number.
  s = s.replace(/%|\bpercent\b/gi, '').trim();
  // strip a single trailing unit word ("cm", "apples", "rupees", "km/h")
  s = s.replace(/\s*[a-z][a-z/²³]*\.?$/i, '').trim();
  let v: number | null = null;
  let m: RegExpExecArray | null;
  if ((m = /^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s))) v = Math.sign(+m[1] || 1) * (Math.abs(+m[1]) + +m[2] / +m[3]);
  else if ((m = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s))) v = +m[2] === 0 ? null : +m[1] / +m[2];
  else if ((m = /^-?\d+(?:\.\d+)?$/.exec(s))) v = +m[0];
  return v !== null && Number.isFinite(v) ? v : null;
}

export function sameNumber(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Pulls a bare arithmetic expression out of a question like "What is 36 × 4?" (null if none). */
export function expressionInQuestion(question: string): string | null {
  const norm = normalizeExpression(question.replace(/\?/g, ' '));
  const m = norm.match(/(?:sqrt\s*\(\s*)?[-(]*\s*\d+(?:\.\d+)?\s*%?\)*(?:\s*(?:[-+*/^]|of)\s*(?:sqrt\s*\(\s*)?\(*\s*\d+(?:\.\d+)?\s*%?\)*)+/i);
  if (!m) return null;
  try { evaluate(m[0]); return m[0].trim(); } catch { return null; }
}
