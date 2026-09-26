import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronRight, Cpu, Database, Gauge, Orbit, Radio, Shield, Sparkles, Zap } from 'lucide-react';
import type { GalaxyChapter, GalaxyConfig, Quest } from '../../data/curriculum';
import { synthAudio } from '../../utils/synthAudio';
import { GameGuide } from '../GuideCharacter';

interface Props { quest: Quest; isDark: boolean; onExit: () => void; onComplete: () => Promise<void> | void }
type Screen = 'intro' | 'map' | 'challenge' | 'finale' | 'win';

const POSITIONS = [
  { left: '12%', top: '24%' }, { left: '38%', top: '57%' }, { left: '61%', top: '19%' },
  { left: '82%', top: '50%' }, { left: '57%', top: '76%' }, { left: '29%', top: '79%' },
];

export default function GalaxyFinaleGame({ quest, onExit, onComplete }: Props) {
  const cfg = quest.galaxy as GalaxyConfig;
  const saveKey = `aiquest_galaxy_${quest.id}`;
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(saveKey) || '{}'); } catch { return {}; } }, [saveKey]);
  const [screen, setScreen] = useState<Screen>(saved.done ? 'win' : saved.completed?.length ? 'map' : 'intro');
  const [completed, setCompleted] = useState<string[]>(saved.completed || []);
  const [integrity, setIntegrity] = useState<number>(saved.integrity ?? 100);
  const [active, setActive] = useState<GalaxyChapter | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [evidence, setEvidence] = useState<number[]>([]);
  const [protocol, setProtocol] = useState('');
  const [finalError, setFinalError] = useState('');
  const [rewarded, setRewarded] = useState(!!saved.done);

  useEffect(() => {
    localStorage.setItem(saveKey, JSON.stringify({ completed, integrity, done: screen === 'win', protocol }));
  }, [completed, integrity, screen, protocol, saveKey]);

  const progress = Math.round((completed.length / cfg.chapters.length) * 82);
  const currentIndex = completed.length;

  const launch = (chapter: GalaxyChapter, index: number) => {
    if (index > currentIndex) return;
    setActive(chapter); setChoice(null); setResolved(false); setFeedback(''); setScreen('challenge'); synthAudio.playClick();
  };

  const answer = (index: number) => {
    if (resolved) return;
    const selected = active!.choices[index]; setChoice(index); setFeedback(selected.feedback);
    if (selected.correct) { setResolved(true); synthAudio.playSuccess(); }
    else { setIntegrity((v) => Math.max(25, v - 8)); synthAudio.playFailure(); }
  };

  const continueFromChallenge = () => {
    if (!active) return;
    const next = completed.includes(active.id) ? completed : [...completed, active.id];
    setCompleted(next); setActive(null);
    setScreen(next.length === cfg.chapters.length ? 'finale' : 'map');
  };

  const toggleEvidence = (index: number) => setEvidence((v) => v.includes(index) ? v.filter((x) => x !== index) : [...v, index]);
  const transmit = async () => {
    const expected = [...cfg.finale.correctEvidence].sort().join(',');
    const actual = [...evidence].sort().join(',');
    if (actual !== expected) { setFinalError('The evidence chain is incomplete or contains an unsupported signal. Recheck source quality—not confidence.'); synthAudio.playFailure(); return; }
    if (!protocol) { setFinalError('Choose the protocol that will guide your AI into the future.'); return; }
    setFinalError(''); setScreen('win'); synthAudio.playSuccess();
    if (!rewarded) { setRewarded(true); await onComplete(); }
  };

  const restart = () => { localStorage.removeItem(saveKey); setCompleted([]); setIntegrity(100); setEvidence([]); setProtocol(''); setRewarded(false); setScreen('intro'); };

  return (
    <div className="galaxy-game min-h-screen w-full overflow-hidden bg-[#03030a] text-white relative select-none">
      <style>{GALAXY_CSS}</style>
      <GameGuide questId={quest.id} script={quest.mentorScript} />
      <div className="galaxy-stars absolute inset-0 pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_52%_44%,rgba(92,47,210,.18),transparent_34%),radial-gradient(circle_at_10%_90%,rgba(0,208,255,.08),transparent_28%)]" />

      <header className="relative z-30 h-16 md:h-20 px-4 md:px-8 flex items-center justify-between border-b border-white/10 bg-[#05050d]/75 backdrop-blur-xl">
        <button onClick={onExit} className="galaxy-icon-btn"><ArrowLeft size={17}/><span className="hidden sm:inline">Leave mission</span></button>
        <div className="text-center">
          <p className="text-[8px] md:text-[10px] tracking-[.38em] text-violet-300 uppercase">AI Galaxy · World 6</p>
          <h1 className="text-sm md:text-xl font-black tracking-[.08em] uppercase text-white">{quest.title}</h1>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden md:block text-right"><p className="text-[8px] tracking-[.2em] text-white/40">SHIP INTEGRITY</p><p className="font-mono text-xs text-cyan-300">{integrity}%</p></div>
          <div className="w-9 h-9 rounded-full border border-cyan-400/30 bg-cyan-400/10 grid place-items-center"><Shield size={16} className="text-cyan-300"/></div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {screen === 'intro' && <Intro key="intro" cfg={cfg} quest={quest} onStart={() => { setScreen('map'); synthAudio.playSuccess(); }} />}
        {screen === 'map' && <GalaxyMap key="map" cfg={cfg} completed={completed} currentIndex={currentIndex} progress={progress} onLaunch={launch} onFinale={() => setScreen('finale')} />}
        {screen === 'challenge' && active && <Challenge key={active.id} chapter={active} index={cfg.chapters.indexOf(active)} total={cfg.chapters.length} choice={choice} resolved={resolved} feedback={feedback} onAnswer={answer} onContinue={continueFromChallenge} onMap={() => setScreen('map')} />}
        {screen === 'finale' && <Finale key="finale" cfg={cfg} evidence={evidence} protocol={protocol} error={finalError} onToggle={toggleEvidence} onProtocol={setProtocol} onTransmit={transmit} />}
        {screen === 'win' && <Victory key="win" cfg={cfg} quest={quest} integrity={integrity} protocol={protocol || saved.protocol} onExit={onExit} onRestart={restart} />}
      </AnimatePresence>
    </div>
  );
}

