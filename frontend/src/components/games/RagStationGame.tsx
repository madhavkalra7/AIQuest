import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Quest, RagStationConfig, RagStation } from '../../data/curriculum';
import { synthAudio } from '../../utils/synthAudio';
import RobotCompanion from '../RobotCompanion';
import { GameGuide } from '../GuideCharacter';
import RagTaskModal from './RagTaskModal';

interface RagStationGameProps {
  quest: Quest;
  isDark: boolean;
  onExit: () => void;
  onComplete: () => Promise<void> | void;
}

type Rect = { x: number; y: number; w: number; h: number };
type KeyState = { up: boolean; down: boolean; left: boolean; right: boolean };

// ---- ship layout (world coordinates) ----
const RW = 360, RH = 270; // room size
const SLOTS: Rect[] = [
  { x: 170, y: 150, w: RW, h: RH }, // 0 top-left
  { x: 690, y: 150, w: RW, h: RH }, // 1 top-mid
  { x: 1210, y: 150, w: RW, h: RH }, // 2 top-right
  { x: 1210, y: 660, w: RW, h: RH }, // 3 bottom-right
  { x: 690, y: 660, w: RW, h: RH }, // 4 bottom-mid
  { x: 170, y: 660, w: RW, h: RH }, // 5 bottom-left  (clockwise loop)
];
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
// walkable rectangles: rooms + connecting corridors
const CORRIDORS: Rect[] = [
  { x: 170, y: 260, w: 1400, h: 150 },   // top hall
  { x: 170, y: 770, w: 1400, h: 150 },   // bottom hall
  { x: 250, y: 285, w: 150, h: 600 },    // left hall
  { x: 1340, y: 285, w: 150, h: 600 },   // right hall
];
const PAD = 30;

