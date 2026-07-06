import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { RagStation, RagTask } from '../../data/curriculum';
import { synthAudio } from '../../utils/synthAudio';

interface RagTaskModalProps {
  station: RagStation;
  onSolved: () => void;
  onClose: () => void;
}

// The 2D interactive task overlay for one RAG station. Each RAG stage has its
// own mini-mechanic; all of them teach + verify before the robot can proceed.
export default function RagTaskModal({ station, onSolved, onClose }: RagTaskModalProps) {
  const task = station.task;
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(false);

  const good = () => { setSolved(true); setWrong(false); synthAudio.playSuccess(); };
  const bad = () => { setWrong(true); synthAudio.playFailure(); };

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.92, y: 24 }} animate={{ scale: 1, y: 0 }}
        className="rounded-3xl border-2 w-full max-w-2xl max-h-[88vh] overflow-y-auto"
        style={{ background: '#0a1420', borderColor: station.color, boxShadow: `0 0 40px ${station.color}55` }}>

        {/* header */}
        <div className="px-6 py-4 border-b flex items-center gap-3" style={{ borderColor: `${station.color}44` }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl" style={{ background: `${station.color}22`, border: `1px solid ${station.color}` }}>{station.icon}</div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: station.color }}>{task.type} station</div>
            <div className="font-headline text-lg font-black uppercase text-white">{station.name}</div>
          </div>
        </div>

        {/* teach banner */}
        <div className="px-6 py-3 text-[12px] leading-relaxed" style={{ background: `${station.color}12`, color: '#cfe9f5' }}>
          💡 {station.teach}
        </div>

        <div className="p-6">
          {task.type === 'intake' && <IntakeTask task={task} onGood={good} onBad={bad} solved={solved} wrong={wrong} color={station.color} />}
          {task.type === 'chunk' && <ChunkTask task={task} onGood={good} onBad={bad} solved={solved} wrong={wrong} color={station.color} />}
          {task.type === 'embed' && <EmbedTask task={task} onGood={good} onBad={bad} solved={solved} wrong={wrong} color={station.color} />}
          {task.type === 'store' && <StoreTask task={task} onGood={good} solved={solved} color={station.color} />}
          {task.type === 'retrieve' && <RetrieveTask task={task} onGood={good} onBad={bad} solved={solved} wrong={wrong} color={station.color} />}
          {task.type === 'generate' && <GenerateTask task={task} onGood={good} onBad={bad} solved={solved} wrong={wrong} color={station.color} />}

          {/* explain + continue */}
          {solved && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl p-4" style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid #34d399' }}>
              <div className="font-headline text-[10px] uppercase tracking-widest text-emerald-300 mb-1">✅ Data shard collected</div>
              <p className="text-[12px] text-emerald-50/90 leading-relaxed">{(task as any).explain || (task as any).options?.find?.((o: any) => o.correct)?.why}</p>
              <button onClick={() => { synthAudio.playClick(); onSolved(); }}
                className="mt-3 px-6 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest w-full"
                style={{ background: `linear-gradient(90deg, ${station.color}, #7c3aed)`, color: '#04101a' }}>
                Continue the pipeline »
              </button>
            </motion.div>
          )}
          {wrong && !solved && <p className="mt-4 font-mono text-[10px] text-red-300 text-center">Not quite — think about MEANING, then try again.</p>}
        </div>

        {!solved && (
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full border text-white/70 hover:text-white text-sm" style={{ borderColor: `${station.color}55` }}>✕</button>
        )}
      </motion.div>
    </motion.div>
  );
}