function Intro({ cfg, quest, onStart }: { cfg: GalaxyConfig; quest: Quest; onStart: () => void }) {
  return <motion.main initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0,scale:1.04}} className="relative z-10 min-h-[calc(100vh-5rem)] grid place-items-center px-5 py-10">
    <div className="max-w-5xl w-full grid lg:grid-cols-[1.1fr_.9fr] gap-10 items-center">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-400/25 bg-violet-400/10 text-[9px] tracking-[.3em] text-violet-200 mb-6"><Radio size={12}/>{cfg.act}</div>
        <h2 className="galaxy-title text-5xl sm:text-7xl lg:text-[88px] leading-[.88] uppercase">{quest.title}</h2>
        <p className="mt-7 max-w-xl text-sm md:text-base leading-7 text-white/60">{cfg.opening}</p>
        <div className="mt-8 flex flex-wrap gap-3 text-[10px] tracking-[.16em] uppercase text-white/50">{quest.concepts.map(c=><span key={c} className="px-3 py-2 rounded-lg border border-white/10 bg-white/[.03]">{c}</span>)}</div>
        <button onClick={onStart} className="galaxy-primary mt-9">Begin transmission <ChevronRight size={18}/></button>
      </div>
      <div className="relative h-[340px] md:h-[500px] grid place-items-center">
        <div className="galaxy-orbit orbit-a"/><div className="galaxy-orbit orbit-b"/>
        <div className="galaxy-planet"><div className="galaxy-planet-core"><Orbit size={56}/></div></div>
        <div className="absolute bottom-4 left-0 right-0 mx-auto w-fit px-5 py-3 rounded-xl border border-white/10 bg-black/50 backdrop-blur-md text-center"><p className="text-[8px] tracking-[.3em] text-white/40">VESSEL ONLINE</p><p className="text-sm font-black tracking-[.22em] text-cyan-200">{cfg.shipName}</p></div>
      </div>
    </div>
  </motion.main>;
}

