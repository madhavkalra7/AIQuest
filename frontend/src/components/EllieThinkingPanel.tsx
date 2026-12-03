import { AnimatePresence, motion } from 'framer-motion';
import { Brain, Check, Compass, PenLine, Search, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TutorRoute } from '../utils/tutor';
import type { ThinkingTrace } from '../utils/thinkingTrace';

type StepState = 'pending' | 'active' | 'done' | 'blocked' | 'skipped';

const ROUTES: { id: TutorRoute; icon: string; label: string; hint: string }[] = [
  { id: 'notes', icon: '📚', label: 'Answer from AIQuest notes', hint: 'a lesson note matched' },
  { id: 'general', icon: '💡', label: 'General tech knowledge', hint: 'tech question, no note matched' },
  { id: 'refuse', icon: '🚫', label: 'Politely say no', hint: 'not a tech question' },
];

export default function EllieThinkingPanel({ trace, isDark, live, highlightN, onCite }: {
  trace: ThinkingTrace | null;
  isDark: boolean;
  live: boolean;
  highlightN: number | null;
  onCite: (n: number) => void;
}) {
  const strong = isDark ? 'text-white' : 'text-slate-900';
  const muted = isDark ? 'text-text-secondary' : 'text-slate-500';
  const card = isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-black/10';
  const [showAll, setShowAll] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const progress = trace ? [trace.safety, trace.retrieval, trace.generating, trace.route, trace.reply].filter(Boolean).length : 0;

  useEffect(() => { setShowAll(false); }, [trace?.question, trace?.startedAt]);
  // While Ellie is working, keep the newest step in view.
  useEffect(() => {
    if (live && scrollRef.current) scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [live, progress]);

  if (!trace) {
    return (
      <div className="h-full flex flex-col">
        <Header strong={strong} />
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}
            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/30 to-cyan-500/20 border border-primary/40 flex items-center justify-center">
            <Brain size={26} className="text-primary" />
          </motion.div>
          <p className={`text-sm font-semibold mt-3 ${strong}`}>Watch Ellie think</p>
          <p className={`text-xs mt-1 ${muted}`}>
            Ask a question and every step appears here live: the safety check, which lesson notes she found,
            how she decided, her thoughts, and the answer.
          </p>
        </div>
      </div>
    );
  }

  const reply = trace.reply;
  const blocked = trace.route === 'blocked';
  const smalltalk = trace.route === 'smalltalk';
  const finished = Boolean(reply) || Boolean(trace.error);
  const usedN = new Map((reply?.citations || []).map(c => [c.id, c.n]));

  const state = {
    safety: (trace.safety ? (trace.safety.status === 'ok' ? 'done' : 'blocked') : smalltalk ? 'skipped' : 'active') as StepState,
    search: (trace.retrieval ? 'done' : blocked || smalltalk ? 'skipped' : trace.safety ? 'active' : 'pending') as StepState,
    decide: (trace.route && trace.route !== 'blocked' && trace.route !== 'smalltalk' ? (trace.route === 'refuse' ? 'blocked' : 'done')
      : blocked || smalltalk ? 'skipped' : trace.generating ? 'active' : trace.retrieval ? 'active' : 'pending') as StepState,
    think: (reply?.thoughts?.length ? 'done' : finished ? 'skipped' : trace.generating ? 'active' : 'pending') as StepState,
    answer: (reply ? (blocked || trace.route === 'refuse' ? 'blocked' : 'done') : trace.error ? 'blocked' : 'pending') as StepState,
  };
  if (blocked || smalltalk || trace.route === 'refuse') { if (reply?.thoughts?.length) state.think = 'done'; }

  // Which route is shown as chosen in the decision step (live: guess from what is being generated).
  const chosen: TutorRoute | undefined = trace.route && ['notes', 'general', 'refuse'].includes(trace.route)
    ? trace.route : trace.generating?.route;
  const total = reply ? reply.timings.totalMs : null;

  return (
    <div className="h-full flex flex-col min-h-0">
      <Header strong={strong} status={trace.error ? 'error' : !finished ? 'live' : blocked ? 'blocked' : 'done'} total={total} />

      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto pr-1 mt-2">
        {/* The question */}
        <div className={`rounded-xl border px-3 py-2 ${card}`}>
          <p className={`font-mono text-[9px] uppercase tracking-wider ${muted}`}>You asked</p>
          <p className={`text-[13px] leading-snug mt-0.5 ${strong}`}>“{trace.question}”</p>
        </div>

        <ol className="relative mt-3 ml-1">
          {/* 1. Safety */}
          <Step icon={<ShieldCheck size={14} />} title="Safety check" state={state.safety} ms={trace.safety?.ms} isDark={isDark}>
            {smalltalk ? <p className={`text-[11px] ${muted}`}>Just a friendly hello, nothing to check.</p>
              : trace.safety ? (
                <div className="flex flex-wrap gap-1.5">
                  <Chip ok={trace.safety.status !== 'pii'} label="Personal info" />
                  <Chip ok={trace.safety.status !== 'moderation'} label="Kid-safe" pending={trace.safety.status === 'pii'} />
                </div>
              ) : <p className={`text-[11px] ${muted}`}>Checking for personal info and unsafe words…</p>}
          </Step>

          {/* 2. Search */}
          <Step icon={<Search size={14} />} title="Search my lesson notes" state={state.search} ms={trace.retrieval?.ms} isDark={isDark}>
            {trace.retrieval ? (
              <>
                <p className={`text-[11px] ${muted}`}>
                  {trace.retrieval.mode === 'embedding'
                    ? 'I turned your question into 1,536 numbers that capture its meaning and compared it with all 64 notes.'
                    : 'I matched the key words in your question with all 64 notes.'}
                </p>
                <div className="mt-2 space-y-1.5">
                  {trace.retrieval.candidates.slice(0, showAll ? 5 : 3).map((c, i) => {
                    const n = usedN.get(c.id);
                    const pct = Math.max(0, Math.min(1, c.score));
                    const above = c.score >= trace.retrieval!.threshold;
                    const hl = n !== undefined && n === highlightN;
                    return (
                      <motion.button
                        type="button"
                        key={c.id}
                        onClick={() => n !== undefined && onCite(n)}
                        initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                        className={`w-full text-left rounded-lg px-2 py-1.5 border transition-colors ${hl ? 'border-cyber-cyan bg-cyber-cyan/10' : n ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-transparent'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] truncate ${n ? strong : muted}`}>
                            {n ? <b className="text-cyber-cyan font-mono">[{n}] </b> : null}{c.title.replace(/^Concept: /, '')}
                          </span>
                          <span className={`font-mono text-[10px] shrink-0 ${n ? 'text-emerald-400' : above ? strong : muted}`}>{Math.round(c.score * 100)}%</span>
                        </div>
                        <div className="relative h-1.5 mt-1 rounded-full bg-white/10 overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.6, delay: i * 0.06 }}
                            className={`h-full rounded-full ${n ? 'bg-gradient-to-r from-emerald-500 to-cyan-400' : above ? 'bg-primary/70' : 'bg-slate-500/70'}`} />
                          <div className="absolute top-0 bottom-0 w-0.5 bg-amber-400" style={{ left: `${trace.retrieval!.threshold * 100}%` }} />
                        </div>
                        {hl && <p className={`text-[10px] mt-1 leading-snug ${muted}`}>“{c.text.slice(0, 200)}{c.text.length > 200 ? '…' : ''}”</p>}
                      </motion.button>
                    );
                  })}
                </div>
                <div className={`text-[10px] mt-1.5 flex items-center gap-1.5 ${muted}`}>
                  <span className="inline-block w-0.5 h-3 bg-amber-400" /> match line {Math.round(trace.retrieval.threshold * 100)}%
                  <span className="inline-block w-2 h-2 rounded-sm bg-emerald-500 ml-2" /> used
                  {trace.retrieval.candidates.length > 3 && (
                    <button type="button" onClick={() => setShowAll(v => !v)} className="ml-auto text-primary hover:underline">
                      {showAll ? 'show less' : `show ${trace.retrieval.candidates.length - 3} more`}
                    </button>
                  )}
                </div>
              </>
            ) : state.search === 'skipped'
              ? <p className={`text-[11px] ${muted}`}>{blocked ? 'Stopped: nothing is searched after a safety block.' : 'Not needed for a greeting.'}</p>
              : <Dots text="Searching 64 notes" />}
          </Step>

          {/* 3. Decide */}
          <Step icon={<Compass size={14} />} title="Decide how to answer" state={state.decide} isDark={isDark}>
            {state.decide === 'skipped'
              ? <p className={`text-[11px] ${muted}`}>{blocked ? 'Skipped because of the safety block.' : 'A greeting just gets a friendly reply.'}</p>
              : state.decide === 'pending' ? <p className={`text-[11px] ${muted}`}>Waiting for the search…</p>
              : (
                <div className="space-y-1">
                  {ROUTES.map(r => {
                    const on = chosen === r.id;
                    return (
                      <div key={r.id} className={`flex items-center gap-2 rounded-lg px-2 border transition-all ${
                        on ? `py-1 ${r.id === 'refuse' ? 'border-rose-400/60 bg-rose-500/10' : r.id === 'general' ? 'border-amber-400/60 bg-amber-500/10' : 'border-emerald-400/60 bg-emerald-500/10'}`
                          : 'py-0.5 border-transparent opacity-40'}`}>
                        <span className={on ? 'text-sm' : 'text-[11px]'}>{r.icon}</span>
                        <div className="min-w-0">
                          <p className={`font-semibold ${on ? 'text-[11px]' : 'text-[10px]'} ${strong}`}>{r.label}</p>
                          {on && <p className={`text-[10px] ${muted}`}>{r.hint}</p>}
                        </div>
                        {on && (state.decide === 'active'
                          ? <span className="ml-auto w-3 h-3 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                          : <Check size={13} className="ml-auto text-emerald-400" />)}
                      </div>
                    );
                  })}
                </div>
              )}
          </Step>

          {/* 4. Thoughts */}
          <Step icon={<Brain size={14} />} title="Ellie's thoughts" state={state.think} isDark={isDark}>
            {reply?.thoughts?.length ? (
              <div className="space-y-1.5">
                <AnimatePresence>
                  {reply.thoughts.map((t, i) => (
                    <motion.div key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.25 }}
                      className={`relative rounded-xl rounded-tl-sm border px-2.5 py-1.5 text-[12px] leading-snug ${isDark ? 'bg-primary/10 border-primary/30 text-indigo-100' : 'bg-indigo-50 border-indigo-200 text-indigo-900'}`}>
                      <span className="font-mono text-[9px] text-primary font-bold mr-1.5">{i + 1}</span>{t}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : state.think === 'active'
              ? <Dots text={`${trace.generating?.model || 'The AI'} is thinking`} />
              : state.think === 'skipped' ? <p className={`text-[11px] ${muted}`}>No thoughts saved for this reply.</p>
              : <p className={`text-[11px] ${muted}`}>Waiting…</p>}
          </Step>

          {/* 5. Answer */}
          <Step icon={<PenLine size={14} />} title={trace.route === 'refuse' || blocked ? 'Reply' : 'Write the answer'} state={state.answer} ms={reply?.timings.generationMs || undefined} isDark={isDark} last>
            {trace.error ? <p className="text-[11px] text-rose-400">{trace.error}</p>
              : reply ? (
                <>
                  <p className={`text-[11px] ${muted}`}>
                    {reply.source === 'llm' ? `${reply.model} wrote it using ONLY the green notes, citing them as [1], [2]…`
                      : reply.source === 'general' ? `${reply.model} answered from general tech knowledge, so there are no lesson citations.`
                      : reply.source === 'extractive' ? 'The AI writer was offline, so Ellie quoted the best note directly.'
                      : blocked ? 'Ellie replied with a safety reminder instead of an answer.'
                      : trace.route === 'refuse' ? 'Ellie replied politely without guessing.' : 'Ellie replied with a friendly message.'}
                  </p>
                  {reply.citations.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {reply.citations.map(c => (
                        <button type="button" key={c.n} onClick={() => onCite(c.n)}
                          className={`font-mono text-[9px] px-1.5 py-0.5 rounded border transition-colors ${highlightN === c.n ? 'border-cyber-cyan bg-cyber-cyan/15 text-cyber-cyan' : 'border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/10'}`}>
                          [{c.n}] {c.title.replace(/^Concept: /, '').slice(0, 34)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : <p className={`text-[11px] ${muted}`}>{live ? 'Coming up…' : 'Waiting…'}</p>}
          </Step>
        </ol>
      </div>
    </div>
  );
}

function Header({ strong, status, total }: { strong: string; status?: 'live' | 'done' | 'blocked' | 'error'; total?: number | null }) {
  const chip = status === 'live' ? { text: 'THINKING', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/40', dot: 'bg-amber-400 animate-pulse' }
    : status === 'done' ? { text: total != null ? `DONE · ${(total / 1000).toFixed(1)}s` : 'DONE', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40', dot: 'bg-emerald-400' }
    : status === 'blocked' ? { text: 'BLOCKED', cls: 'bg-rose-500/15 text-rose-300 border-rose-400/40', dot: 'bg-rose-400' }
    : status === 'error' ? { text: 'ERROR', cls: 'bg-rose-500/15 text-rose-300 border-rose-400/40', dot: 'bg-rose-400' }
    : null;
  return (
    <div className="flex items-center justify-between gap-2 shrink-0">
      <h4 className={`font-headline text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 ${strong}`}>
        <Brain size={14} className="text-primary" /> Ellie's thinking
      </h4>
      {chip && (
        <span className={`font-mono text-[9px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1.5 ${chip.cls}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${chip.dot}`} />{chip.text}
        </span>
      )}
    </div>
  );
}

function Step({ icon, title, state, ms, isDark, last, children }: {
  icon: ReactNode; title: string; state: StepState; ms?: number; isDark: boolean; last?: boolean; children: ReactNode;
}) {
  const ring = state === 'done' ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
    : state === 'active' ? 'bg-amber-500/15 border-amber-400 text-amber-300'
    : state === 'blocked' ? 'bg-rose-500/15 border-rose-400 text-rose-300'
    : isDark ? 'bg-white/5 border-white/15 text-white/40' : 'bg-slate-100 border-slate-300 text-slate-400';
  const dim = state === 'pending' || state === 'skipped';
  return (
    <li className="relative pl-9 pb-4">
      {!last && <span className={`absolute left-[13px] top-7 bottom-0 w-px ${state === 'done' ? 'bg-emerald-500/40' : isDark ? 'bg-white/10' : 'bg-slate-200'}`} />}
      <span className={`absolute left-0 top-0 w-7 h-7 rounded-full border flex items-center justify-center ${ring}`}>
        {state === 'active' && <motion.span className="absolute inset-0 rounded-full border-2 border-amber-400/60"
          animate={{ scale: [1, 1.35], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 1.1 }} />}
        {state === 'done' ? <Check size={14} /> : state === 'blocked' ? <X size={14} /> : icon}
      </span>
      <div className={`flex items-center justify-between gap-2 min-h-7 ${dim ? 'opacity-60' : ''}`}>
        <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</span>
        {ms !== undefined && ms > 0 && <span className={`font-mono text-[9px] ${isDark ? 'text-white/40' : 'text-slate-400'}`}>{ms} ms</span>}
      </div>
      <div className={`mt-1 ${dim ? 'opacity-70' : ''}`}>{children}</div>
    </li>
  );
}

function Chip({ ok, label, pending }: { ok: boolean; label: string; pending?: boolean }) {
  const cls = pending ? 'border-white/15 text-white/40' : ok ? 'border-emerald-400/50 text-emerald-300 bg-emerald-500/10' : 'border-rose-400/50 text-rose-300 bg-rose-500/10';
  return <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${cls}`}>{pending ? '–' : ok ? '✓' : '✗'} {label}</span>;
}

function Dots({ text }: { text: string }) {
  return (
    <p className="text-[11px] text-amber-300 flex items-center gap-1">
      {text}
      {[0, 1, 2].map(i => (
        <motion.span key={i} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}>.</motion.span>
      ))}
    </p>
  );
}
