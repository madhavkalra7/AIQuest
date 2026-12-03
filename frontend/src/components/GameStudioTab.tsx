import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles, Play, RefreshCw, Lightbulb, Timer, Flame, CheckCircle2, XCircle, Wrench, ShieldCheck, ChevronDown, ChevronUp,
  Search, X, Dices, ArrowRight, Clock, GraduationCap, ListChecks, Star, Coins,
} from 'lucide-react';
import { generateStudioGame, type GameQuestion, type StudioGame } from '../utils/studio';
import { synthAudio } from '../utils/synthAudio';

interface Props {
  isDark: boolean;
  userXp: number;
  userCoins: number;
  onAward: (xp: number, coins: number) => void;
}

type Screen = 'setup' | 'building' | 'ready' | 'play' | 'done';

type Subject = 'Maths' | 'Science' | 'AI';

const EXAMPLES: { topic: string; short: string; emoji: string; subject: Subject; grade: number }[] = [
  { topic: 'Mental maths: multiplication tables', short: 'Times tables', emoji: '✖️', subject: 'Maths', grade: 5 },
  { topic: 'Fractions of a number', short: 'Fractions', emoji: '🍕', subject: 'Maths', grade: 5 },
  { topic: 'Percentages and discounts', short: 'Percentages & discounts', emoji: '🏷️', subject: 'Maths', grade: 6 },
  { topic: 'Speed, distance and time', short: 'Speed, distance & time', emoji: '🚀', subject: 'Maths', grade: 7 },
  { topic: 'Solar system', short: 'Solar system', emoji: '🪐', subject: 'Science', grade: 5 },
  { topic: 'How AI learns from examples', short: 'How AI learns', emoji: '🤖', subject: 'AI', grade: 6 },
];

const SUBJECTS: Record<Subject, { wash: string; chip: string; chipLight: string; on: string }> = {
  Maths: { wash: 'from-indigo-500/20 to-transparent', chip: 'bg-indigo-500/20 text-indigo-300', chipLight: 'bg-indigo-100 text-indigo-700', on: 'border-indigo-400 bg-indigo-500/10' },
  Science: { wash: 'from-emerald-500/20 to-transparent', chip: 'bg-emerald-500/20 text-emerald-300', chipLight: 'bg-emerald-100 text-emerald-700', on: 'border-emerald-400 bg-emerald-500/10' },
  AI: { wash: 'from-cyan-500/20 to-transparent', chip: 'bg-cyan-500/20 text-cyan-300', chipLight: 'bg-cyan-100 text-cyan-700', on: 'border-cyan-400 bg-cyan-500/10' },
};

const LENGTHS = [
  { count: 5, label: 'Quick', emoji: '⚡' },
  { count: 8, label: 'Normal', emoji: '🎯' },
  { count: 10, label: 'Challenge', emoji: '🏆' },
];

const TRUST_STEPS = [
  { emoji: '✍️', title: 'AI writes the questions', text: 'Each maths question comes with its working, like 36 × 4.' },
  { emoji: '🧮', title: 'A calculator re-checks them', text: 'AIQuest works out every answer itself. Wrong answer keys are removed.' },
  { emoji: '🛡️', title: 'Safety filter', text: 'Unsafe topics and words are blocked before you play.' },
];

const BUILD_STEPS = ['Writing questions with AI', 'Re-computing every maths answer', 'Checking options and safety', 'Packing the game'];