function GalaxyMap({ cfg, completed, currentIndex, progress, onLaunch, onFinale }: { cfg: GalaxyConfig; completed:string[]; currentIndex:number; progress:number; onLaunch:(c:GalaxyChapter,i:number)=>void; onFinale:()=>void }) {
  return <motion.main initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="relative z-10 px-4 md:px-8 py-5 max-w-[1500px] mx-auto">
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-5"><div><p className="text-[9px] tracking-[.3em] text-cyan-300 uppercase">Live star chart</p><h2 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Choose the next signal</h2></div><div className="min-w-[240px]"><div className="flex justify-between text-[9px] tracking-[.2em] text-white/45 mb-2"><span>MISSION SYNC</span><span>{progress}%</span></div><div className="h-1.5 bg-white/10 rounded-full overflow-hidden"><motion.div animate={{width:`${progress}%`}} className="h-full bg-gradient-to-r from-violet-500 to-cyan-300"/></div></div></div>
    <section className="galaxy-map relative rounded-[28px] border border-white/10 bg-[#070711]/70 overflow-hidden h-[64vh] min-h-[470px]">
      <div className="absolute inset-0 galaxy-grid opacity-30"/><svg className="absolute inset-0 w-full h-full opacity-35"><path d="M 12 24 C 25 32, 28 62, 38 57 S 53 16, 61 19 S 72 55, 82 50 S 70 72, 57 76 S 39 82, 29 79" fill="none" stroke="#8b7cff" strokeWidth=".35" strokeDasharray="1 1.5" vectorEffect="non-scaling-stroke"/></svg>
      {cfg.chapters.map((c,i)=>{const done=completed.includes(c.id), unlocked=i<=currentIndex; return <motion.button key={c.id} whileHover={unlocked?{scale:1.06}:undefined} onClick={()=>onLaunch(c,i)} disabled={!unlocked} className={`galaxy-node ${done?'done':unlocked?'active':'locked'}`} style={{...POSITIONS[i%POSITIONS.length], '--accent':c.color} as CSSProperties}><span className="node-pulse"/><span className="node-core">{done?<Check size={20}/>:c.icon}</span><span className="node-copy"><b>{String(i+1).padStart(2,'0')} · {c.name}</b><small>{done?'SIGNAL RESTORED':unlocked?c.transmission:'ENCRYPTED'}</small></span></motion.button>})}
      <div className="absolute left-5 bottom-5 md:left-8 md:bottom-8 flex items-center gap-3 px-4 py-3 bg-black/50 border border-white/10 rounded-xl backdrop-blur-md"><div className="relative"><div className="w-2.5 h-2.5 bg-cyan-300 rounded-full animate-ping absolute"/><div className="w-2.5 h-2.5 bg-cyan-300 rounded-full relative"/></div><div><p className="text-[8px] tracking-[.25em] text-white/35">CURRENT VESSEL</p><p className="text-xs font-bold text-cyan-100">{cfg.shipName}</p></div></div>
      {currentIndex===cfg.chapters.length && <button onClick={onFinale} className="galaxy-primary absolute right-6 bottom-6">Enter Galactic Core <Zap size={17}/></button>}
    </section>
  </motion.main>;
}