export default function RagStationGame({ quest, onExit, onComplete }: RagStationGameProps) {
  const cfg = quest.ragstation as RagStationConfig;
  const stations = cfg.stations;
  const rooms = useMemo(() => stations.map((s, i) => ({ s, rect: SLOTS[i % SLOTS.length], c: center(SLOTS[i % SLOTS.length]) })), [stations]);
  const walk = useMemo(() => [...rooms.map((r) => r.rect), ...CORRIDORS], [rooms]);

  const [completed, setCompleted] = useState<string[]>([]);
  const activeIndex = completed.length;
  const [taskStation, setTaskStation] = useState<RagStation | null>(null);
  const [toast, setToast] = useState('');
  const [mentorStep, setMentorStep] = useState(0);
  const [showCheck, setShowCheck] = useState(false);
  const [checkPassed, setCheckPassed] = useState(false);
  const [checkWrong, setCheckWrong] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [nearActive, setNearActive] = useState(false);
  const [arrow, setArrow] = useState<{ ang: number; show: boolean }>({ ang: 0, show: false });

  const keys = useRef<KeyState>({ up: false, down: false, left: false, right: false });
  const pos = useRef({ x: center(SLOTS[0]).x, y: center(SLOTS[0]).y });
  const facing = useRef(1);
  const worldRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const modalOpen = useRef(false);
  modalOpen.current = !!taskStation || showCheck || won;

  const idxOf = (id: string) => stations.findIndex((s) => s.id === id);
  const statusOf = (id: string): 'done' | 'active' | 'locked' => {
    const i = idxOf(id); return i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'locked';
  };
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = rooms[activeIndex]?.s.id ?? null;
  const roomsRef = useRef(rooms); roomsRef.current = rooms;
  const activeIndexRef = useRef(activeIndex); activeIndexRef.current = activeIndex;

  const inWalk = (x: number, y: number) => walk.some((r) => x > r.x + PAD && x < r.x + r.w - PAD && y > r.y + PAD && y < r.y + r.h - PAD);

  // keyboard
  useEffect(() => {
    const on = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (modalOpen.current) return;
      if (k === 'w' || k === 'arrowup') keys.current.up = v;
      else if (k === 's' || k === 'arrowdown') keys.current.down = v;
      else if (k === 'a' || k === 'arrowleft') keys.current.left = v;
      else if (k === 'd' || k === 'arrowright') keys.current.right = v;
      else if ((k === 'e' || k === ' ') && v) { tryUse(); return; }
      else return;
      e.preventDefault();
    };
    const kd = (e: KeyboardEvent) => on(e, true);
    const ku = (e: KeyboardEvent) => on(e, false);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // game loop
  useEffect(() => {
    let raf = 0; let last = performance.now(); let lastNear = false;
    const loop = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05); last = t;
      if (!modalOpen.current) {
        const k = keys.current; let vx = 0, vy = 0;
        if (k.left) vx -= 1; if (k.right) vx += 1; if (k.up) vy -= 1; if (k.down) vy += 1;
        if (vx || vy) {
          const l = Math.hypot(vx, vy); vx /= l; vy /= l; const sp = 285 * dt;
          const nx = pos.current.x + vx * sp; if (inWalk(nx, pos.current.y)) pos.current.x = nx;
          const ny = pos.current.y + vy * sp; if (inWalk(pos.current.x, ny)) pos.current.y = ny;
          if (vx < 0) facing.current = -1; else if (vx > 0) facing.current = 1;
          if (playerRef.current) playerRef.current.dataset.moving = '1';
        } else if (playerRef.current) playerRef.current.dataset.moving = '0';
      } else if (playerRef.current) playerRef.current.dataset.moving = '0';

      if (worldRef.current && viewRef.current) {
        const cw = viewRef.current.clientWidth / 2, ch = viewRef.current.clientHeight / 2;
        worldRef.current.style.transform = `translate(${cw - pos.current.x}px, ${ch - pos.current.y}px)`;
      }
      if (playerRef.current) playerRef.current.style.transform = `translate(-50%,-50%) scaleX(${facing.current})`;

      // proximity + arrow to active room
      const active = roomsRef.current[activeIndexRef.current];
      if (active) {
        const dx = active.c.x - pos.current.x, dy = active.c.y - pos.current.y;
        const dist = Math.hypot(dx, dy);
        const near = dist < 150;
        if (near !== lastNear) { lastNear = near; setNearActive(near); }
        setArrow((a) => { const show = dist > 210; const ang = Math.atan2(dy, dx); return (a.show === show && Math.abs(a.ang - ang) < 0.05) ? a : { ang, show }; });
      } else if (lastNear) { lastNear = false; setNearActive(false); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 1600); };

  const tryUse = () => {
    if (modalOpen.current) return;
    const active = roomsRef.current[activeIndexRef.current];
    if (!active) return;
    const dist = Math.hypot(active.c.x - pos.current.x, active.c.y - pos.current.y);
    if (dist < 150) { keys.current = { up: false, down: false, left: false, right: false }; setTaskStation(active.s); synthAudio.playClick(); }
    else showToast('Walk to the glowing task first!');
  };

  const onTaskSolved = () => {
    if (!taskStation) return;
    const next = [...completed, taskStation.id];
    setTaskStation(null);
    setCompleted(next);
    if (next.length === stations.length) setTimeout(() => setShowCheck(true), 450);
  };
  const answerCheck = (i: number) => { if (cfg.conceptCheck.options[i].correct) { setCheckPassed(true); synthAudio.playSuccess(); } else { setCheckWrong(i); synthAudio.playFailure(); } };
  const finish = async () => { setShowCheck(false); setWon(true); synthAudio.playFanfare(); await onComplete(); };
  const objectiveDone = (id: string) => id === 'concept' ? checkPassed : completed.length === stations.length;

  const press = (d: keyof KeyState, v: boolean) => { keys.current[d] = v; };
  const cyan = '#22d3ee';

  return (
    <div className="min-h-screen w-full font-body relative overflow-hidden select-none" style={{ background: 'linear-gradient(180deg,#05131c,#020a11)' }}>
      <style>{CREW_CSS}</style>


      {/* Header */}
      <header className="relative z-30 flex items-center justify-between px-6 py-3 border-b" style={{ borderColor: 'rgba(34,211,238,0.22)' }}>
        <button onClick={() => { synthAudio.playClick(); onExit(); }} className="font-headline text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-lg border text-cyan-100" style={{ borderColor: 'rgba(34,211,238,0.3)' }}>&laquo; Leave Ship</button>
        <div className="text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-500/80">RAG Station · World 5</div>
          <div className="font-headline text-lg md:text-xl font-black uppercase tracking-wide" style={{ color: cyan, textShadow: '0 0 12px rgba(34,211,238,0.6)' }}>🛰️ {quest.title}</div>
        </div>
        <div className="flex items-center justify-end gap-3">
        <div className="text-right font-mono text-[10px] text-cyan-500/80">+{quest.rewardXp} XP</div>
          <GameGuide key={quest.id} questId={quest.id} script={quest.mentorScript} />
        </div>
      </header>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-4 px-4 md:px-6 py-4 max-w-[1500px] mx-auto">
        {/* ============ SHIP VIEWPORT ============ */}
        <section ref={viewRef} className="relative rounded-3xl overflow-hidden border" style={{ borderColor: 'rgba(34,211,238,0.3)', height: 'min(70vh, 640px)', background: 'radial-gradient(1200px 600px at 50% 20%, #0a2231, #041019 70%)' }}>
          {/* starfield */}
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(1px 1px at 20% 30%,#9fe6ff 40%,transparent),radial-gradient(1px 1px at 70% 60%,#fff 40%,transparent),radial-gradient(1.5px 1.5px at 40% 80%,#8fd,transparent),radial-gradient(1px 1px at 85% 25%,#fff,transparent),radial-gradient(1px 1px at 55% 15%,#bff,transparent)', opacity: 0.5 }} />

          {/* WORLD */}
          <div ref={worldRef} className="absolute top-0 left-0" style={{ width: 1760, height: 1200, willChange: 'transform' }}>
            {/* corridors (under rooms) */}
            {CORRIDORS.map((r, i) => (
              <div key={i} className="absolute rounded-[14px]" style={{ left: r.x, top: r.y, width: r.w, height: r.h, background: 'linear-gradient(180deg,#12303f,#0c2130)', boxShadow: 'inset 0 0 0 3px #1c4457, inset 0 0 40px rgba(0,0,0,0.5)' }}>
                <div className="absolute inset-0 rounded-[14px]" style={{ backgroundImage: 'repeating-linear-gradient(90deg,rgba(255,255,255,0.03) 0 2px,transparent 2px 46px),repeating-linear-gradient(0deg,rgba(255,255,255,0.03) 0 2px,transparent 2px 46px)' }} />
              </div>
            ))}
            {/* rooms */}
            {rooms.map(({ s, rect }) => {
              const st = statusOf(s.id);
              return (
                <div key={s.id} className="absolute" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
                  {/* floor + walls */}
                  <div className="absolute inset-0 rounded-[22px]" style={{
                    background: `radial-gradient(120% 120% at 50% 0%, ${s.color}14, transparent 55%), linear-gradient(180deg,#123243,#0b2130)`,
                    boxShadow: `inset 0 0 0 4px ${st === 'locked' ? '#20323f' : s.color + '77'}, inset 0 0 0 9px #0c2432, inset 0 0 60px rgba(0,0,0,0.55)`,
                  }}>
                    {/* panel grid */}
                    <div className="absolute inset-2 rounded-[16px]" style={{ backgroundImage: 'repeating-linear-gradient(90deg,rgba(255,255,255,0.035) 0 2px,transparent 2px 44px),repeating-linear-gradient(0deg,rgba(255,255,255,0.035) 0 2px,transparent 2px 44px)' }} />
                    {/* corner bolts */}
                    {[[10, 10], [rect.w - 18, 10], [10, rect.h - 18], [rect.w - 18, rect.h - 18]].map((b, bi) => (
                      <div key={bi} className="absolute w-2 h-2 rounded-full" style={{ left: b[0], top: b[1], background: '#2b4c5e', boxShadow: 'inset 0 0 2px #000' }} />
                    ))}
                  </div>
                  {/* room name plate */}
                  <div className="absolute left-1/2 -translate-x-1/2 -top-3 px-3 py-1 rounded-md font-headline text-[10px] font-black uppercase tracking-widest" style={{ background: '#0a1c27', border: `1px solid ${st === 'locked' ? '#24384680' : s.color}`, color: st === 'locked' ? '#4d6475' : '#dbeafe', whiteSpace: 'nowrap' }}>{s.name}</div>

                  {/* console device */}
                  <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: '50%', top: '50%' }}>
                    <div className="relative rounded-2xl flex items-center justify-center" style={{ width: 96, height: 76, background: 'linear-gradient(180deg,#1a3a4c,#0e2430)', boxShadow: `0 8px 18px rgba(0,0,0,0.5), inset 0 0 0 2px ${st === 'locked' ? '#26404f' : s.color}`, opacity: st === 'locked' ? 0.55 : 1 }}>
                      <div className="rounded-lg flex items-center justify-center text-3xl" style={{ width: 62, height: 50, background: st === 'active' ? `${s.color}22` : '#06161f', boxShadow: `inset 0 0 12px ${st === 'active' ? s.color + '88' : '#000'}` }}>{st === 'done' ? '✅' : st === 'locked' ? '🔒' : s.icon}</div>
                      {/* status bang */}
                      {st === 'active' && (
                        <motion.div className="absolute -top-4 -right-3 w-7 h-7 rounded-full flex items-center justify-center font-black text-[14px]" style={{ background: '#ffcf33', color: '#5a3d00', boxShadow: '0 0 14px #ffcf33' }} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.9, repeat: Infinity }}>!</motion.div>
                      )}
                    </div>
                    {/* glow pad */}
                    {st === 'active' && <motion.div className="absolute left-1/2 top-full -translate-x-1/2 rounded-full" style={{ width: 130, height: 40, marginTop: -6, background: `radial-gradient(closest-side, ${s.color}55, transparent)` }} animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.4, repeat: Infinity }} />}
                  </div>
                  {/* index badge */}
                  <div className="absolute left-2 top-2 w-6 h-6 rounded-full flex items-center justify-center font-headline text-[11px] font-black" style={{ background: '#0a1c27', border: `1px solid ${s.color}`, color: s.color }}>{idxOf(s.id) + 1}</div>
                </div>
              );
            })}
          </div>

          {/* PLAYER (fixed at viewport center) */}
          <div ref={playerRef} className="crew absolute z-20" style={{ left: '50%', top: '50%' }} data-moving="0">
            <CrewMate color="#e0453f" />
          </div>

          {/* vision fog */}
          <div className="absolute inset-0 pointer-events-none z-[15]" style={{ background: 'radial-gradient(circle at 50% 50%, transparent 0, transparent 190px, rgba(2,8,14,0.55) 300px, rgba(2,8,14,0.93) 460px)' }} />
          {/* vignette */}
          <div className="absolute inset-0 pointer-events-none z-[16]" style={{ boxShadow: 'inset 0 0 140px rgba(0,0,0,0.7)' }} />

          {/* goal HUD */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full text-[12px] font-headline font-black" style={{ background: 'rgba(4,18,27,0.9)', border: `1px solid ${cyan}`, color: '#eaf9ff' }}>🎯 Goal: {cfg.question}</div>

          {/* task arrow guide */}
          {arrow.show && !nearActive && (
            <div className="absolute z-20 pointer-events-none" style={{ left: '50%', top: '50%', transform: `translate(-50%,-50%) rotate(${arrow.ang}rad) translateX(120px)` }}>
              <motion.div animate={{ x: [0, 10, 0] }} transition={{ duration: 0.8, repeat: Infinity }} style={{ fontSize: 26, filter: 'drop-shadow(0 0 6px #ffcf33)' }}>➜</motion.div>
            </div>
          )}

          {/* USE button */}
          <AnimatePresence>
            {nearActive && !modalOpen.current && (
              <motion.button initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
                onClick={tryUse} className="absolute bottom-6 right-6 z-20 w-24 h-24 rounded-full font-headline font-black uppercase text-[13px] flex flex-col items-center justify-center"
                style={{ background: 'radial-gradient(circle at 40% 35%, #ffe07a, #f5a41e)', color: '#5a3d00', boxShadow: '0 0 26px rgba(245,164,30,0.7), inset 0 -4px 8px rgba(0,0,0,0.25)', border: '3px solid #fff2c8' }}>
                <span className="text-2xl">⚡</span>USE
              </motion.button>
            )}
          </AnimatePresence>

          {/* controls hint */}
          <div className="absolute bottom-3 left-3 z-20 font-mono text-[9px] uppercase tracking-widest text-cyan-300/70">WASD / arrows to move · E to use</div>

          {/* touch D-pad */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 grid grid-cols-3 gap-1 w-[132px] opacity-90 lg:hidden">
            <span /><DPad label="▲" d="up" press={press} /><span />
            <DPad label="◀" d="left" press={press} /><DPad label="▼" d="down" press={press} /><DPad label="▶" d="right" press={press} />
          </div>

          <AnimatePresence>
            {toast && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl text-[11px] font-mono uppercase tracking-wider" style={{ background: 'rgba(4,18,27,0.92)', border: '1px solid rgba(34,211,238,0.4)', color: '#eaf9ff' }}>{toast}</motion.div>}
          </AnimatePresence>
        </section>

        {/* ============ SIDEBAR ============ */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border p-4" style={{ borderColor: 'rgba(34,211,238,0.28)', background: 'rgba(4,20,28,0.7)' }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-3 text-cyan-100">🧩 RAG Pipeline — Tasks</div>
            <ul className="space-y-1.5">
              {rooms.map(({ s }, i) => {
                const st = statusOf(s.id);
                return (
                  <li key={s.id} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2" style={{ background: st === 'active' ? 'rgba(34,211,238,0.12)' : 'transparent', border: st === 'active' ? `1px solid ${s.color}` : '1px solid transparent' }}>
                    <span className="text-base">{st === 'done' ? '✅' : st === 'active' ? s.icon : '🔒'}</span>
                    <div className="flex-grow">
                      <div className="font-headline text-[11px] font-black uppercase" style={{ color: st === 'locked' ? '#5b6b7a' : '#dbeafe' }}>{i + 1}. {s.name}</div>
                      <div className="font-mono text-[8px] uppercase tracking-wider" style={{ color: st === 'active' ? s.color : '#4d6475' }}>{s.stage}{st === 'active' ? ' · go here!' : ''}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${(completed.length / stations.length) * 100}%`, background: 'linear-gradient(90deg,#22d3ee,#a78bfa)' }} />
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: 'rgba(34,211,238,0.28)', background: 'rgba(4,20,28,0.7)' }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="rounded-full p-1" style={{ background: '#01141c', border: `1px solid ${cyan}` }}><RobotCompanion size={44} mood={won ? 'celebrating' : 'explaining'} skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} /></div>
              <span className="font-headline text-[11px] font-black uppercase tracking-widest text-cyan-100">Companion</span>
            </div>
            <p className="text-[12px] leading-relaxed min-h-[60px] text-cyan-50/90">{quest.mentorScript[mentorStep]?.text}</p>
            <div className="flex items-center justify-between mt-2">
              <button onClick={() => { setMentorStep((s) => Math.max(0, s - 1)); synthAudio.playClick(); }} disabled={mentorStep === 0} className="font-mono text-[10px] px-2 py-1 disabled:opacity-30 text-cyan-100">‹ prev</button>
              <span className="font-mono text-[9px] text-cyan-500/70">{mentorStep + 1}/{quest.mentorScript.length}</span>
              <button onClick={() => { setMentorStep((s) => Math.min(quest.mentorScript.length - 1, s + 1)); synthAudio.playClick(); }} disabled={mentorStep === quest.mentorScript.length - 1} className="font-mono text-[10px] px-2 py-1 disabled:opacity-30 text-cyan-100">next ›</button>
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: 'rgba(34,211,238,0.28)', background: 'rgba(4,20,28,0.7)' }}>
            <div className="font-headline text-[11px] font-black uppercase tracking-widest mb-3 text-cyan-100">🎯 Objectives</div>
            <ul className="space-y-2.5">
              {quest.objectives.map((o) => { const done = objectiveDone(o.id); return (
                <li key={o.id} className="flex items-start gap-2 text-[11px] leading-snug text-cyan-50/90">
                  <span className="mt-0.5">{done ? '✅' : '⬜'}</span>
                  <span style={{ opacity: done ? 0.65 : 1, textDecoration: done ? 'line-through' : 'none' }}>{o.text}</span>
                </li>
              ); })}
            </ul>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {taskStation && <RagTaskModal station={taskStation} onSolved={onTaskSolved} onClose={() => setTaskStation(null)} />}
      </AnimatePresence>

      {/* CONCEPT CHECK */}
      <AnimatePresence>
        {showCheck && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-6 max-w-md w-full text-center" style={{ background: '#061620', borderColor: cyan }}>
              <div className="text-3xl mb-2">🧩</div>
              <div className="font-headline text-sm font-black uppercase tracking-widest mb-4 text-cyan-200">RAG Concept Check</div>
              <p className="text-cyan-50 text-sm mb-4">{cfg.conceptCheck.question}</p>
              <div className="space-y-2">
                {cfg.conceptCheck.options.map((opt, i) => (
                  <button key={i} onClick={() => answerCheck(i)} disabled={checkPassed} className="w-full text-left px-4 py-2.5 rounded-xl border text-[12px]"
                    style={{ background: checkPassed && opt.correct ? 'rgba(52,211,153,0.18)' : checkWrong === i ? 'rgba(248,113,113,0.18)' : 'rgba(255,255,255,0.04)', borderColor: checkPassed && opt.correct ? '#34d399' : checkWrong === i ? '#f87171' : 'rgba(34,211,238,0.3)', color: '#e5f4fb' }}>{opt.text}</button>
                ))}
              </div>
              {checkPassed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
                  <p className="text-[11px] text-cyan-100/90 mb-3">{cfg.conceptCheck.explain}</p>
                  <button onClick={finish} className="px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest" style={{ background: `linear-gradient(90deg,${cyan},#7c3aed)`, color: '#04101a' }}>Continue »</button>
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
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} className="rounded-3xl border-2 p-7 max-w-md w-full text-center" style={{ background: 'radial-gradient(circle at 50% 0%, #0a2233, #01131b)', borderColor: cyan }}>
              <motion.div className="text-5xl mb-3" animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.8, repeat: 2 }}>🏆</motion.div>
              <div className="font-headline text-lg font-black uppercase tracking-widest text-cyan-200 mb-1">Pipeline Complete!</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-cyan-400/80 mb-4">{quest.title}</div>
              <p className="text-[12px] text-cyan-50/90 leading-relaxed mb-5">{cfg.recap}</p>
              <div className="flex items-center justify-center gap-4 mb-5"><span className="font-headline text-sm text-yellow-400">+{quest.rewardCoins} 🪙</span><span className="font-headline text-sm text-cyan-300">+{quest.rewardXp} XP</span></div>
              <button onClick={() => { synthAudio.playClick(); onExit(); }} className="px-7 py-3 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full" style={{ background: `linear-gradient(90deg,${cyan},#7c3aed)`, color: '#04101a' }}>Return to the Ship »</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- Original character design: "Cadet Bot" (no relation to any franchise) ----
// Distinct silhouette on purpose: rounded-square torso, hexagonal visor,
// twin hip thrusters instead of a backpack, a blinking antenna, and
// separate articulated legs ending in visible boots that alternate-step.
function CrewMate({ color }: { color: string }) {
  return (
    <div style={{ width: 78, height: 96, position: 'relative' }}>
      <div style={{ position: 'absolute', left: '50%', bottom: -4, width: 50, height: 11, transform: 'translateX(-50%)', background: 'radial-gradient(closest-side, rgba(0,0,0,0.5), transparent)' }} />
      <svg viewBox="0 0 100 124" width="78" height="96" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={shade(color, 1.3)} />
            <stop offset="0.55" stopColor={color} />
            <stop offset="1" stopColor={shade(color, 0.6)} />
          </linearGradient>
          <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8f6ff" />
            <stop offset="1" stopColor="#5fa9cf" />
          </linearGradient>
        </defs>

        {/* legs (hip-pivoted groups so the whole leg + boot swings together) */}
        <g className="leg leg-l">
          <rect x="30" y="82" width="13" height="20" rx="5" fill={shade(color, 0.68)} />
          <rect x="27" y="99" width="19" height="9" rx="4" fill={shade(color, 0.42)} />
        </g>
        <g className="leg leg-r">
          <rect x="57" y="82" width="13" height="20" rx="5" fill={shade(color, 0.68)} />
          <rect x="54" y="99" width="19" height="9" rx="4" fill={shade(color, 0.42)} />
        </g>

        {/* twin hip thrusters (side pods, replaces a backpack) */}
        <rect x="14" y="58" width="11" height="26" rx="5" fill={shade(color, 0.55)} />
        <rect x="75" y="58" width="11" height="26" rx="5" fill={shade(color, 0.55)} />
        <circle cx="19.5" cy="86" r="4" fill="#0b1a22" opacity="0.5" />
        <circle cx="80.5" cy="86" r="4" fill="#0b1a22" opacity="0.5" />

        {/* torso: rounded-square (not a bean) */}
        <rect x="20" y="34" width="60" height="58" rx="20" fill="url(#cg)" stroke={shade(color, 0.5)} strokeWidth="2" />
        {/* chest light strip */}
        <rect x="34" y="72" width="32" height="6" rx="3" fill={shade(color, 1.6)} opacity="0.8" />
        {/* rim light */}
        <path d="M26 46 C26 36 32 28 42 25" fill="none" stroke={shade(color, 1.6)} strokeWidth="3" strokeLinecap="round" opacity="0.5" />

        {/* head unit */}
        <rect x="26" y="10" width="48" height="34" rx="16" fill="url(#cg)" stroke={shade(color, 0.5)} strokeWidth="2" />
        {/* hexagonal visor (distinct from a round/oval visor) */}
        <polygon points="36,20 58,20 66,27 62,36 32,36 28,27" fill="url(#vg)" stroke="#3a6b85" strokeWidth="2" />
        <ellipse cx="41" cy="25" rx="6" ry="3.2" fill="#fff" opacity="0.85" />

        {/* antenna */}
        <line x1="50" y1="10" x2="50" y2="1" stroke={shade(color, 0.5)} strokeWidth="2.5" />
        <circle className="antenna-blink" cx="50" cy="1" r="3.4" fill="#ffe27a" />
      </svg>
    </div>
  );
}

function DPad({ label, d, press }: { label: string; d: keyof KeyState; press: (d: keyof KeyState, v: boolean) => void }) {
  return (
    <button onPointerDown={(e) => { e.preventDefault(); press(d, true); }} onPointerUp={() => press(d, false)} onPointerLeave={() => press(d, false)} onPointerCancel={() => press(d, false)}
      className="w-10 h-10 rounded-lg font-black text-sm flex items-center justify-center" style={{ background: 'rgba(4,18,27,0.85)', border: '1px solid rgba(34,211,238,0.4)', color: '#8fe6f5' }}>{label}</button>
  );
}

// lighten/darken a hex color
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

const CREW_CSS = `
.crew { transition: none; }
.crew .leg { transform-box: fill-box; transform-origin: top center; }
.crew[data-moving="1"] .leg-l { animation: crewstep-a 0.4s infinite ease-in-out; }
.crew[data-moving="1"] .leg-r { animation: crewstep-b 0.4s infinite ease-in-out; }
.crew[data-moving="1"] svg { animation: crewbob 0.4s infinite ease-in-out; }
.crew .antenna-blink { animation: antennablink 1.6s infinite ease-in-out; }
@keyframes crewstep-a { 0% { transform: rotate(24deg) translateY(-2px); } 50% { transform: rotate(-20deg) translateY(0); } 100% { transform: rotate(24deg) translateY(-2px); } }
@keyframes crewstep-b { 0% { transform: rotate(-20deg) translateY(0); } 50% { transform: rotate(24deg) translateY(-2px); } 100% { transform: rotate(-20deg) translateY(0); } }
@keyframes crewbob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2.5px); } }
@keyframes antennablink { 0%,100% { opacity: 1; filter: drop-shadow(0 0 2px #ffe27a); } 50% { opacity: 0.35; filter: none; } }
`;