export default function GameStudioTab({ isDark, userXp, userCoins, onAward }: Props) {
  const [screen, setScreen] = useState<Screen>('setup');
  const [topic, setTopic] = useState('');
  const [grade, setGrade] = useState(5);
  const [count, setCount] = useState(8);
  const [game, setGame] = useState<StudioGame | null>(null);
  const [error, setError] = useState('');
  const [buildStep, setBuildStep] = useState(0);
  const [showKey, setShowKey] = useState(false);

  // play state
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [claimed, setClaimed] = useState(false);
  const timer = useRef<number | null>(null);

  const strong = isDark ? 'text-white' : 'text-black';
  const muted = isDark ? 'text-text-secondary' : 'text-slate-500';
  const panel = isDark ? 'bg-black/30 border-white/10' : 'bg-white/70 border-black/10';
  const card = isDark ? 'bg-[#0b101c]/70 border-white/10 backdrop-blur-xl' : 'bg-white/75 border-indigo-100 backdrop-blur-xl shadow-[0_12px_40px_rgba(31,38,135,0.06)]';
  const secondsPerQ = grade <= 4 ? 30 : 20;

  const surprise = () => {
    const pool = EXAMPLES.filter(e => e.topic !== topic);
    const ex = pool[Math.floor(Math.random() * pool.length)];
    setTopic(ex.topic); setGrade(ex.grade); setError('');
    synthAudio.playClick();
  };

  const build = async (t = topic, g = grade) => {
    if (!t.trim()) { setError('Type a topic first, like "fractions" or "solar system".'); return; }
    setError('');
    setScreen('building');
    setBuildStep(0);
    const stepper = window.setInterval(() => setBuildStep(s => Math.min(BUILD_STEPS.length - 1, s + 1)), 2600);
    try {
      const result = await generateStudioGame(t.trim(), g, count);
      if (!result.questions.length) throw new Error('No questions survived the checks. Try a different topic.');
      setGame(result);
      setShowKey(false);
      setScreen('ready');
    } catch (e: any) {
      setError(e?.message || 'Could not build the game.');
      setScreen('setup');
    } finally {
      window.clearInterval(stepper);
    }
  };

  const start = () => {
    setQi(0); setPicked(null); setHintShown(false); setScore(0); setStreak(0); setBestStreak(0); setCorrect(0); setClaimed(false);
    setTimeLeft(secondsPerQ);
    setScreen('play');
    synthAudio.playClick();
  };

  const q: GameQuestion | undefined = game?.questions[qi];

  // countdown
  useEffect(() => {
    if (screen !== 'play' || picked !== null) return;
    timer.current = window.setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [screen, picked, qi]);

  useEffect(() => {
    if (screen === 'play' && picked === null && timeLeft <= 0) choose(-1);
  });

  const choose = (i: number) => {
    if (!q || picked !== null) return;
    if (timer.current) window.clearInterval(timer.current);
    setPicked(i);
    if (i === q.answerIndex) {
      const s = streak + 1;
      setStreak(s);
      setBestStreak(b => Math.max(b, s));
      setCorrect(c => c + 1);
      setScore(sc => sc + 10 + Math.max(0, timeLeft) + (s >= 2 ? s * 2 : 0) - (hintShown ? 5 : 0));
      synthAudio.playSuccess();
    } else {
      setStreak(0);
      synthAudio.playFailure();
    }
  };

  const next = () => {
    if (!game) return;
    if (qi + 1 >= game.questions.length) { setScreen('done'); synthAudio.playFanfare(); return; }
    setQi(qi + 1); setPicked(null); setHintShown(false); setTimeLeft(secondsPerQ);
  };

  const xpEarned = Math.min(50, correct * 5);
  const coinsEarned = correct * 2;

  // ---------- screens ----------

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      <div className={`pb-3 border-b shrink-0 flex flex-wrap items-center justify-between gap-3 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/30 to-cyan-500/20 border border-primary/30 flex items-center justify-center shadow-[0_0_18px_rgba(99,102,241,0.35)]">
            <img src="/2dassets/icon-spellbook.png" alt="" className="w-8 h-8 object-contain" />
          </div>
          <div>
            <h3 className={`font-headline text-base font-black uppercase tracking-wide ${strong}`}>AI Game Studio</h3>
            <p className={`text-xs mt-0.5 ${muted}`}>Pick a topic, and AI turns it into a quiz game. Every maths answer is double-checked.</p>
          </div>
        </div>
        {screen !== 'setup' && screen !== 'building' && (
          <button onClick={() => setScreen('setup')} className={`h-9 px-4 rounded-xl border font-mono text-[10px] font-bold uppercase ${panel} ${muted} hover:text-primary hover:border-primary/50`}>
            + New game
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pt-4 pr-1">
        <AnimatePresence mode="wait">
          {screen === 'setup' && (
            <motion.div key="setup" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="max-w-6xl mx-auto grid lg:grid-cols-[minmax(0,1fr)_330px] gap-5 pb-4">
              {/* ---------- left: the three steps ---------- */}
              <div className="space-y-4 min-w-0">
                {/* Step 1: topic */}
                <section className={`rounded-3xl border p-5 ${card}`}>
                  <StepTitle n={1} title="Choose a topic" hint="Type anything, or tap a card" isDark={isDark} />
                  <div className={`mt-3 flex items-center gap-2 rounded-2xl border px-3 h-14 transition-all focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.25)] ${isDark ? 'bg-black/40 border-white/10' : 'bg-white border-black/10'}`}>
                    <Search size={18} className={muted} />
                    <input
                      value={topic}
                      onChange={e => setTopic(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') void build(); }}
                      maxLength={80}
                      placeholder="e.g. Multiplication tables, planets, how AI learns…"
                      className={`flex-1 min-w-0 bg-transparent outline-none text-[15px] font-medium ${isDark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/35'}`}
                    />
                    {topic && (
                      <button onClick={() => setTopic('')} title="Clear" className={`p-1 rounded-lg ${muted} hover:text-rose-400`}><X size={16} /></button>
                    )}
                    <button onClick={surprise} title="Pick a random topic"
                      className="shrink-0 h-9 px-3 rounded-xl border border-cyber-cyan/40 bg-cyber-cyan/10 text-cyber-cyan text-[11px] font-bold uppercase flex items-center gap-1.5 hover:bg-cyber-cyan/20">
                      <Dices size={15} /> <span className="hidden sm:inline">Surprise me</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-4">
                    {EXAMPLES.map(ex => {
                      const on = topic === ex.topic;
                      const tone = SUBJECTS[ex.subject];
                      return (
                        <motion.button key={ex.topic} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
                          onClick={() => { setTopic(ex.topic); setGrade(ex.grade); setError(''); synthAudio.playClick(); }}
                          className={`relative text-left rounded-2xl border p-3 overflow-hidden transition-all ${on
                            ? `${tone.on} shadow-[0_0_18px_rgba(99,102,241,0.35)]`
                            : isDark ? 'border-white/10 bg-white/[0.03] hover:border-white/25' : 'border-black/10 bg-white/70 hover:border-primary/40'}`}>
                          <div className={`absolute inset-0 bg-gradient-to-br ${tone.wash} ${on ? 'opacity-100' : 'opacity-40'} pointer-events-none`} />
                          <div className="relative flex items-start justify-between gap-2">
                            <span className="text-2xl leading-none">{ex.emoji}</span>
                            <span className={`font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md ${isDark ? tone.chip : tone.chipLight}`}>{ex.subject}</span>
                          </div>
                          <p className={`relative mt-2 text-sm font-bold leading-tight ${strong}`}>{ex.short}</p>
                          <p className={`relative text-[11px] mt-0.5 ${muted}`}>Class {ex.grade}</p>
                          {on && <CheckCircle2 size={16} className="absolute bottom-2.5 right-2.5 text-emerald-400" />}
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* Step 2 + 3 */}
                <div className="grid md:grid-cols-2 gap-4">
                  <section className={`rounded-3xl border p-5 ${card}`}>
                    <StepTitle n={2} title="Pick the class" hint="Sets how hard it is" isDark={isDark} />
                    <div className="grid grid-cols-6 gap-1.5 mt-3">
                      {[3, 4, 5, 6, 7, 8].map(g => (
                        <button key={g} onClick={() => setGrade(g)}
                          className={`h-14 rounded-xl border flex flex-col items-center justify-center transition-all ${grade === g
                            ? 'bg-gradient-to-b from-primary to-[#4f46e5] border-[#818cf8] text-white shadow-[0_0_14px_rgba(99,102,241,0.5)] -translate-y-0.5'
                            : `${panel} ${strong} hover:border-primary/50`}`}>
                          <span className={`font-mono text-[8px] uppercase ${grade === g ? 'text-white/75' : muted}`}>Class</span>
                          <span className="font-headline font-black text-lg leading-none">{g}</span>
                        </button>
                      ))}
                    </div>
                    <p className={`text-[11px] mt-2.5 flex items-center gap-1.5 ${muted}`}>
                      <Timer size={13} /> {secondsPerQ} seconds per question for class {grade}
                    </p>
                  </section>

                  <section className={`rounded-3xl border p-5 ${card}`}>
                    <StepTitle n={3} title="How long?" hint="Number of questions" isDark={isDark} />
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {LENGTHS.map(l => (
                        <button key={l.count} onClick={() => setCount(l.count)}
                          className={`h-14 rounded-xl border flex flex-col items-center justify-center transition-all ${count === l.count
                            ? 'bg-gradient-to-b from-emerald-500 to-cyan-600 border-emerald-300 text-white shadow-[0_0_14px_rgba(16,185,129,0.45)] -translate-y-0.5'
                            : `${panel} ${strong} hover:border-emerald-400/50`}`}>
                          <span className="text-[13px] font-black leading-none">{l.emoji} {l.count}</span>
                          <span className={`font-mono text-[9px] uppercase mt-1 ${count === l.count ? 'text-white/85' : muted}`}>{l.label}</span>
                        </button>
                      ))}
                    </div>
                    <p className={`text-[11px] mt-2.5 flex items-center gap-1.5 ${muted}`}>
                      <Clock size={13} /> About {Math.max(1, Math.round((count * secondsPerQ) / 60))} minutes to play
                    </p>
                  </section>
                </div>

                {error && (
                  <p className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-300 flex items-center gap-2">
                    <Lightbulb size={14} /> {error}
                  </p>
                )}

                <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} onClick={() => void build()}
                  className="game-btn-primary w-full h-14 rounded-2xl flex items-center justify-center gap-2.5 text-[15px]">
                  <Sparkles size={18} /> {topic.trim() ? `Build my ${count}-question game` : 'Build my game'} <ArrowRight size={18} />
                </motion.button>
              </div>

              {/* ---------- right: live preview ---------- */}
              <aside className="space-y-4">
                <div className={`rounded-3xl border p-5 relative overflow-hidden ${card}`}>
                  <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
                  <div className="relative flex items-end gap-3">
                    <img src="/guider/pose-wave.png" alt="Ellie" className="w-20 h-24 object-contain shrink-0 drop-shadow-[0_6px_14px_rgba(99,102,241,0.45)]" />
                    <div className={`relative mb-3 rounded-2xl rounded-bl-sm border px-3 py-2 text-xs leading-snug ${isDark ? 'bg-white/5 border-white/10 text-white/90' : 'bg-indigo-50 border-indigo-100 text-slate-700'}`}>
                      {topic.trim() ? <>Ooh, <b>{topic.trim().length > 34 ? `${topic.trim().slice(0, 33)}…` : topic.trim()}</b>! Ready when you are.</> : 'What should we play today? Pick a topic!'}
                    </div>
                  </div>

                  <p className={`relative font-mono text-[10px] font-bold uppercase tracking-wider mt-4 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>Your game</p>
                  <p className={`relative font-headline font-black text-lg leading-tight mt-1 ${topic.trim() ? strong : muted}`}>
                    {topic.trim() || 'No topic yet'}
                  </p>
                  <div className="relative grid grid-cols-2 gap-2 mt-3">
                    <PreviewTile icon={<GraduationCap size={14} />} label="Class" value={String(grade)} isDark={isDark} />
                    <PreviewTile icon={<ListChecks size={14} />} label="Questions" value={String(count)} isDark={isDark} />
                    <PreviewTile icon={<Star size={14} />} label="Up to" value={`${Math.min(50, count * 5)} XP`} tone="text-primary" isDark={isDark} />
                    <PreviewTile icon={<Coins size={14} />} label="Up to" value={`${count * 2} coins`} tone="text-amber-400" isDark={isDark} />
                  </div>
                </div>

                <div className={`rounded-3xl border p-5 ${card}`}>
                  <p className={`font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    <ShieldCheck size={13} /> Why the answers are right
                  </p>
                  <ol className="mt-3 space-y-3">
                    {TRUST_STEPS.map((t, i) => (
                      <li key={t.title} className="flex gap-3">
                        <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>{t.emoji}</span>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold ${strong}`}>{i + 1}. {t.title}</p>
                          <p className={`text-[11px] leading-snug mt-0.5 ${muted}`}>{t.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </aside>
            </motion.div>
          )}

          {screen === 'building' && (
            <motion.div key="building" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-lg mx-auto pt-4">
              <div className={`rounded-3xl border p-6 text-center relative overflow-hidden ${card}`}>
                <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
                <motion.img src="/2dassets/icon-spellbook.png" alt="" className="relative w-20 h-20 mx-auto object-contain"
                  animate={{ rotate: [0, -6, 6, 0], y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} />
                <p className={`relative font-mono text-[10px] font-bold uppercase tracking-wider mt-3 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>Building your game</p>
                <p className={`relative font-headline font-black text-lg mt-1 ${strong}`}>{topic}</p>
                <div className={`relative h-2 rounded-full mt-4 overflow-hidden ${isDark ? 'bg-white/10' : 'bg-black/10'}`}>
                  <motion.div className="h-full bg-gradient-to-r from-primary via-cyan-400 to-emerald-400"
                    animate={{ width: `${((buildStep + 1) / BUILD_STEPS.length) * 92}%` }} transition={{ duration: 0.8 }} />
                </div>
                <div className="relative mt-5 space-y-2 text-left">
                  {BUILD_STEPS.map((s, i) => (
                    <div key={s} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all ${i === buildStep
                      ? 'border-primary/50 bg-primary/10' : isDark ? 'border-white/5 bg-white/[0.02]' : 'border-black/5 bg-white/60'} ${i <= buildStep ? strong : muted}`}>
                      {i < buildStep ? <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                        : i === buildStep ? <span className="w-[18px] h-[18px] rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
                        : <span className={`w-[18px] h-[18px] rounded-full border shrink-0 ${isDark ? 'border-white/20' : 'border-black/20'}`} />}
                      {s}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {screen === 'ready' && game && (
            <motion.div key="ready" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-3xl mx-auto">
              <div className={`rounded-2xl border p-5 ${panel}`}>
                <p className={`font-mono text-[10px] uppercase ${muted}`}>Class {game.grade} · {game.topic}</p>
                <h2 className={`font-headline text-2xl font-black mt-1 ${strong}`}>{game.title}</h2>
                <p className={`text-sm mt-1 ${muted}`}>{game.intro}</p>

                {/* Generation report */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                  <Stat icon={<ShieldCheck size={14} />} label="Maths verified" value={game.report.verified} tone="text-emerald-400" />
                  <Stat icon={<Wrench size={14} />} label="Answer keys fixed" value={game.report.corrected} tone="text-amber-400" />
                  <Stat icon={<XCircle size={14} />} label="Rejected" value={game.report.rejected} tone="text-rose-400" />
                  <Stat icon={<Lightbulb size={14} />} label="Concept Qs" value={game.report.concept} tone="text-cyber-cyan" />
                </div>
                <p className={`font-mono text-[10px] mt-3 ${muted}`}>
                  {game.report.source === 'procedural' ? 'Built by the offline maths generator' : `Written by ${game.report.model}`}
                  {game.report.toppedUp ? ` · ${game.report.toppedUp} extra question${game.report.toppedUp > 1 ? 's' : ''} from the maths generator` : ''}
                  {' '}· {(game.report.latencyMs / 1000).toFixed(1)} s
                </p>
                {game.report.note && <p className="text-xs text-amber-400 mt-1">{game.report.note}</p>}
                {[...game.report.corrections.map(c => `Fixed: "${c.question}" (AI said ${c.aiAnswer}, correct is ${c.fixedTo})`),
                  ...game.report.rejections.map(r => `Removed: "${r.question}" (${r.reason})`)].map(t => (
                  <p key={t} className={`text-[11px] mt-1 ${muted}`}>• {t}</p>
                ))}

                <div className="flex flex-wrap gap-2 mt-5">
                  <button onClick={start} className="game-btn-primary h-11 px-6 rounded-xl flex items-center gap-2 text-sm"><Play size={16} /> Play now</button>
                  <button onClick={() => void build(game.topic, game.grade)} className={`h-11 px-4 rounded-xl border text-xs font-bold uppercase flex items-center gap-2 ${panel} ${strong}`}><RefreshCw size={14} /> Regenerate</button>
                  <button onClick={() => setShowKey(s => !s)} className={`h-11 px-4 rounded-xl border text-xs font-bold uppercase flex items-center gap-2 ${panel} ${muted}`}>
                    {showKey ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Teacher answer key
                  </button>
                </div>
              </div>

              {showKey && (
                <div className="mt-3 space-y-2">
                  {game.questions.map((x, i) => (
                    <div key={x.id} className={`rounded-xl border p-3 text-sm ${panel}`}>
                      <div className="flex items-start justify-between gap-2">
                        <span className={strong}>{i + 1}. {x.question}</span>
                        <CheckBadge q={x} />
                      </div>
                      <p className="text-emerald-400 text-xs mt-1">✔ {x.options[x.answerIndex]}{x.expression ? <span className={`font-mono ${muted}`}> · checked: {x.expression}</span> : null}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {screen === 'play' && game && q && (
            <motion.div key={`play-${qi}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="max-w-3xl mx-auto">
              {/* HUD */}
              <div className="flex items-center justify-between gap-3 font-mono text-xs font-bold">
                <span className={muted}>Q {qi + 1}/{game.questions.length}</span>
                <span className={`flex items-center gap-1 ${streak >= 2 ? 'text-orange-400' : muted}`}><Flame size={14} /> streak {streak}</span>
                <span className="text-primary">⭐ {score}</span>
                <span className={`flex items-center gap-1 ${timeLeft <= 5 ? 'text-rose-400 animate-pulse' : strong}`}><Timer size={14} /> {Math.max(0, timeLeft)}s</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
                <motion.div className={`h-full ${timeLeft <= 5 ? 'bg-rose-500' : 'bg-gradient-to-r from-primary to-cyan-400'}`}
                  animate={{ width: `${(Math.max(0, timeLeft) / secondsPerQ) * 100}%` }} transition={{ duration: 0.4 }} />
              </div>

              <div className={`rounded-2xl border p-5 mt-4 ${panel}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className={`font-headline text-lg sm:text-xl font-black leading-snug ${strong}`}>{q.question}</h2>
                  <CheckBadge q={q} />
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5 mt-4">
                  {q.options.map((opt, i) => {
                    const isAns = i === q.answerIndex;
                    const state = picked === null ? 'idle' : isAns ? 'right' : i === picked ? 'wrong' : 'dim';
                    return (
                      <motion.button key={i} whileTap={{ scale: 0.97 }} onClick={() => choose(i)} disabled={picked !== null}
                        className={`min-h-[52px] rounded-xl border px-4 py-2 text-left text-sm font-semibold flex items-center gap-3 transition-all ${
                          state === 'right' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : state === 'wrong' ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                            : state === 'dim' ? `${panel} opacity-50 ${strong}`
                            : `${panel} ${strong} hover:border-primary hover:shadow-[0_0_12px_rgba(99,102,241,0.35)]`}`}>
                        <span className="w-7 h-7 rounded-lg bg-primary/20 text-primary font-mono text-xs flex items-center justify-center shrink-0">{'ABCD'[i]}</span>
                        {opt}
                      </motion.button>
                    );
                  })}
                </div>

                {picked === null ? (
                  <button onClick={() => setHintShown(true)} disabled={hintShown}
                    className={`mt-4 text-xs flex items-center gap-1.5 ${hintShown ? 'text-amber-300' : `${muted} hover:text-amber-300`}`}>
                    <Lightbulb size={14} /> {hintShown ? q.hint : 'Need a hint? (−5 points)'}
                  </button>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                    <p className={`text-sm font-bold ${picked === q.answerIndex ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {picked === q.answerIndex ? (streak >= 3 ? `🔥 ${streak} in a row!` : '✅ Correct!') : picked === -1 ? `⏰ Time's up! Answer: ${q.options[q.answerIndex]}` : `❌ Not quite. Answer: ${q.options[q.answerIndex]}`}
                    </p>
                    {q.explanation && <p className={`text-sm mt-1 ${muted}`}>{q.explanation}</p>}
                    <button onClick={next} className="game-btn-primary h-10 px-5 rounded-xl mt-3 text-xs">
                      {qi + 1 >= game.questions.length ? 'See results' : 'Next question →'}
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {screen === 'done' && game && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md mx-auto text-center pt-4">
              <img src="/guider/pose-cheer.png" alt="Ellie cheering" className="w-28 h-28 mx-auto object-contain" />
              <h2 className={`font-headline text-2xl font-black mt-2 ${strong}`}>{correct}/{game.questions.length} correct!</h2>
              <p className={`text-sm ${muted}`}>Score {score} · best streak {bestStreak}</p>
              <div className="flex justify-center gap-3 mt-4">
                <span className="px-3 py-1.5 rounded-full bg-primary/15 border border-primary/40 text-primary font-mono text-xs font-bold">+{xpEarned} XP</span>
                <span className="px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 font-mono text-xs font-bold">+{coinsEarned} coins</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                <button disabled={claimed || correct === 0}
                  onClick={() => { setClaimed(true); onAward(userXp + xpEarned, userCoins + coinsEarned); synthAudio.playFanfare(); }}
                  className="game-btn-primary h-11 px-5 rounded-xl text-xs disabled:opacity-40">
                  {claimed ? 'Rewards claimed ✓' : 'Claim rewards'}
                </button>
                <button onClick={start} className={`h-11 px-4 rounded-xl border text-xs font-bold uppercase ${panel} ${strong}`}>Play again</button>
                <button onClick={() => setScreen('setup')} className={`h-11 px-4 rounded-xl border text-xs font-bold uppercase ${panel} ${muted}`}>New topic</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function StepTitle({ n, title, hint, isDark }: { n: number; title: string; hint: string; isDark: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-[#4f46e5] text-white font-headline font-black text-sm flex items-center justify-center shadow-[0_0_10px_rgba(99,102,241,0.45)]">{n}</span>
      <div>
        <p className={`font-headline font-black text-sm uppercase tracking-wide leading-none ${isDark ? 'text-white' : 'text-black'}`}>{title}</p>
        <p className={`text-[11px] mt-1 leading-none ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>{hint}</p>
      </div>
    </div>
  );
}

function PreviewTile({ icon, label, value, tone, isDark }: { icon: React.ReactNode; label: string; value: string; tone?: string; isDark: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2 ${isDark ? 'border-white/10 bg-black/25' : 'border-black/10 bg-white/70'}`}>
      <p className={`font-mono text-[9px] uppercase flex items-center gap-1 ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>{icon}{label}</p>
      <p className={`font-headline font-black text-sm mt-0.5 ${tone || (isDark ? 'text-white' : 'text-black')}`}>{value}</p>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-2.5">
      <div className={`flex items-center gap-1.5 ${tone}`}>{icon}<span className="font-headline font-black text-lg">{value}</span></div>
      <p className="font-mono text-[9px] uppercase text-text-secondary mt-0.5">{label}</p>
    </div>
  );
}

function CheckBadge({ q }: { q: GameQuestion }) {
  if (q.check === 'concept') return <span className="shrink-0 font-mono text-[9px] px-1.5 py-0.5 rounded border border-cyber-cyan/40 text-cyber-cyan">CONCEPT</span>;
  return (
    <span title={q.expression ? `Checked by calculator: ${q.expression}` : 'Checked by calculator'}
      className={`shrink-0 font-mono text-[9px] px-1.5 py-0.5 rounded border ${q.check === 'corrected' ? 'border-amber-400/50 text-amber-400' : 'border-emerald-400/50 text-emerald-400'}`}>
      {q.check === 'corrected' ? '🔧 FIXED + VERIFIED' : '✔ VERIFIED'}
    </span>
  );
}
