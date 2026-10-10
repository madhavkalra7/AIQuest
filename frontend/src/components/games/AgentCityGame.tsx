import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Quest, ToolCityConfig, AgentRound, ReactStep } from '../../data/curriculum';
import { synthAudio } from '../../utils/synthAudio';
import RobotCompanion from '../RobotCompanion';
import { GameGuide } from '../GuideCharacter';

interface AgentCityGameProps {
  quest: Quest;
  isDark: boolean;
  onExit: () => void;
  onComplete: () => Promise<void> | void;
}

type RunResult = 'none' | 'fail' | 'success';
interface LogEntry { thought: string; action: string; observation: string; ok: boolean }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const HOME = { x: 50, y: 88 };

// ---------------------------------------------------------------------------
// World 4 — "Live Agent City Map". A top-down city canvas where an AI robot
// physically walks to tool-stations, running a visible Think -> Act -> Observe
// loop. The player configures the agent and watches it reach the goal.
//   mode 'equip'   — equip the right tools, then run and watch the loop
//   mode 'route'   — order the stations the agent visits (dependencies)
//   mode 'reflect' — the agent hits a failure; choose how it re-plans
// ---------------------------------------------------------------------------
export default function AgentCityGame({ quest, isDark, onExit, onComplete }: AgentCityGameProps) {
  const cfg = quest.toolcity as ToolCityConfig;
  const mode = cfg.mode;
  const totalRounds = cfg.rounds.length;

  const [roundIdx, setRoundIdx] = useState(0);
  const round: AgentRound = cfg.rounds[roundIdx];

  // config state
  const [equipped, setEquipped] = useState<string[]>([]); // equip mode
  const [route, setRoute] = useState<string[]>([]); // route mode

  // run state
  const [running, setRunning] = useState(false);
  const [robot, setRobot] = useState(HOME);
  const [thought, setThought] = useState('');
  const [activeStation, setActiveStation] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [result, setResult] = useState<RunResult>('none');
  const [answer, setAnswer] = useState('');
  const [missingTool, setMissingTool] = useState<string | null>(null);
  const [obstacleOpen, setObstacleOpen] = useState(false);
  const [obstacleWrong, setObstacleWrong] = useState<number | null>(null);

  // progression / shared
  const [hasInteracted, setHasInteracted] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [reflectSolved, setReflectSolved] = useState(false);
  const [noExtraOk, setNoExtraOk] = useState(false);
  const [roundsCleared, setRoundsCleared] = useState(0);
  const clearedThisRound = useRef(false);
  const [mentorStep, setMentorStep] = useState(0);
  const [checkShown, setCheckShown] = useState(false);
  const [showCheck, setShowCheck] = useState(false);
  const [checkPassed, setCheckPassed] = useState(false);
  const [checkWrong, setCheckWrong] = useState<number | null>(null);
  const [showRoundDone, setShowRoundDone] = useState(false);
  const [won, setWon] = useState(false);

  const runToken = useRef(0);
  const dragId = useRef<string | null>(null);

  const toolById = (id: string) => round.toolShed.find((t) => t.id === id);
  const stationById = (id: string) => round.stations.find((s) => s.id === id);
  const stationOfTool = (id: string) => stationById(toolById(id)?.stationId || '');
  const requiredSet = round.requiredToolIds;

  // reset per round — done in render phase so `route`/`equipped` never hold
  // stale ids from the previous round (which would crash the station lookups).
  const [prevRoundKey, setPrevRoundKey] = useState(-1);
  if (prevRoundKey !== roundIdx) {
    setPrevRoundKey(roundIdx);
    runToken.current++;
    setEquipped(mode === 'reflect' ? [...requiredSet] : []);
    setRoute(mode === 'route' ? [...requiredSet].sort(() => 0.5 - Math.random()) : []);
    setRunning(false);
    setRobot(HOME);
    setThought('');
    setActiveStation(null);
    setLog([]);
    setResult('none');
    setAnswer('');
    setMissingTool(null);
    setObstacleOpen(false);
    setObstacleWrong(null);
    clearedThisRound.current = false;
  }

  // ---- the ReAct animation: play one step ----
  async function playStep(step: ReactStep, token: number, ok = true) {
    if (step.toolId) {
      const st = stationOfTool(step.toolId);
      if (st) { setActiveStation(st.id); setRobot({ x: st.x, y: st.y }); }
      setThought(step.thought);
      await sleep(820);
    } else {
      setThought(step.thought);
      await sleep(560);
    }
    if (runToken.current !== token) return;
    setLog((l) => [...l, { thought: step.thought, action: step.action, observation: step.observation, ok }]);
    synthAudio.playClick();
    await sleep(420);
  }

  async function finishSuccess(token: number) {
    if (runToken.current !== token) return;
    setActiveStation(null);
    setRobot(HOME);
    setThought('Goal complete! 🎉');
    setRunning(false);
    setResult('success');
    setAnswer(round.success);
    synthAudio.playSuccess();
    if (mode === 'equip') setNoExtraOk(equipped.length === requiredSet.length);
    if (!clearedThisRound.current) {
      clearedThisRound.current = true;
      const nc = roundsCleared + 1;
      setRoundsCleared(nc);
      if (!checkShown) { setCheckShown(true); setTimeout(() => setShowCheck(true), 800); }
      else setTimeout(() => (nc >= totalRounds ? finishMission() : setShowRoundDone(true)), 950);
    }
  }

  function failRun(bluff: string) {
    setRunning(false);
    setResult('fail');
    setAnswer(bluff);
    synthAudio.playFailure();
  }

  // ---- RUN button ----
  async function runAgent() {
    if (running) return;
    const token = ++runToken.current;
    setHasRun(true);
    setRunning(true);
    setResult('none');
    setAnswer('');
    setMissingTool(null);
    setLog([]);
    setThought('Reading the goal…');
    await sleep(500);
    if (runToken.current !== token) return;

    if (mode === 'equip') {
      for (const step of round.trace) {
        if (step.toolId && !equipped.includes(step.toolId)) {
          const name = toolById(step.toolId)?.name || 'a';
          setThought(`I don’t have the ${name} tool!`);
          setLog((l) => [...l, { thought: `I need the ${name} tool, but it isn’t on my belt.`, action: '', observation: '❌ missing tool', ok: false }]);
          setMissingTool(step.toolId);
          failRun(round.bluff);
          return;
        }
        await playStep(step, token);
        if (runToken.current !== token) return;
      }
      await finishSuccess(token);
      return;
    }

    if (mode === 'route') {
      const correctOrder = round.routeOrder || requiredSet;
      for (let i = 0; i < route.length; i++) {
        const tid = route[i];
        const step = round.trace.find((s) => s.toolId === tid);
        if (correctOrder[i] !== tid) {
          if (step) await playStep({ ...step, observation: '❌ needs an earlier result!' }, token, false);
          failRun(round.bluff);
          return;
        }
        if (step) await playStep(step, token);
        if (runToken.current !== token) return;
      }
      for (const s of round.trace.filter((x) => !x.toolId)) { await playStep(s, token); if (runToken.current !== token) return; }
      await finishSuccess(token);
      return;
    }

    // reflect mode
    for (let i = 0; i < round.trace.length; i++) {
      const step = round.trace[i];
      if (round.obstacle && i === round.obstacle.atStep) {
        await playStep(step, token, false); // the failing step (❌ observation)
        if (runToken.current !== token) return;
        setRunning(false);
        setThought('Hmm, that failed. What should I do?');
        setObstacleOpen(true);
        return; // wait for player's decision
      }
      await playStep(step, token);
      if (runToken.current !== token) return;
    }
    await finishSuccess(token);
  }

  async function resumeAfterObstacle() {
    const token = ++runToken.current;
    setObstacleOpen(false);
    setReflectSolved(true);
    setRunning(true);
    const start = (round.obstacle?.atStep ?? -1) + 1;
    for (let i = start; i < round.trace.length; i++) {
      await playStep(round.trace[i], token);
      if (runToken.current !== token) return;
    }
    await finishSuccess(token);
  }

  const answerObstacle = (idx: number) => {
    if (!round.obstacle) return;
    if (round.obstacle.options[idx].correct) { synthAudio.playSuccess(); resumeAfterObstacle(); }
    else { setObstacleWrong(idx); synthAudio.playFailure(); }
  };

  const proceedAfterCheck = () => { setShowCheck(false); if (roundsCleared >= totalRounds) finishMission(); else setShowRoundDone(true); };
  const nextRound = () => { setShowRoundDone(false); setRoundIdx((i) => Math.min(totalRounds - 1, i + 1)); synthAudio.playClick(); };
  async function finishMission() { setShowRoundDone(false); setWon(true); synthAudio.playFanfare(); await onComplete(); }
  const answerCheck = (idx: number) => { if (cfg.conceptCheck.options[idx].correct) { setCheckPassed(true); synthAudio.playSuccess(); } else { setCheckWrong(idx); synthAudio.playFailure(); } };

  const objectiveDone = (id: string): boolean => {
    switch (id) {
      case 'equip': return hasInteracted;
      case 'no-extra': return noExtraOk;
      case 'order': return hasInteracted;
      case 'deps': return roundsCleared > 0;
      case 'run': return hasRun;
      case 'reflect': return reflectSolved;
      case 'clear-all': return roundsCleared >= totalRounds;
      default: return false;
    }
  };

  // equip toggle
  const toggleEquip = (id: string) => {
    if (running) return;
    setHasInteracted(true);
    setMissingTool(null);
    setEquipped((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
    synthAudio.playClick();
  };

  // route reorder
  const onDragStart = (id: string) => (e: React.DragEvent) => { dragId.current = id; e.dataTransfer.effectAllowed = 'move'; setHasInteracted(true); };
  const dropOnRoute = (targetId: string) => (e: React.DragEvent) => {
    e.preventDefault(); const id = dragId.current; dragId.current = null;
    if (!id || id === targetId) return;
    setRoute((prev) => { const n = prev.filter((x) => x !== id); const ti = n.indexOf(targetId); n.splice(ti, 0, id); return n; });
    synthAudio.playClick();
  };
  const moveRoute = (id: string, dir: number) => {
    setRoute((prev) => { const i = prev.indexOf(id); const j = i + dir; if (j < 0 || j >= prev.length) return prev; const n = [...prev]; [n[i], n[j]] = [n[j], n[i]]; return n; });
    setHasInteracted(true); synthAudio.playClick();
  };

  // theme
  const cyan = '#22d3ee';
  const text = isDark ? '#d6f7ff' : '#0b2530';
  const dim = isDark ? '#5fb6c9' : '#3d7d8c';
  const panelBg = isDark ? 'rgba(3,20,28,0.66)' : 'rgba(235,250,254,0.75)';
  const panelBorder = isDark ? 'rgba(34,211,238,0.28)' : 'rgba(13,110,130,0.28)';
  const tileBg = isDark ? 'rgba(6,32,42,0.92)' : '#ffffff';
  const canvasBg = isDark ? 'radial-gradient(circle at 50% 30%, #06303f, #041823 70%)' : 'radial-gradient(circle at 50% 30%, #e2f7fd, #c3ebf5 70%)';

  const runLabel = mode === 'route' ? '▶ Run Plan' : '▶ Run Agent';
  const canRun = !running && (mode !== 'equip' || equipped.length > 0);

  return (
    <div className="min-h-screen w-full font-body relative overflow-hidden select-none"
      style={{ background: isDark ? 'radial-gradient(1200px 800px at 50% -10%, #073445 0%, #04202c 50%, #010a10 100%)' : 'radial-gradient(1200px 800px at 50% -10%, #e7fbff 0%, #cdeef6 55%, #b6e2ee 100%)' }}>

      <div className="absolute inset-0 pointer-events-none opacity-[0.08]" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#22d3ee 0 1px,transparent 1px 48px),repeating-linear-gradient(0deg,#22d3ee 0 1px,transparent 1px 48px)' }} />

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-3 border-b" style={{ borderColor: panelBorder }}>
        <button onClick={() => { synthAudio.playClick(); onExit(); }} className="font-headline text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-lg border" style={{ color: text, borderColor: panelBorder }}>&laquo; Back to City</button>
        <div className="text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: dim }}>Agent City · World 4</div>
          <div className="font-headline text-lg md:text-xl font-black uppercase tracking-wide" style={{ color: cyan, textShadow: isDark ? '0 0 12px rgba(34,211,238,0.6)' : 'none' }}>🤖 {quest.title}</div>
        </div>
        <div className="flex items-center justify-end gap-3">
        <div className="text-right font-mono text-[10px]" style={{ color: dim }}>+{quest.rewardXp} XP</div>
          <GameGuide key={quest.id} questId={quest.id} script={quest.mentorScript} />
        </div>
      </header>

      {/* Round dots */}
      <div className="relative z-10 flex items-center justify-center gap-2 py-2">
        <span className="font-mono text-[10px] uppercase tracking-widest mr-1" style={{ color: dim }}>Mission {roundIdx + 1}/{totalRounds}</span>
        {cfg.rounds.map((_, i) => <span key={i} className="w-6 h-1.5 rounded-full" style={{ background: i < roundsCleared ? '#34d399' : i === roundIdx ? cyan : 'rgba(34,211,238,0.22)' }} />)}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-4 px-4 md:px-6 pb-6 max-w-[1500px] mx-auto">
        {/* ================= LEFT: canvas + controls + log ================= */}
        <section className="flex flex-col gap-3">
          {/* GOAL banner */}
          <div className="rounded-2xl px-4 py-2.5 flex items-center gap-3" style={{ background: 'linear-gradient(90deg, rgba(34,211,238,0.16), rgba(124,58,237,0.16))', border: `2px solid ${cyan}` }}>
            <span className="font-mono text-[8px] uppercase tracking-[0.3em] shrink-0" style={{ color: dim }}>🎯 Goal</span>
            <span className="font-headline text-[13px] md:text-sm font-black" style={{ color: text }}>{round.goal}</span>
          </div>

          {/* CITY CANVAS */}
          <div className="relative rounded-3xl overflow-hidden border" style={{ borderColor: panelBorder, background: canvasBg, height: 360, boxShadow: 'inset 0 0 90px rgba(0,0,0,0.35)' }}>
            {/* roads */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {round.stations.map((s) => (
                <line key={s.id} x1="50%" y1="88%" x2={`${s.x}%`} y2={`${s.y}%`} stroke={isDark ? 'rgba(34,211,238,0.14)' : 'rgba(13,110,130,0.16)'} strokeWidth={10} strokeLinecap="round" />
              ))}
              {/* active travel beam */}
              {activeStation && (() => { const s = stationById(activeStation); if (!s) return null; return (
                <motion.line x1="50%" y1="88%" x2={`${s.x}%`} y2={`${s.y}%`} stroke={cyan} strokeWidth={3} strokeDasharray="6 6" animate={{ strokeDashoffset: [0, -24] }} transition={{ duration: 0.8, repeat: Infinity }} />
              ); })()}
            </svg>

            {/* stations */}
            {round.stations.map((s) => {
              const active = activeStation === s.id;
              return (
                <div key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                  <motion.div className="rounded-2xl flex items-center justify-center text-2xl" animate={active ? { scale: [1, 1.15, 1] } : { scale: 1 }} transition={{ duration: 0.6, repeat: active ? Infinity : 0 }}
                    style={{ width: 54, height: 54, background: tileBg, border: `2px solid ${active ? cyan : panelBorder}`, boxShadow: active ? `0 0 22px rgba(34,211,238,0.7)` : 'none' }}>{s.icon}</motion.div>
                  <span className="mt-1 font-mono text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ color: text, background: isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.7)' }}>{s.name}</span>
                </div>
              );
            })}

            {/* robot */}
            <motion.div className="absolute -translate-x-1/2 -translate-y-1/2 z-10" animate={{ left: `${robot.x}%`, top: `${robot.y}%` }} transition={{ duration: 0.7, ease: 'easeInOut' }} style={{ left: `${robot.x}%`, top: `${robot.y}%` }}>
              <div className="rounded-full p-0.5" style={{ background: '#01141c', border: `2px solid ${cyan}`, boxShadow: `0 0 18px rgba(34,211,238,0.6)` }}>
                <RobotCompanion size={40} mood={result === 'success' ? 'celebrating' : result === 'fail' ? 'error' : running ? 'active' : 'neutral'} skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} />
              </div>
              <AnimatePresence>
                {thought && (running || result !== 'none') && (
                  <motion.div initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
                    className="absolute left-1/2 -translate-x-1/2 -top-2 -translate-y-full whitespace-nowrap max-w-[220px] px-2.5 py-1.5 rounded-xl text-[10px] font-bold"
                    style={{ background: isDark ? '#04202c' : '#fff', color: text, border: `1.5px solid ${cyan}` }}>
                    💭 {thought}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* idle hint */}
            {!running && result === 'none' && log.length === 0 && (
              <div className="absolute left-1/2 bottom-2 -translate-x-1/2 font-mono text-[9px] uppercase tracking-widest" style={{ color: dim }}>configure the agent, then press {runLabel}</div>
            )}
          </div>

          {/* CONTROLS: mode-specific */}
          {mode === 'equip' && (
            <div className="rounded-2xl border p-3" style={{ borderColor: panelBorder, background: panelBg }}>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: dim }}>🎒 Tool Shed — tap to equip / unequip the agent</div>
              <div className="flex flex-wrap gap-2">
                {round.toolShed.map((t) => {
                  const on = equipped.includes(t.id);
                  const miss = missingTool === t.id;
                  return (
                    <button key={t.id} onClick={() => toggleEquip(t.id)}
                      className="rounded-xl px-3 py-2 text-left transition-all"
                      style={{ background: on ? 'rgba(34,211,238,0.16)' : tileBg, border: `2px solid ${miss ? '#f87171' : on ? cyan : panelBorder}`, boxShadow: on ? `0 0 14px rgba(34,211,238,0.4)` : 'none', color: text }}>
                      <div className="flex items-center gap-1.5"><span className="text-lg">{t.icon}</span><span className="font-headline text-[11px] font-black uppercase">{t.name}</span>{on && <span className="text-[10px]">✓</span>}</div>
                      <div className="font-mono text-[8px]" style={{ color: dim }}>{t.desc}</div>
                    </button>
                  );
                })}
              </div>
              {missingTool && <div className="mt-2 font-mono text-[10px]" style={{ color: '#f87171' }}>The agent got stuck — equip the highlighted tool and run again.</div>}
            </div>
          )}

          {mode === 'route' && (
            <div className="rounded-2xl border p-3" style={{ borderColor: panelBorder, background: panelBg }}>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: dim }}>🧭 Plan — drag steps into the order the agent should run them</div>
              <div className="space-y-2">
                {route.map((id, i) => { const t = toolById(id); if (!t) return null; return (
                  <div key={id} draggable={!running} onDragStart={onDragStart(id)} onDragOver={(e) => e.preventDefault()} onDrop={dropOnRoute(id)}
                    className="flex items-center gap-3 rounded-xl p-2 shadow cursor-grab active:cursor-grabbing" style={{ background: tileBg, border: `2px solid ${panelBorder}`, color: text }}>
                    <span className="font-headline text-sm font-black w-6 h-6 rounded-full flex items-center justify-center" style={{ background: 'rgba(34,211,238,0.15)', color: cyan }}>{i + 1}</span>
                    <span className="text-xl">{t.icon}</span>
                    <div className="flex-grow"><div className="font-headline text-[11px] font-black uppercase">{t.name}</div><div className="font-mono text-[8px]" style={{ color: dim }}>{t.desc}</div></div>
                    <div className="flex flex-col"><button onClick={() => moveRoute(id, -1)} className="text-[10px] px-1" style={{ color: dim }}>▲</button><button onClick={() => moveRoute(id, 1)} className="text-[10px] px-1" style={{ color: dim }}>▼</button></div>
                  </div>
                ); })}
              </div>
            </div>
          )}

          {mode === 'reflect' && (
            <div className="rounded-2xl border p-3" style={{ borderColor: panelBorder, background: panelBg }}>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: dim }}>🎒 Toolbelt (pre-equipped) — run and react when a step ❌ fails</div>
              <div className="flex flex-wrap gap-2">
                {round.toolShed.map((t) => (
                  <div key={t.id} className="rounded-xl px-3 py-2" style={{ background: 'rgba(34,211,238,0.12)', border: `2px solid ${cyan}`, color: text }}>
                    <div className="flex items-center gap-1.5"><span className="text-lg">{t.icon}</span><span className="font-headline text-[11px] font-black uppercase">{t.name}</span></div>
                    <div className="font-mono text-[8px]" style={{ color: dim }}>{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RUN + result */}
          <div className="flex items-center gap-3">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={runAgent} disabled={!canRun}
              className="px-6 py-3 rounded-xl font-headline text-sm font-black uppercase tracking-widest shadow-xl disabled:opacity-50"
              style={{ background: `linear-gradient(90deg, ${cyan}, #7c3aed)`, color: '#031017', border: '2px solid #a5f3fc' }}>
              {running ? '⚙️ Running…' : runLabel}
            </motion.button>
            {answer && (
              <div className="flex-grow rounded-xl px-3 py-2 border-2 text-[12px]" style={{ background: result === 'success' ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.12)', borderColor: result === 'success' ? '#34d399' : '#f87171', color: text }}>
                <span className="font-headline text-[10px] uppercase tracking-widest mr-2" style={{ color: result === 'success' ? '#34d399' : '#f87171' }}>{result === 'success' ? '✅ Goal reached' : '⚠️ Failed'}</span>{answer}
              </div>
            )}
          </div>

          {/* THOUGHT LOG (streaming ReAct) */}
          <div className="rounded-2xl border p-3" style={{ borderColor: panelBorder, background: isDark ? 'rgba(1,10,15,0.7)' : 'rgba(240,252,255,0.8)' }}>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: dim }}>🧠 Agent Thought Log — Think → Act → Observe</div>
            <div className="space-y-2 max-h-[180px] overflow-y-auto font-mono text-[11px]">
              {log.length === 0 && <div className="italic" style={{ color: dim }}>The agent’s reasoning will stream here as it runs…</div>}
              {log.map((e, i) => (
                <div key={i} className="rounded-lg p-2" style={{ background: isDark ? 'rgba(34,211,238,0.06)' : 'rgba(34,211,238,0.08)', borderLeft: `3px solid ${e.ok ? cyan : '#f87171'}` }}>
                  <div style={{ color: text }}>💭 <b>Thought:</b> {e.thought}</div>
                  {e.action && <div style={{ color: dim }}>⚙️ <b>Act:</b> <span style={{ color: cyan }}>{e.action}</span></div>}
                  <div style={{ color: e.ok ? '#34d399' : '#f87171' }}>👁️ <b>Observe:</b> {e.observation}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= RIGHT: mentor / objectives / concepts ================= */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="rounded-full p-1" style={{ background: '#01141c', border: `1px solid ${cyan}` }}><RobotCompanion size={46} mood={result === 'success' ? 'celebrating' : running ? 'thinking' : 'explaining'} skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} /></div>
              <span className="font-headline text-[11px] font-black uppercase tracking-widest" style={{ color: text }}>Companion</span>
            </div>
            <p className="text-[12px] leading-relaxed min-h-[64px]" style={{ color: text }}>{quest.mentorScript[mentorStep]?.text}</p>
            <div className="flex items-center justify-between mt-2">
              <button onClick={() => { setMentorStep((s) => Math.max(0, s - 1)); synthAudio.playClick(); }} disabled={mentorStep === 0} className="font-mono text-[10px] px-2 py-1 rounded disabled:opacity-30" style={{ color: text }}>‹ prev</button>
              <span className="font-mono text-[9px]" style={{ color: dim }}>{mentorStep + 1}/{quest.mentorScript.length}</span>
              <button onClick={() => { setMentorStep((s) => Math.min(quest.mentorScript.length - 1, s + 1)); synthAudio.playClick(); }} disabled={mentorStep === quest.mentorScript.length - 1} className="font-mono text-[10px] px-2 py-1 rounded disabled:opacity-30" style={{ color: text }}>next ›</button>
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-3" style={{ color: text }}>🎯 Objectives</div>
            <ul className="space-y-2.5">
              {quest.objectives.map((o) => { const done = objectiveDone(o.id); return (
                <li key={o.id} className="flex items-start gap-2 text-[11px] leading-snug" style={{ color: text }}>
                  <span className="mt-0.5">{done ? '✅' : '⬜'}</span>
                  <span style={{ opacity: done ? 0.65 : 1, textDecoration: done ? 'line-through' : 'none' }}>{o.text}</span>
                </li>
              ); })}
            </ul>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: panelBorder, background: panelBg }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-2" style={{ color: text }}>🧠 Concepts</div>
            <div className="flex flex-wrap gap-1.5">
              {quest.concepts.map((c) => <span key={c} className="font-mono text-[9px] uppercase px-2 py-1 rounded-md" style={{ background: 'rgba(34,211,238,0.16)', color: isDark ? '#a5f3fc' : '#0e6a7d' }}>{c}</span>)}
            </div>
          </div>
        </aside>
      </div>

      {/* OBSTACLE (reflect) */}
      <AnimatePresence>
        {obstacleOpen && round.obstacle && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-md w-full text-center" style={{ background: '#04202c', borderColor: '#f87171' }}>
              <div className="text-3xl mb-2">⚠️</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest mb-3 text-red-300">A step failed!</div>
              <p className="text-cyan-50 text-sm mb-4">{round.obstacle.prompt}</p>
              <div className="space-y-2">
                {round.obstacle.options.map((opt, i) => (
                  <button key={i} onClick={() => answerObstacle(i)} className="w-full text-left px-4 py-2.5 rounded-xl border text-[12px]"
                    style={{ background: obstacleWrong === i ? 'rgba(248,113,113,0.18)' : 'rgba(255,255,255,0.04)', borderColor: obstacleWrong === i ? '#f87171' : panelBorder, color: text }}>{opt.text}</button>
                ))}
              </div>
              {obstacleWrong !== null && <p className="mt-3 font-mono text-[10px] text-red-300">That won’t work — reflect and pick a smarter recovery.</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ROUND CLEARED */}
      <AnimatePresence>
        {showRoundDone && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-sm w-full text-center" style={{ background: '#04202c', borderColor: cyan }}>
              <div className="text-4xl mb-2">✅</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest text-cyan-200 mb-1">Mission {roundIdx + 1} Cleared!</div>
              <p className="text-[12px] text-cyan-100/90 mb-4">{round.success}</p>
              <button onClick={nextRound} className="px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full" style={{ background: `linear-gradient(90deg,${cyan},#7c3aed)`, color: '#031017' }}>Next Mission »</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONCEPT CHECK */}
      <AnimatePresence>
        {showCheck && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-md w-full text-center" style={{ background: '#04202c', borderColor: cyan }}>
              <div className="text-3xl mb-2">🧩</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest mb-4 text-cyan-200">Quick Check</div>
              <p className="text-cyan-50 text-sm mb-4">{cfg.conceptCheck.question}</p>
              <div className="space-y-2">
                {cfg.conceptCheck.options.map((opt, i) => (
                  <button key={i} onClick={() => answerCheck(i)} disabled={checkPassed} className="w-full text-left px-4 py-2.5 rounded-xl border text-[12px]"
                    style={{ background: checkPassed && opt.correct ? 'rgba(52,211,153,0.18)' : checkWrong === i ? 'rgba(248,113,113,0.18)' : 'rgba(255,255,255,0.04)', borderColor: checkPassed && opt.correct ? '#34d399' : checkWrong === i ? '#f87171' : panelBorder, color: text }}>{opt.text}</button>
                ))}
              </div>
              {checkPassed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                  <p className="text-[11px] text-cyan-100/90 mb-3">{cfg.conceptCheck.explain}</p>
                  <button onClick={proceedAfterCheck} className="px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest" style={{ background: `linear-gradient(90deg,${cyan},#7c3aed)`, color: '#031017' }}>Continue »</button>
                </motion.div>
              )}
              {checkWrong !== null && !checkPassed && <p className="mt-3 font-mono text-[10px] text-red-300">Not quite — try another answer.</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WIN */}
      <AnimatePresence>
        {won && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-7 max-w-md w-full text-center" style={{ background: 'radial-gradient(circle at 50% 0%, #073445, #01131b)', borderColor: cyan }}>
              <motion.div className="text-5xl mb-3" animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.8, repeat: 2 }}>🏆</motion.div>
              <div className="font-headline text-lg font-black uppercase tracking-widest text-cyan-200 mb-1">Mission Complete!</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-cyan-400/80 mb-4">{quest.title} · {totalRounds}/{totalRounds} missions</div>
              <p className="text-[12px] text-cyan-50/90 leading-relaxed mb-5">{cfg.recap}</p>
              <div className="flex items-center justify-center gap-4 mb-5"><span className="font-headline text-sm text-yellow-400">+{quest.rewardCoins} 🪙</span><span className="font-headline text-sm text-cyan-300">+{quest.rewardXp} XP</span></div>
              <button onClick={() => { synthAudio.playClick(); onExit(); }} className="px-7 py-3 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full" style={{ background: `linear-gradient(90deg,${cyan},#7c3aed)`, color: '#031017' }}>Return to the City »</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