// ---- INTAKE: pick the right source document ----
function IntakeTask({ task, onGood, onBad, solved, wrong, color }: any) {
  const t = task as Extract<RagTask, { type: 'intake' }>;
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div>
      <p className="text-white text-sm mb-3">{t.prompt}</p>
      <div className="space-y-2">
        {t.options.map((o) => {
          const isPicked = picked === o.id;
          const state = solved && o.correct ? 'ok' : wrong && isPicked ? 'bad' : isPicked ? 'sel' : 'idle';
          return (
            <button key={o.id} disabled={solved} onClick={() => { setPicked(o.id); o.correct ? onGood() : onBad(); }}
              className="w-full text-left px-4 py-3 rounded-xl border text-[13px] transition-all"
              style={{ color: '#e5f4fb',
                background: state === 'ok' ? 'rgba(52,211,153,0.16)' : state === 'bad' ? 'rgba(248,113,113,0.16)' : 'rgba(255,255,255,0.04)',
                borderColor: state === 'ok' ? '#34d399' : state === 'bad' ? '#f87171' : state === 'sel' ? color : 'rgba(255,255,255,0.12)' }}>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- CHUNK: tap the cut-lines between sentences to form idea-sized chunks ----
function ChunkTask({ task, onGood, onBad, solved, wrong, color }: any) {
  const t = task as Extract<RagTask, { type: 'chunk' }>;
  // correct cut gaps = last index of every group except the final group
  const correctGaps = useMemo(() => {
    const gaps = new Set<number>();
    let acc = 0;
    for (let i = 0; i < t.correctChunks.length - 1; i++) { acc += t.correctChunks[i].length; gaps.add(acc - 1); }
    return gaps;
  }, [t]);
  const [cuts, setCuts] = useState<Set<number>>(new Set());

  const toggle = (gap: number) => {
    if (solved) return;
    const n = new Set(cuts);
    n.has(gap) ? n.delete(gap) : n.add(gap);
    setCuts(n);
    synthAudio.playClick();
  };
  const check = () => {
    if (cuts.size === correctGaps.size && [...cuts].every((g) => correctGaps.has(g))) onGood();
    else onBad();
  };

  // group sentences by current cuts for a live preview color
  return (
    <div>
      <p className="text-white text-sm mb-3">{t.prompt}</p>
      <div className="rounded-2xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${color}44` }}>
        {t.sentences.map((s, i) => (
          <div key={i}>
            <div className="px-3 py-2 rounded-lg text-[12px]" style={{ background: 'rgba(255,255,255,0.05)', color: '#dbeafe' }}>{s}</div>
            {i < t.sentences.length - 1 && (
              <button disabled={solved} onClick={() => toggle(i)} className="w-full flex items-center justify-center py-1 group">
                <span className="text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full transition-all"
                  style={{ color: cuts.has(i) ? '#04101a' : color, background: cuts.has(i) ? color : 'transparent', border: `1px dashed ${color}` }}>
                  {cuts.has(i) ? '✂ cut here' : '– – – tap to cut – – –'}
                </span>
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 font-mono text-[10px] text-center" style={{ color: '#7fb8cc' }}>Chunks so far: {cuts.size + 1}</div>
      {!solved && <button onClick={check} className="mt-3 w-full py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest" style={{ background: color, color: '#04101a' }}>Confirm chunks</button>}
      {wrong && !solved && <p className="mt-1 text-center font-mono text-[10px] text-red-300">Aim for 3 chunks, each one whole idea.</p>}
    </div>
  );
}

// ---- EMBED: place the chunk on a mini meaning-map ----
function EmbedTask({ task, onGood, onBad, solved, wrong, color }: any) {
  const t = task as Extract<RagTask, { type: 'embed' }>;
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div>
      <p className="text-white text-sm mb-2">{t.prompt}</p>
      <div className="rounded-xl px-3 py-2 mb-3 text-[12px] font-bold" style={{ background: `${color}18`, border: `1px solid ${color}`, color: '#eaf6fb' }}>“{t.chunkText}”</div>
      <div className="relative rounded-2xl mx-auto" style={{ width: '100%', height: 220, background: 'radial-gradient(circle at 50% 50%, rgba(96,165,250,0.12), transparent 65%)', border: `1px solid ${color}44` }}>
        <span className="absolute left-1/2 -translate-x-1/2 top-1 font-mono text-[8px] uppercase tracking-widest" style={{ color: '#7fb8cc' }}>meaning-map — click where it belongs</span>
        {t.choices.map((c) => {
          const isPicked = picked === c.id;
          const state = solved && c.correct ? 'ok' : wrong && isPicked ? 'bad' : 'idle';
          return (
            <button key={c.id} disabled={solved} onClick={() => { setPicked(c.id); c.correct ? onGood() : onBad(); }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[10px] font-bold whitespace-nowrap transition-all"
              style={{ left: `${c.x}%`, top: `${c.y}%`, color: '#04101a',
                background: state === 'ok' ? '#34d399' : state === 'bad' ? '#f87171' : '#cfe9f5',
                boxShadow: isPicked ? `0 0 14px ${color}` : 'none' }}>
              📍 {c.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- STORE: click each chunk to store it into the vector vault ----
function StoreTask({ task, onGood, solved, color }: any) {
  const t = task as Extract<RagTask, { type: 'store' }>;
  const [stored, setStored] = useState<string[]>([]);
  const storeOne = (id: string) => {
    if (stored.includes(id)) return;
    const next = [...stored, id];
    setStored(next);
    synthAudio.playClick();
    if (next.length === t.chunks.length) setTimeout(onGood, 350);
  };
  return (
    <div>
      <p className="text-white text-sm mb-3">{t.prompt}</p>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="font-mono text-[9px] uppercase tracking-widest" style={{ color: '#7fb8cc' }}>Embedded chunks</div>
          {t.chunks.map((c) => (
            <button key={c.id} disabled={stored.includes(c.id) || solved} onClick={() => storeOne(c.id)}
              className="w-full text-left px-3 py-2 rounded-xl border text-[11px] transition-all disabled:opacity-40"
              style={{ background: 'rgba(255,255,255,0.04)', borderColor: `${color}66`, color: '#e5f4fb' }}>
              {stored.includes(c.id) ? '✅ stored' : '🗄️ store'} · {c.text}
            </button>
          ))}
        </div>
        <div className="rounded-2xl flex flex-col items-center justify-center p-3" style={{ background: `${color}10`, border: `2px dashed ${color}` }}>
          <div className="text-3xl mb-1">🗄️</div>
          <div className="font-headline text-[11px] font-black uppercase" style={{ color }}>Vector Vault</div>
          <div className="font-mono text-[10px] mt-1" style={{ color: '#7fb8cc' }}>{stored.length}/{t.chunks.length} stored</div>
        </div>
      </div>
    </div>
  );
}

// ---- RETRIEVE: multi-select the top-k closest chunks ----
function RetrieveTask({ task, onGood, onBad, solved, wrong, color }: any) {
  const t = task as Extract<RagTask, { type: 'retrieve' }>;
  const [sel, setSel] = useState<string[]>([]);
  const toggle = (id: string) => {
    if (solved) return;
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= t.topK ? s : [...s, id]));
    synthAudio.playClick();
  };
  const check = () => {
    if (sel.length === t.correctIds.length && sel.every((id) => t.correctIds.includes(id))) onGood();
    else onBad();
  };
  return (
    <div>
      <p className="text-white text-sm mb-2">{t.prompt}</p>
      <div className="rounded-xl px-3 py-2 mb-3 text-[12px] font-bold text-center" style={{ background: `${color}18`, border: `1px solid ${color}`, color: '#eaf6fb' }}>❓ {t.question}</div>
      <div className="space-y-2">
        {t.chunks.map((c) => {
          const on = sel.includes(c.id);
          const state = solved && t.correctIds.includes(c.id) ? 'ok' : on ? 'sel' : 'idle';
          return (
            <button key={c.id} disabled={solved} onClick={() => toggle(c.id)}
              className="w-full text-left px-4 py-2.5 rounded-xl border text-[12px] flex items-center justify-between transition-all"
              style={{ color: '#e5f4fb',
                background: state === 'ok' ? 'rgba(52,211,153,0.16)' : state === 'sel' ? `${color}22` : 'rgba(255,255,255,0.04)',
                borderColor: state === 'ok' ? '#34d399' : state === 'sel' ? color : 'rgba(255,255,255,0.12)' }}>
              <span>{on ? '🎯' : '○'} {c.text}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 font-mono text-[10px] text-center" style={{ color: '#7fb8cc' }}>Retrieved {sel.length}/{t.topK}</div>
      {!solved && <button onClick={check} className="mt-2 w-full py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-widest" style={{ background: color, color: '#04101a' }}>Retrieve</button>}
      {wrong && !solved && <p className="mt-1 text-center font-mono text-[10px] text-red-300">Closest MEANING wins — skip the word-traps.</p>}
    </div>
  );
}

// ---- GENERATE: choose the grounded answer over the hallucination ----
function GenerateTask({ task, onGood, onBad, solved, wrong, color }: any) {
  const t = task as Extract<RagTask, { type: 'generate' }>;
  const [picked, setPicked] = useState<'g' | 'h' | null>(null);
  const options = useMemo(() => [
    { k: 'g' as const, text: t.grounded, grounded: true },
    { k: 'h' as const, text: t.hallucinated, grounded: false },
  ], [t]);
  return (
    <div>
      <p className="text-white text-sm mb-2">{t.prompt}</p>
      <div className="rounded-xl p-3 mb-3" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${color}44` }}>
        <div className="font-mono text-[9px] uppercase tracking-widest mb-1" style={{ color: '#7fb8cc' }}>Retrieved context fed to the AI</div>
        {t.retrieved.map((r, i) => <div key={i} className="text-[11px]" style={{ color: '#cfe9f5' }}>• {r}</div>)}
      </div>
      <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: '#7fb8cc' }}>Which answer is GROUNDED in the context?</div>
      <div className="space-y-2">
        {options.map((o) => {
          const isPicked = picked === o.k;
          const state = solved && o.grounded ? 'ok' : wrong && isPicked && !o.grounded ? 'bad' : 'idle';
          return (
            <button key={o.k} disabled={solved} onClick={() => { setPicked(o.k); o.grounded ? onGood() : onBad(); }}
              className="w-full text-left px-4 py-3 rounded-xl border text-[12px] transition-all"
              style={{ color: '#e5f4fb',
                background: state === 'ok' ? 'rgba(52,211,153,0.16)' : state === 'bad' ? 'rgba(248,113,113,0.16)' : 'rgba(255,255,255,0.04)',
                borderColor: state === 'ok' ? '#34d399' : state === 'bad' ? '#f87171' : 'rgba(255,255,255,0.12)' }}>
              {o.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