function Challenge({chapter,index,total,choice,resolved,feedback,onAnswer,onContinue,onMap}:{chapter:GalaxyChapter;index:number;total:number;choice:number|null;resolved:boolean;feedback:string;onAnswer:(i:number)=>void;onContinue:()=>void;onMap:()=>void}) {
  return <motion.main initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10">
    <button onClick={onMap} className="text-[10px] tracking-[.2em] text-white/45 hover:text-white flex items-center gap-2 mb-6"><ArrowLeft size={14}/> STAR CHART</button>
    <div className="grid lg:grid-cols-[.72fr_1.28fr] rounded-[30px] overflow-hidden border border-white/10 bg-[#080812]/90 shadow-[0_30px_100px_rgba(0,0,0,.55)]">
      <aside className="relative min-h-[280px] lg:min-h-[620px] p-7 md:p-10 overflow-hidden" style={{background:`radial-gradient(circle at 30% 20%,${chapter.color}45,transparent 45%),#060610`}}><div className="galaxy-grid absolute inset-0 opacity-25"/><p className="relative text-[9px] tracking-[.3em] text-white/45">SECTOR {String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</p><div className="relative mt-14 md:mt-24 w-24 h-24 rounded-[28px] grid place-items-center text-5xl border border-white/15 bg-white/[.06] shadow-[0_0_60px_var(--glow)]" style={{'--glow':chapter.color} as CSSProperties}>{chapter.icon}</div><h2 className="relative mt-8 text-3xl md:text-5xl font-black uppercase leading-none">{chapter.name}</h2><p className="relative mt-3 text-[10px] tracking-[.26em]" style={{color:chapter.color}}>{chapter.location}</p><div className="relative mt-12 flex items-center gap-3 text-[10px] tracking-[.15em] text-white/50"><Cpu size={15}/>{chapter.concept}</div></aside>
      <section className="p-6 md:p-10 lg:p-12 flex flex-col"><div className="flex items-center justify-between"><span className="text-[9px] tracking-[.25em] text-red-300">● INCOMING TRANSMISSION</span><Gauge size={18} className="text-white/25"/></div><div className="mt-5 px-4 py-3 rounded-xl border border-red-400/20 bg-red-400/[.06] font-mono text-[11px] text-red-200 tracking-wider">{chapter.transmission}</div><p className="mt-7 text-base leading-7 text-white/65">{chapter.briefing}</p><h3 className="mt-7 text-xl md:text-2xl font-bold text-white">{chapter.task}</h3><div className="mt-6 space-y-3">{chapter.choices.map((c,i)=>{const selected=choice===i; return <button key={i} disabled={resolved} onClick={()=>onAnswer(i)} className={`galaxy-choice ${selected?(c.correct?'correct':'wrong'):''} ${resolved&&c.correct?'correct':''}`}><span>{String.fromCharCode(65+i)}</span><p>{c.text}</p>{resolved&&c.correct&&<Check size={18}/>}</button>})}</div><AnimatePresence>{feedback&&<motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} className={`mt-5 rounded-xl px-4 py-3 text-sm ${resolved?'bg-emerald-400/10 text-emerald-200 border border-emerald-400/20':'bg-red-400/10 text-red-200 border border-red-400/20'}`}>{feedback}</motion.div>}</AnimatePresence><div className="mt-auto pt-7 flex justify-end">{resolved&&<button onClick={onContinue} className="galaxy-primary">{chapter.success} <ChevronRight size={17}/></button>}</div></section>
    </div>
  </motion.main>;
}

