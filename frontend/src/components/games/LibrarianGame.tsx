import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Quest, KnowledgeCard } from '../../data/curriculum';
import { synthAudio } from '../../utils/synthAudio';
import RobotCompanion from '../RobotCompanion';
import { GameGuide } from '../GuideCharacter';

interface LibrarianGameProps {
  quest: Quest;
  isDark: boolean;
  onExit: () => void;
  onComplete: () => Promise<void> | void;
}

type AskResult = 'none' | 'hallucinated' | 'wrong' | 'grounded';

const setEq = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

// ---------------------------------------------------------------------------
// World 3 — "The Librarian": three DIFFERENT drag games that all teach RAG.
//   mode 'retrieve' — drag notes into the Retrieval Zone
//   mode 'map'      — drag notes near/far from the question on a 2D Meaning Map
//   mode 'rank'     — drag chunks into a relevance ranking (top-k retrieved)
// Each mission runs 5 escalating rounds on one screen. Deterministic brain:
// the grounded answer is literally stitched from the retrieved notes (real RAG),
// a wrong/empty retrieval makes the AI blurt a made-up "bluff" (hallucination).
// ---------------------------------------------------------------------------
export default function LibrarianGame({ quest, isDark, onExit, onComplete }: LibrarianGameProps) {
  const cfg = quest.librarian!;
  const mode = cfg.mode;
  const totalRounds = cfg.rounds.length;

  const [roundIdx, setRoundIdx] = useState(0);
  const round = cfg.rounds[roundIdx];
  const cardsById = useMemo(() => {
    const m: Record<string, KnowledgeCard> = {};
    round.cards.forEach((c) => (m[c.id] = c));
    return m;
  }, [round]);

  // per-mode state
  const [zone, setZone] = useState<string[]>([]); // retrieve
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({}); // map
  const [order, setOrder] = useState<string[]>(round.cards.map((c) => c.id)); // rank

  // shared
  const [inspected, setInspected] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [hasAskedEmpty, setHasAskedEmpty] = useState(false);
  const [roundsCleared, setRoundsCleared] = useState(0);
  const clearedThisRound = useRef(false);
  const [result, setResult] = useState<AskResult>('none');
  const [answer, setAnswer] = useState('');
  const [thinking, setThinking] = useState(false);
  const [mentorStep, setMentorStep] = useState(0);
  const [checkShown, setCheckShown] = useState(false);
  const [showCheck, setShowCheck] = useState(false);
  const [checkPassed, setCheckPassed] = useState(false);
  const [checkWrong, setCheckWrong] = useState<number | null>(null);
  const [showRoundDone, setShowRoundDone] = useState(false);
  const [won, setWon] = useState(false);

  const dragId = useRef<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // reset when the round changes
  useEffect(() => {
    const ids = round.cards.map((c) => c.id);
    // light shuffle so 'rank' never starts pre-solved
    const shuffled = [...ids].sort(() => 0.5 - Math.random());
    setZone([]);
    setPositions({});
    setOrder(mode === 'rank' ? shuffled : ids);
    setResult('none');
    setAnswer('');
    setInspected(null);
    clearedThisRound.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx]);

  const correctSet = round.correctCardIds;

  // ---- retrieval depends on the mode ----
  function getRetrieved(): string[] {
    if (mode === 'retrieve') return zone;
    if (mode === 'rank') return order.slice(0, round.topK);
    // map: nearest topK placed cards to the centre question
    const placed = Object.entries(positions).map(([id, p]) => ({ id, d: Math.hypot(p.x - 50, p.y - 50) }));
    placed.sort((a, b) => a.d - b.d);
    return placed.slice(0, round.topK).map((o) => o.id);
  }

  const groundedText = (retrieved: string[]) =>
    'According to the notes: ' + retrieved.map((id) => cardsById[id]?.text).filter(Boolean).join(' ');

  const askAI = () => {
    if (thinking) return;
    const retrieved = getRetrieved();
    setThinking(true);
    setResult('none');
    setAnswer('');
    if (retrieved.length === 0) setHasAskedEmpty(true);
    synthAudio.playClick();

    setTimeout(() => {
      let res: AskResult;
      let text: string;
      if (retrieved.length === 0) {
        res = 'hallucinated';
        text = round.bluff;
      } else if (setEq(retrieved, correctSet)) {
        res = 'grounded';
        text = groundedText(retrieved);
      } else {
        res = 'wrong';
        text = round.bluff;
      }
      setResult(res);
      setAnswer(text);
      setThinking(false);

      if (res === 'grounded' && !clearedThisRound.current) {
        clearedThisRound.current = true;
        const newCleared = roundsCleared + 1;
        setRoundsCleared(newCleared);
        synthAudio.playSuccess();
        // concept check appears once, right after the first cleared round
        if (!checkShown) {
          setCheckShown(true);
          setTimeout(() => setShowCheck(true), 800);
        } else {
          setTimeout(() => (newCleared >= totalRounds ? finishMission() : setShowRoundDone(true)), 900);
        }
      } else {
        synthAudio.playFailure();
      }
    }, 1000);
  };

  const proceedAfterCheck = () => {
    setShowCheck(false);
    if (roundsCleared >= totalRounds) finishMission();
    else setShowRoundDone(true);
  };

  const nextRound = () => {
    setShowRoundDone(false);
    setRoundIdx((i) => Math.min(totalRounds - 1, i + 1));
    synthAudio.playClick();
  };

  async function finishMission() {
    setShowRoundDone(false);
    setWon(true);
    synthAudio.playFanfare();
    await onComplete();
  }

  const answerCheck = (idx: number) => {
    if (cfg.conceptCheck.options[idx].correct) {
      setCheckPassed(true);
      synthAudio.playSuccess();
    } else {
      setCheckWrong(idx);
      synthAudio.playFailure();
    }
  };

  const inspect = (id: string) => {
    setInspected(id === inspected ? null : id);
    setHasInteracted(true);
  };

  const objectiveDone = (id: string): boolean => {
    switch (id) {
      case 'ask-empty': return hasAskedEmpty;
      case 'use-map':
      case 'use-rank': return hasInteracted;
      case 'clear-3': return roundsCleared >= 3;
      case 'clear-all': return roundsCleared >= totalRounds;
      default: return false;
    }
  };

  // ---- drag handlers ----
  const onCardDragStart = (id: string) => (e: React.DragEvent) => {
    dragId.current = id;
    e.dataTransfer.effectAllowed = 'move';
    setHasInteracted(true);
  };

  const dropToZone = (e: React.DragEvent) => {
    e.preventDefault();
    const id = dragId.current;
    dragId.current = null;
    if (!id) return;
    setZone((z) => (z.includes(id) || z.length >= round.topK ? z : [...z, id]));
    synthAudio.playClick();
  };

  const dropToMap = (e: React.DragEvent) => {
    e.preventDefault();
    const id = dragId.current;
    dragId.current = null;
    if (!id || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
    setPositions((p) => ({ ...p, [id]: { x, y } }));
    synthAudio.playClick();
  };

  const dropOnRankItem = (targetId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    const id = dragId.current;
    dragId.current = null;
    if (!id || id === targetId) return;
    setOrder((prev) => {
      const next = prev.filter((x) => x !== id);
      const ti = next.indexOf(targetId);
      next.splice(ti, 0, id);
      return next;
    });
    synthAudio.playClick();
  };

  // theme tokens — warm "aged library"
  const parchment = isDark ? '#efe0be' : '#3a2a12';
  const ink = '#3a2a12';
  const goldDim = isDark ? '#c9a24a' : '#8a6a24';
  const panelBg = isDark ? 'rgba(20,12,4,0.6)' : 'rgba(255,250,235,0.7)';
  const panelBorder = isDark ? 'rgba(201,162,74,0.3)' : 'rgba(138,106,36,0.3)';

  const retrievedNow = getRetrieved();
  const shelfRetrieve = round.cards.filter((c) => !zone.includes(c.id));
  const shelfMap = round.cards.filter((c) => !positions[c.id]);

  const CardFace = ({ c, small }: { c: KnowledgeCard; small?: boolean }) => (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <span className="font-headline text-[10px] font-black uppercase">{c.topic}</span>
        <button onClick={() => inspect(c.id)} title="Inspect meaning" className="text-xs leading-none">🔍</button>
      </div>
      {!small && <p className="text-[11px] leading-snug">{c.text}</p>}
      {inspected === c.id && (
        <div className="mt-1.5">
          <div className="flex justify-between font-mono text-[8px] uppercase mb-0.5">
            <span>Meaning</span><span>{Math.round(c.meaning * 100)}%</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.15)' }}>
            <div className="h-full rounded-full" style={{ width: `${c.meaning * 100}%`, background: c.meaning > 0.6 ? '#16a34a' : c.meaning > 0.35 ? '#d97706' : '#dc2626' }} />
          </div>
          {c.trap && <div className="mt-0.5 font-mono text-[8px] text-orange-700 uppercase">⚠ same word, different meaning</div>}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen w-full font-body relative overflow-hidden select-none"
      style={{ background: isDark
        ? 'radial-gradient(1200px 800px at 50% -10%, #4a3418 0%, #211405 55%, #140b02 100%)'
        : 'radial-gradient(1200px 800px at 50% -10%, #fbf2dc 0%, #f3e6c4 55%, #e9d6a8 100%)' }}>

      <div className="absolute inset-0 pointer-events-none opacity-[0.08]"
        style={{ backgroundImage: 'repeating-linear-gradient(90deg,#000 0 2px,transparent 2px 64px),repeating-linear-gradient(0deg,#000 0 2px,transparent 2px 120px)' }} />

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: panelBorder }}>
        <button onClick={() => { synthAudio.playClick(); onExit(); }}
          className="font-headline text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-lg border"
          style={{ color: parchment, borderColor: panelBorder }}>&laquo; Back to Castle</button>
        <div className="text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: goldDim }}>Memory Castle · World 3</div>
          <div className="font-headline text-lg md:text-xl font-black uppercase tracking-wide" style={{ color: parchment }}>📜 {quest.title}</div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <div className="font-mono text-[10px]" style={{ color: goldDim }}>+{quest.rewardXp} XP</div>
          <GameGuide key={quest.id} questId={quest.id} script={quest.mentorScript} />
        </div>
      </header>

      {/* Round progress bar */}
      <div className="relative z-10 flex items-center justify-center gap-2 py-3">
        <span className="font-mono text-[10px] uppercase tracking-widest mr-1" style={{ color: goldDim }}>Round {roundIdx + 1}/{totalRounds}</span>
        {cfg.rounds.map((_, i) => (
          <span key={i} className="w-6 h-1.5 rounded-full" style={{ background: i < roundsCleared ? '#4ade80' : i === roundIdx ? '#ffca6a' : 'rgba(201,162,74,0.25)' }} />
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 px-4 md:px-6 pb-6 max-w-[1400px] mx-auto">
        {/* ================= PLAY AREA ================= */}
        <section className="rounded-3xl border p-5 md:p-6 relative min-h-[560px] flex flex-col"
          style={{ borderColor: panelBorder, background: isDark ? 'rgba(20,12,4,0.55)' : 'rgba(255,250,235,0.6)', boxShadow: 'inset 0 0 80px rgba(0,0,0,0.25)' }}>

          {/* ---------- MODE: RETRIEVE ---------- */}
          {mode === 'retrieve' && (
            <>
              <div className="relative mx-auto mb-4" style={{ width: 420, maxWidth: '100%', height: 250 }}
                onDragOver={(e) => e.preventDefault()} onDrop={dropToZone}>
                <motion.div className="absolute left-1/2 top-1/2 rounded-full border-2 border-dashed"
                  style={{ width: 240, height: 240, marginLeft: -120, marginTop: -120,
                    borderColor: 'rgba(255,196,84,0.55)', background: 'radial-gradient(circle, rgba(255,196,84,0.10) 0%, transparent 70%)' }}
                  animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }} />
                <div className="absolute left-1/2 -translate-x-1/2 top-1 font-mono text-[8px] uppercase tracking-[0.25em]" style={{ color: goldDim }}>
                  ✦ Drop notes here · hold up to {round.topK} ✦
                </div>
                {/* filed chips */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-[70px] flex gap-2 flex-wrap justify-center w-[220px]">
                  {zone.map((id) => (
                    <button key={id} onClick={() => { setZone(zone.filter((z) => z !== id)); synthAudio.playClick(); }}
                      className="rounded-lg px-2 py-1 text-[9px] font-bold shadow" title="Remove"
                      style={{ background: '#f4e4c1', color: ink, border: '2px solid #b4791a' }}>{cardsById[id]?.topic} ✕</button>
                  ))}
                </div>
                {/* central seal */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-center px-3"
                  style={{ width: 120, height: 120, background: 'radial-gradient(circle at 30% 30%, #b4791a, #6b3f08)',
                    boxShadow: '0 0 30px rgba(255,180,60,0.5), inset 0 0 20px rgba(0,0,0,0.4)', border: '3px solid #ffca6a' }}>
                  <span className="font-headline text-[11px] font-black leading-tight text-amber-50">{round.question}</span>
                </div>
              </div>
              <AskBar />
              <AnswerScroll />
              <div className="mt-auto">
                <ShelfLabel text="📚 Knowledge Shelf — DRAG a note into the zone (or use the button)" />
                <div className="flex flex-wrap gap-3">
                  {shelfRetrieve.length === 0 && <EmptyShelf />}
                  {shelfRetrieve.map((c) => (
                    <div key={c.id} draggable onDragStart={onCardDragStart(c.id)}
                      className="rounded-xl p-3 w-[190px] shadow-md cursor-grab active:cursor-grabbing"
                      style={{ background: '#f4e4c1', color: ink, border: `2px solid ${c.trap ? '#c2410c' : '#b4791a'}` }}>
                      <CardFace c={c} />
                      <button onClick={() => { if (zone.length < round.topK) { setZone([...zone, c.id]); synthAudio.playClick(); setHasInteracted(true); } }}
                        disabled={zone.length >= round.topK}
                        className="mt-2 w-full py-1.5 rounded-lg font-headline text-[10px] font-black uppercase tracking-wider disabled:opacity-40"
                        style={{ background: '#6b3f08', color: '#ffe1a8' }}>
                        {zone.length >= round.topK ? 'Zone Full' : '↑ File into Zone'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ---------- MODE: MAP ---------- */}
          {mode === 'map' && (
            <>
              <ShelfLabel text="🗺️ Meaning Map — DRAG each note near the question if it MEANS the same, far if not" />
              <div ref={mapRef} onDragOver={(e) => e.preventDefault()} onDrop={dropToMap}
                className="relative rounded-2xl mb-3 flex-grow min-h-[300px] overflow-hidden"
                style={{ border: '2px dashed rgba(255,196,84,0.4)', background: 'radial-gradient(circle at 50% 50%, rgba(255,196,84,0.14), transparent 62%)' }}>
                {/* concentric guide rings */}
                {[80, 150, 220].map((d) => (
                  <div key={d} className="absolute left-1/2 top-1/2 rounded-full border" style={{ width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2, borderColor: 'rgba(201,162,74,0.18)' }} />
                ))}
                <span className="absolute left-1/2 -translate-x-1/2 top-1 font-mono text-[8px] uppercase tracking-[0.25em]" style={{ color: goldDim }}>← closer = more similar meaning →</span>
                {/* beams after ask */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  {result !== 'none' && retrievedNow.map((id) => {
                    const p = positions[id]; if (!p) return null;
                    return <motion.line key={id} x1="50%" y1="50%" x2={`${p.x}%`} y2={`${p.y}%`}
                      stroke={result === 'grounded' ? '#4ade80' : '#f87171'} strokeWidth={2.5} strokeDasharray="4 4"
                      animate={{ strokeDashoffset: [0, -16] }} transition={{ duration: 1, repeat: Infinity }} />;
                  })}
                </svg>
                {/* placed cards */}
                {Object.entries(positions).map(([id, p]) => {
                  const c = cardsById[id]; const isRet = retrievedNow.includes(id) && result !== 'none';
                  return (
                    <div key={id} draggable onDragStart={onCardDragStart(id)}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[9px] font-bold shadow cursor-grab active:cursor-grabbing"
                      style={{ left: `${p.x}%`, top: `${p.y}%`, background: '#f4e4c1', color: ink,
                        border: `2px solid ${isRet ? (result === 'grounded' ? '#16a34a' : '#dc2626') : c?.trap ? '#c2410c' : '#b4791a'}` }}
                      title={c?.text}>{c?.topic}</div>
                  );
                })}
                {/* centre question */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-center px-2"
                  style={{ width: 96, height: 96, background: 'radial-gradient(circle at 30% 30%, #b4791a, #6b3f08)',
                    boxShadow: '0 0 26px rgba(255,180,60,0.5), inset 0 0 16px rgba(0,0,0,0.4)', border: '3px solid #ffca6a' }}>
                  <span className="font-headline text-[10px] font-black leading-tight text-amber-50">{round.question}</span>
                </div>
              </div>
              <AskBar />
              <AnswerScroll />
              <div className="mt-2">
                <ShelfLabel text="📚 Unplaced notes — drag onto the map" />
                <div className="flex flex-wrap gap-2">
                  {shelfMap.length === 0 && <EmptyShelf />}
                  {shelfMap.map((c) => (
                    <div key={c.id} draggable onDragStart={onCardDragStart(c.id)}
                      className="rounded-xl p-2.5 w-[180px] shadow-md cursor-grab active:cursor-grabbing"
                      style={{ background: '#f4e4c1', color: ink, border: `2px solid ${c.trap ? '#c2410c' : '#b4791a'}` }}>
                      <CardFace c={c} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ---------- MODE: RANK ---------- */}
          {mode === 'rank' && (
            <>
              <div className="rounded-2xl px-4 py-3 mb-3 text-center" style={{ background: 'radial-gradient(circle at 50% 0%, #b4791a, #6b3f08)', border: '2px solid #ffca6a' }}>
                <div className="font-mono text-[8px] uppercase tracking-[0.3em] text-amber-200/80">Question</div>
                <div className="font-headline text-sm font-black text-amber-50">{round.question}</div>
              </div>
              <ShelfLabel text={`🏆 Ranking Desk — DRAG chunks so the ${round.topK} most relevant sit at the TOP`} />
              <div className="space-y-2 flex-grow">
                {order.map((id, i) => {
                  const c = cardsById[id]; const isTop = i < round.topK;
                  return (
                    <div key={id} draggable onDragStart={onCardDragStart(id)} onDragOver={(e) => e.preventDefault()} onDrop={dropOnRankItem(id)}
                      className="flex items-center gap-3 rounded-xl p-2.5 shadow cursor-grab active:cursor-grabbing"
                      style={{ background: isTop ? '#fff4d6' : '#e6d4ab', color: ink,
                        border: `2px solid ${isTop ? '#16a34a' : c?.trap ? '#c2410c' : '#b4791a'}` }}>
                      <span className="font-headline text-sm font-black w-6 text-center" style={{ color: isTop ? '#16a34a' : goldDim }}>{i + 1}</span>
                      <div className="flex-grow">
                        <div className="flex items-center justify-between">
                          <span className="font-headline text-[10px] font-black uppercase">{c?.topic}</span>
                          {isTop && <span className="font-mono text-[7px] uppercase text-green-700">✦ retrieved</span>}
                        </div>
                        <p className="text-[11px] leading-snug">{c?.text}</p>
                        {inspected === id && c && (
                          <div className="mt-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.15)' }}>
                            <div className="h-full rounded-full" style={{ width: `${c.meaning * 100}%`, background: c.meaning > 0.6 ? '#16a34a' : c.meaning > 0.35 ? '#d97706' : '#dc2626' }} />
                          </div>
                        )}
                      </div>
                      <button onClick={() => inspect(id)} title="Inspect meaning" className="text-xs">🔍</button>
                      <div className="flex flex-col">
                        <button onClick={() => moveRank(id, -1)} className="text-[10px] leading-none px-1" style={{ color: goldDim }}>▲</button>
                        <button onClick={() => moveRank(id, 1)} className="text-[10px] leading-none px-1" style={{ color: goldDim }}>▼</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <AskBar />
              <AnswerScroll />
            </>
          )}
        </section>

        {/* ================= SIDEBAR ================= */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="rounded-full p-1" style={{ background: '#140b02', border: '1px solid #c9a24a' }}>
                <RobotCompanion size={46} mood={result === 'grounded' ? 'celebrating' : thinking ? 'thinking' : 'explaining'} skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} />
              </div>
              <span className="font-headline text-[11px] font-black uppercase tracking-widest" style={{ color: parchment }}>Companion</span>
            </div>
            <p className="text-[12px] leading-relaxed min-h-[64px]" style={{ color: parchment }}>{quest.mentorScript[mentorStep]?.text}</p>
            <div className="flex items-center justify-between mt-2">
              <button onClick={() => { setMentorStep((s) => Math.max(0, s - 1)); synthAudio.playClick(); }} disabled={mentorStep === 0}
                className="font-mono text-[10px] px-2 py-1 rounded disabled:opacity-30" style={{ color: parchment }}>‹ prev</button>
              <span className="font-mono text-[9px]" style={{ color: goldDim }}>{mentorStep + 1}/{quest.mentorScript.length}</span>
              <button onClick={() => { setMentorStep((s) => Math.min(quest.mentorScript.length - 1, s + 1)); synthAudio.playClick(); }} disabled={mentorStep === quest.mentorScript.length - 1}
                className="font-mono text-[10px] px-2 py-1 rounded disabled:opacity-30" style={{ color: parchment }}>next ›</button>
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-3" style={{ color: parchment }}>🎯 Objectives</div>
            <ul className="space-y-2.5">
              {quest.objectives.map((o) => {
                const done = objectiveDone(o.id);
                return (
                  <li key={o.id} className="flex items-start gap-2 text-[11px] leading-snug" style={{ color: parchment }}>
                    <span className="mt-0.5">{done ? '✅' : '⬜'}</span>
                    <span style={{ opacity: done ? 0.65 : 1, textDecoration: done ? 'line-through' : 'none' }}>{o.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-2" style={{ color: parchment }}>🧠 Concepts</div>
            <div className="flex flex-wrap gap-1.5">
              {quest.concepts.map((c) => (
                <span key={c} className="font-mono text-[9px] uppercase px-2 py-1 rounded-md" style={{ background: 'rgba(201,162,74,0.18)', color: isDark ? '#e7c98a' : '#6b4a10' }}>{c}</span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* ROUND CLEARED */}
      <AnimatePresence>
        {showRoundDone && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-sm w-full text-center" style={{ background: '#1c1305', borderColor: '#c9a24a' }}>
              <div className="text-4xl mb-2">✅</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest text-amber-200 mb-1">Round {roundIdx + 1} Cleared!</div>
              <p className="text-[12px] text-amber-100/90 mb-4">Nice retrieval, Keeper. {totalRounds - roundsCleared} round{totalRounds - roundsCleared === 1 ? '' : 's'} to go.</p>
              <button onClick={nextRound} className="px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full" style={{ background: 'linear-gradient(90deg,#ffca6a,#e08a1e)', color: '#2a1804' }}>Next Round »</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONCEPT CHECK */}
      <AnimatePresence>
        {showCheck && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-md w-full text-center" style={{ background: '#1c1305', borderColor: '#c9a24a' }}>
              <div className="text-3xl mb-2">🧩</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest mb-4 text-amber-200">Quick Check</div>
              <p className="text-amber-50 text-sm mb-4">{cfg.conceptCheck.question}</p>
              <div className="space-y-2">
                {cfg.conceptCheck.options.map((opt, i) => (
                  <button key={i} onClick={() => answerCheck(i)} disabled={checkPassed}
                    className="w-full text-left px-4 py-2.5 rounded-xl border text-[12px]"
                    style={{ background: checkPassed && opt.correct ? 'rgba(74,222,128,0.18)' : checkWrong === i ? 'rgba(248,113,113,0.18)' : 'rgba(255,255,255,0.04)',
                      borderColor: checkPassed && opt.correct ? '#4ade80' : checkWrong === i ? '#f87171' : 'rgba(201,162,74,0.4)', color: '#f4e4c1' }}>{opt.text}</button>
                ))}
              </div>
              {checkPassed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                  <p className="text-[11px] text-amber-100/90 mb-3">{cfg.conceptCheck.explain}</p>
                  <button onClick={proceedAfterCheck} className="px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest" style={{ background: 'linear-gradient(90deg,#ffca6a,#e08a1e)', color: '#2a1804' }}>Continue »</button>
                </motion.div>
              )}
              {checkWrong !== null && !checkPassed && <p className="mt-3 font-mono text-[10px] text-red-300">Not quite — try another answer.</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MISSION WIN */}
      <AnimatePresence>
        {won && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-7 max-w-md w-full text-center" style={{ background: 'radial-gradient(circle at 50% 0%, #3a2610, #160d02)', borderColor: '#ffca6a' }}>
              <motion.div className="text-5xl mb-3" animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.8, repeat: 2 }}>🏆</motion.div>
              <div className="font-headline text-lg font-black uppercase tracking-widest text-amber-200 mb-1">Mission Complete!</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-amber-400/80 mb-4">{quest.title} · {totalRounds}/{totalRounds} rounds</div>
              <p className="text-[12px] text-amber-50/90 leading-relaxed mb-5">{cfg.recap}</p>
              <div className="flex items-center justify-center gap-4 mb-5">
                <span className="font-headline text-sm text-yellow-400">+{quest.rewardCoins} 🪙</span>
                <span className="font-headline text-sm text-cyan-300">+{quest.rewardXp} XP</span>
              </div>
              <button onClick={() => { synthAudio.playClick(); onExit(); }} className="px-7 py-3 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full" style={{ background: 'linear-gradient(90deg,#ffca6a,#e08a1e)', color: '#2a1804' }}>Return to the Castle »</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  // ---- small inline helpers (closures over theme/state) ----
  function moveRank(id: string, dir: number) {
    setOrder((prev) => {
      const i = prev.indexOf(id); const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev]; [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setHasInteracted(true);
    synthAudio.playClick();
  }

  function AskBar() {
    const empty = retrievedNow.length === 0;
    return (
      <div className="flex items-center justify-center gap-3 my-3">
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={askAI} disabled={thinking}
          className="px-7 py-3 rounded-xl font-headline text-sm font-black uppercase tracking-widest shadow-xl disabled:opacity-60"
          style={{ background: 'linear-gradient(90deg,#ffca6a,#e08a1e)', color: '#2a1804', border: '2px solid #ffe1a8' }}>
          {thinking ? '⏳ Retrieving…' : '🔮 Ask AI'}
        </motion.button>
        {empty && result === 'none' && mode === 'retrieve' && (
          <span className="font-mono text-[10px]" style={{ color: goldDim }}>(try it empty first!)</span>
        )}
      </div>
    );
  }

  function AnswerScroll() {
    return (
      <AnimatePresence>
        {answer && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="rounded-2xl p-4 mb-2 border-2 font-body text-sm leading-relaxed"
            style={{ background: result === 'grounded' ? 'rgba(74,222,128,0.12)' : 'rgba(248,113,113,0.12)',
              borderColor: result === 'grounded' ? '#4ade80' : '#f87171', color: parchment }}>
            <div className="flex items-center gap-2 mb-1.5 font-headline text-[10px] uppercase tracking-widest" style={{ color: result === 'grounded' ? '#4ade80' : '#f87171' }}>
              {result === 'grounded' ? '✅ Grounded Answer (from your notes)' : '⚠️ Hallucinated Answer (wrong / no notes)'}
            </div>
            {answer}
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  function ShelfLabel({ text }: { text: string }) {
    return <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: goldDim }}>{text}</div>;
  }
  function EmptyShelf() {
    return <span className="font-mono text-[11px] italic" style={{ color: parchment }}>All notes placed.</span>;
  }
}