function Finale({cfg,evidence,protocol,error,onToggle,onProtocol,onTransmit}:{cfg:GalaxyConfig;evidence:number[];protocol:string;error:string;onToggle:(i:number)=>void;onProtocol:(p:string)=>void;onTransmit:()=>void}) {
  return <motion.main initial={{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 py-8"><div className="text-center"><div className="w-16 h-16 mx-auto rounded-full grid place-items-center bg-violet-500/15 border border-violet-300/30 shadow-[0_0_70px_rgba(124,92,255,.55)]"><Database className="text-violet-200"/></div><p className="mt-5 text-[9px] tracking-[.35em] text-violet-300">GALACTIC CORE · FINAL DECISION</p><h2 className="mt-2 text-3xl md:text-5xl font-black uppercase">{cfg.finale.title}</h2><p className="mt-4 text-white/55">{cfg.finale.claim}</p></div><div className="grid lg:grid-cols-2 gap-5 mt-9"><section className="galaxy-panel"><p className="panel-label">01 · BUILD THE EVIDENCE CHAIN</p><div className="space-y-3 mt-5">{cfg.finale.evidence.map((item,i)=><button key={i} onClick={()=>onToggle(i)} className={`evidence-row ${evidence.includes(i)?'selected':''}`}><span>{evidence.includes(i)?<Check size={14}/>:i+1}</span><p>{item}</p></button>)}</div></section><section className="galaxy-panel"><p className="panel-label">02 · CHOOSE YOUR PROTOCOL</p><div className="space-y-3 mt-5">{cfg.finale.protocols.map(p=><button key={p.id} onClick={()=>onProtocol(p.id)} className={`protocol-card ${protocol===p.id?'selected':''}`}><div><b>{p.label}</b><p>{p.description}</p></div>{protocol===p.id&&<Sparkles size={18}/>}</button>)}</div></section></div>{error&&<p className="mt-5 text-center text-sm text-red-300">{error}</p>}<div className="text-center mt-7"><button onClick={onTransmit} className="galaxy-primary text-sm px-8 py-4">Transmit the Last Signal <Radio size={18}/></button></div></motion.main>;
}

function Victory({cfg,quest,integrity,protocol,onExit,onRestart}:{cfg:GalaxyConfig;quest:Quest;integrity:number;protocol:string;onExit:()=>void;onRestart:()=>void}) {
  const p=cfg.finale.protocols.find(x=>x.id===protocol) || cfg.finale.protocols[0]; return <motion.main initial={{opacity:0}} animate={{opacity:1}} className="relative z-10 min-h-[calc(100vh-5rem)] grid place-items-center px-5 py-10 text-center"><div className="max-w-3xl"><motion.div initial={{scale:0,rotate:-90}} animate={{scale:1,rotate:0}} transition={{type:'spring',delay:.2}} className="victory-star mx-auto"><Sparkles size={46}/></motion.div><p className="mt-7 text-[10px] tracking-[.45em] text-cyan-300">TRANSMISSION RECEIVED</p><h2 className="galaxy-title mt-4 text-5xl md:text-8xl uppercase">Galaxy restored</h2><p className="mt-6 text-sm md:text-base leading-7 text-white/60">{cfg.recap}</p><div className="grid grid-cols-3 gap-3 mt-9"><div className="stat-card"><b>{integrity}%</b><span>INTEGRITY</span></div><div className="stat-card"><b>+{quest.rewardXp}</b><span>XP EARNED</span></div><div className="stat-card"><b>{p.label}</b><span>PROTOCOL</span></div></div><div className="flex flex-wrap justify-center gap-3 mt-9"><button onClick={onExit} className="galaxy-primary">Return to galaxy <ChevronRight size={17}/></button><button onClick={onRestart} className="px-5 py-3 rounded-xl border border-white/15 text-xs text-white/55 hover:text-white hover:bg-white/5">Replay mission</button></div></div></motion.main>;
}

const GALAXY_CSS = `
.galaxy-game{font-family:Inter,system-ui,sans-serif}.galaxy-stars{background-image:radial-gradient(1px 1px at 10% 15%,#fff 50%,transparent 55%),radial-gradient(1px 1px at 25% 72%,#8df 50%,transparent 55%),radial-gradient(1.5px 1.5px at 62% 30%,#fff 50%,transparent 55%),radial-gradient(1px 1px at 84% 18%,#d9f 50%,transparent 55%),radial-gradient(1px 1px at 91% 80%,#fff 50%,transparent 55%);background-size:220px 220px,310px 310px,410px 410px,270px 270px,360px 360px;animation:star-drift 40s linear infinite}.galaxy-grid{background-image:linear-gradient(rgba(139,124,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(139,124,255,.12) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(circle,#000 20%,transparent 78%)}.galaxy-title{font-weight:950;letter-spacing:-.055em;background:linear-gradient(140deg,#fff 15%,#b9a9ff 52%,#65e9ff);-webkit-background-clip:text;color:transparent;text-shadow:0 12px 55px rgba(124,92,255,.18)}.galaxy-icon-btn{display:flex;align-items:center;gap:.5rem;padding:.6rem .8rem;border:1px solid rgba(255,255,255,.12);border-radius:.7rem;color:rgba(255,255,255,.65);font-size:10px;text-transform:uppercase;letter-spacing:.12em}.galaxy-icon-btn:hover{color:#fff;background:rgba(255,255,255,.06)}.galaxy-primary{display:inline-flex;align-items:center;justify-content:center;gap:.6rem;padding:.8rem 1.25rem;border-radius:.8rem;background:linear-gradient(135deg,#7655ff,#4d2bd1);box-shadow:0 10px 35px rgba(100,68,255,.35),inset 0 1px rgba(255,255,255,.25);font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:white}.galaxy-primary:hover{transform:translateY(-2px);box-shadow:0 16px 45px rgba(100,68,255,.5)}.galaxy-orbit{position:absolute;border:1px solid rgba(151,131,255,.24);border-radius:50%;animation:orbit-spin 18s linear infinite}.orbit-a{width:350px;height:350px}.orbit-b{width:470px;height:210px;transform:rotate(-25deg);animation-duration:27s}.galaxy-planet{width:220px;height:220px;border-radius:50%;padding:1px;background:linear-gradient(135deg,#9e8aff,#251170,#54e6ff);box-shadow:0 0 120px rgba(113,74,255,.5);animation:planet-float 5s ease-in-out infinite}.galaxy-planet-core{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 28%,#8270e7,#21115c 52%,#070716 78%);color:#bff7ff}.galaxy-node{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:.8rem;text-align:left;color:white}.galaxy-node .node-core{position:relative;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#090916;border:1px solid color-mix(in srgb,var(--accent) 65%,transparent);box-shadow:0 0 28px color-mix(in srgb,var(--accent) 28%,transparent);font-weight:900;color:var(--accent)}.galaxy-node .node-pulse{position:absolute;left:0;width:48px;height:48px;border-radius:50%;border:1px solid var(--accent);opacity:0}.galaxy-node.active .node-pulse{animation:node-pulse 2s ease-out infinite}.galaxy-node .node-copy{display:flex;flex-direction:column;min-width:130px}.galaxy-node b{font-size:10px;text-transform:uppercase;letter-spacing:.1em}.galaxy-node small{font-size:7px;color:rgba(255,255,255,.35);letter-spacing:.15em;margin-top:3px}.galaxy-node.done .node-core{background:color-mix(in srgb,var(--accent) 20%,#080810)}.galaxy-node.locked{filter:grayscale(1);opacity:.25}.galaxy-choice{width:100%;display:flex;align-items:center;gap:1rem;padding:1rem;border:1px solid rgba(255,255,255,.1);border-radius:.9rem;background:rgba(255,255,255,.025);text-align:left;color:rgba(255,255,255,.72)}.galaxy-choice>span{flex:0 0 30px;height:30px;border-radius:.55rem;display:grid;place-items:center;background:rgba(255,255,255,.07);font-size:10px;font-weight:900}.galaxy-choice p{flex:1;font-size:13px}.galaxy-choice:hover{border-color:rgba(130,103,255,.65);background:rgba(124,92,255,.08);color:#fff}.galaxy-choice.correct{border-color:rgba(52,211,153,.5);background:rgba(52,211,153,.08);color:#b9ffdd}.galaxy-choice.wrong{border-color:rgba(248,113,113,.5);background:rgba(248,113,113,.08);color:#fecaca}.galaxy-panel{padding:1.5rem;border:1px solid rgba(255,255,255,.1);border-radius:1.4rem;background:rgba(8,8,18,.82);backdrop-filter:blur(16px)}.panel-label{font-size:9px;letter-spacing:.23em;color:#a99cff}.evidence-row,.protocol-card{display:flex;width:100%;align-items:center;gap:.8rem;padding:.9rem;border:1px solid rgba(255,255,255,.09);border-radius:.8rem;text-align:left;color:rgba(255,255,255,.62)}.evidence-row span{width:25px;height:25px;border-radius:.4rem;background:rgba(255,255,255,.07);display:grid;place-items:center;font-size:9px}.evidence-row p{font-size:12px}.evidence-row.selected,.protocol-card.selected{border-color:rgba(92,231,255,.5);background:rgba(92,231,255,.07);color:#d9fbff}.protocol-card{justify-content:space-between}.protocol-card b{font-size:11px;letter-spacing:.14em}.protocol-card p{font-size:11px;color:rgba(255,255,255,.4);margin-top:.2rem}.victory-star{width:105px;height:105px;border-radius:50%;display:grid;place-items:center;color:#c8fbff;background:radial-gradient(circle,#7254e8,#22115e 65%,#070712);border:1px solid #aa98ff;box-shadow:0 0 100px rgba(111,77,255,.7)}.stat-card{padding:1rem .5rem;border:1px solid rgba(255,255,255,.1);border-radius:1rem;background:rgba(255,255,255,.035);display:flex;flex-direction:column}.stat-card b{font-size:clamp(.7rem,2vw,1.2rem);color:#c8fbff}.stat-card span{font-size:7px;letter-spacing:.2em;color:rgba(255,255,255,.35);margin-top:.4rem}@keyframes orbit-spin{to{rotate:360deg}}@keyframes star-drift{to{background-position:220px 220px,310px 310px,410px 410px,270px 270px,360px 360px}}@keyframes planet-float{50%{transform:translateY(-12px)}}@keyframes node-pulse{to{transform:scale(1.8);opacity:0}}@media(max-width:700px){.galaxy-node .node-copy{display:none}.galaxy-node .node-core{width:42px;height:42px}.galaxy-map{min-height:520px}.galaxy-panel{padding:1rem}}
`;
