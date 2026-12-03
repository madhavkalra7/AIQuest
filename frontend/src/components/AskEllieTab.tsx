import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, Send, Volume2, VolumeX, Radio, Square, RotateCcw, History, Plus, Trash2, MessageSquare, PanelLeftClose } from 'lucide-react';
import { askEllieStream, EllieVoice, speechRecognitionSupported, startListening, type ListenControl, type TutorReply } from '../utils/tutor';
import { dayBucket, deleteSession, loadSessions, newSessionId, saveSession, titleFor, type ChatMsg, type ChatSession } from '../utils/chatHistory';
import EllieThinkingPanel from './EllieThinkingPanel';
import { traceFromReply, type ThinkingTrace } from '../utils/thinkingTrace';

const GREETING: ChatMsg = {
  id: 0, role: 'assistant',
  text: "Hi explorer! I'm Ellie. Ask me anything about technology: AI, computers, coding, the internet or robots. When my AIQuest notes cover it, I'll show you exactly where I found the answer. Type, hold the mic, or switch on Talk Mode and just talk to me!",
};

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';

const POSES: Record<string, string> = {
  idle: '/guider/guider pose 1-simple first.png',
  listening: '/guider/pose-wave.png',
  thinking: '/guider/guider pose 3-thinking.png',
  speaking: '/guider/guider pose 2-telling.png',
  showing: '/guider/guider pose 4-showing.png',
  scared: '/guider/pose-scared.png',
  cheer: '/guider/pose-cheer.png',
};

const STARTERS = ['What is RAG?', 'Why do AI agents need tools?', 'How does an LLM write text?', 'How does the internet work?', 'What is binary code?'];

export default function AskEllieTab({ isDark, userKey }: { isDark: boolean; userKey: string }) {
  const [messages, setMessages] = useState<ChatMsg[]>([GREETING]);
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions(userKey));
  const [sessionId, setSessionId] = useState<string>(() => newSessionId());
  const [showHistory, setShowHistory] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1280);
  const [liveTrace, setLiveTrace] = useState<ThinkingTrace | null>(null);
  const [input, setInput] = useState('');
  const [interim, setInterim] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [talkMode, setTalkMode] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [error, setError] = useState('');
  const [inspectId, setInspectId] = useState<number | null>(null);
  const [highlightN, setHighlightN] = useState<number | null>(null);

  const voice = useRef(new EllieVoice());
  const listenCtl = useRef<ListenControl | null>(null);
  const holdCtl = useRef<ListenControl | null>(null);
  const holdingRef = useRef(false);
  const talkRef = useRef(false);
  const voiceRef = useRef(true);
  const busyRef = useRef(false);
  const emptyListens = useRef(0);
  const requestToken = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const sessionCreated = useRef<number>(Date.now());
  const messagesRef = useRef(messages);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const micSupported = speechRecognitionSupported();

  messagesRef.current = messages;
  talkRef.current = talkMode;
  voiceRef.current = voiceOn;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, interim, phase]);

  useEffect(() => () => { listenCtl.current?.abort(); holdCtl.current?.abort(); abortRef.current?.abort(); voice.current.stop(); }, []);

  // Reload the list if the signed-in user changes.
  useEffect(() => { setSessions(loadSessions(userKey)); }, [userKey]);

  // Save the current chat whenever it changes (only once the student has asked something).
  useEffect(() => {
    if (!messages.some(m => m.role === 'user')) return;
    setSessions(saveSession(userKey, {
      id: sessionId, title: titleFor(messages), createdAt: sessionCreated.current, updatedAt: Date.now(),
      messages: messages.filter(m => m.id !== 0),
    }));
  }, [messages, sessionId, userKey]);

  const inspectedMsg = messages.find(m => m.id === inspectId && m.reply) || [...messages].reverse().find(m => m.reply);
  const panelTrace: ThinkingTrace | null = phase === 'thinking' && liveTrace
    ? liveTrace
    : inspectedMsg?.reply ? traceFromReply(inspectedMsg.question || '', inspectedMsg.reply) : liveTrace;

  // ---------- chat history ----------

  const stopEverything = () => {
    requestToken.current++;
    abortRef.current?.abort();
    busyRef.current = false;
    listenCtl.current?.abort();
    holdCtl.current?.abort();
    voice.current.stop();
    setTalkMode(false);
    setPhase('idle');
    setInterim('');
    setLiveTrace(null);
    setError('');
  };

  const newChat = () => {
    stopEverything();
    setMessages([GREETING]);
    setSessionId(newSessionId());
    sessionCreated.current = Date.now();
    nextId.current = 1;
    setInspectId(null);
    setHighlightN(null);
  };

  const openChat = (s: ChatSession) => {
    stopEverything();
    setMessages([GREETING, ...s.messages]);
    setSessionId(s.id);
    sessionCreated.current = s.createdAt;
    nextId.current = Math.max(0, ...s.messages.map(m => m.id)) + 1;
    setInspectId(null);
    setHighlightN(null);
  };

  const removeChat = (id: string) => {
    setSessions(deleteSession(userKey, id));
    if (id === sessionId) newChat();
  };

  // ---------- core loop: listen -> ask -> speak -> (talk mode) listen ----------

  /** Hands-free turn used by Talk Mode after Ellie finishes speaking (ends after a pause). */
  const listen = () => {
    if (busyRef.current || holdingRef.current) return;
    voice.current.stop();
    setError('');
    setInterim('');
    setPhase('listening');
    let gotFinal = false;
    listenCtl.current = startListening({
      onInterim: t => setInterim(t),
      onFinal: t => { gotFinal = true; emptyListens.current = 0; setInterim(''); void send(t, true); },
      onError: m => { setError(m); if (/permission|microphone/i.test(m)) setTalkMode(false); },
      onEnd: () => {
        listenCtl.current = null;
        if (gotFinal || holdingRef.current) return;
        setInterim('');
        setPhase(p => (p === 'listening' ? 'idle' : p));
        // In talk mode keep listening through short silences, but give up after 3 empty turns.
        if (talkRef.current && !busyRef.current) {
          emptyListens.current += 1;
          if (emptyListens.current < 3) setTimeout(() => { if (talkRef.current && !busyRef.current && !holdingRef.current) listen(); }, 250);
          else { setTalkMode(false); emptyListens.current = 0; setError("I didn't hear anything, so I paused Talk Mode. Tap it when you're ready!"); }
        }
      },
    });
  };

  const send = async (raw: string, viaVoice = false) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    const token = ++requestToken.current; // a newer question (push-to-talk) makes older replies stale
    busyRef.current = true;
    emptyListens.current = 0;
    setError('');
    setInput('');
    const history = messagesRef.current.filter(m => m.id !== 0).map(m => ({ role: m.role, content: m.text }));
    const userMsg: ChatMsg = { id: nextId.current++, role: 'user', text: question, viaVoice, at: Date.now() };
    setMessages(ms => [...ms, userMsg]);
    setPhase('thinking');
    setInspectId(null);
    setHighlightN(null);
    setLiveTrace({ question, startedAt: Date.now() });
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let reply: TutorReply | null = null;
    try {
      reply = await askEllieStream(question, history, ev => {
        if (token !== requestToken.current) return;
        setLiveTrace(t => {
          if (!t) return t;
          if (ev.type === 'safety') return { ...t, safety: { status: ev.status, ms: ev.ms } };
          if (ev.type === 'retrieval') return { ...t, retrieval: { mode: ev.mode, threshold: ev.threshold, candidates: ev.candidates, ms: ev.ms } };
          if (ev.type === 'generating') return { ...t, generating: { route: ev.route, model: ev.model } };
          return { ...t, route: ev.route };
        });
      }, controller.signal);
    } catch (e: any) {
      if (token === requestToken.current && e?.name !== 'AbortError') {
        const msg = e?.message || 'Ellie is offline right now.';
        setError(msg);
        setLiveTrace(t => (t ? { ...t, error: msg } : t));
      }
    }
    if (token !== requestToken.current) return; // interrupted while thinking
    busyRef.current = false;

    if (!reply) { setPhase('idle'); return; }
    setLiveTrace(t => (t ? { ...t, reply, route: reply!.route ?? t.route } : t));
    const botMsg: ChatMsg = { id: nextId.current++, role: 'assistant', text: reply.answer, reply, question, at: Date.now() };
    setMessages(ms => [...ms, botMsg]);
    setInspectId(botMsg.id);
    setHighlightN(null);

    if (voiceRef.current || talkRef.current) {
      setPhase('speaking');
      await voice.current.speak(reply.answer, voiceRef.current);
    }
    if (token !== requestToken.current) return; // interrupted while speaking
    setPhase(p => (p === 'speaking' || p === 'thinking' ? 'idle' : p));
    if (talkRef.current) setTimeout(() => { if (talkRef.current && token === requestToken.current) listen(); }, 300);
  };

  // ---------- push-to-talk: HOLD the mic (or Space) to talk / interrupt, RELEASE to send ----------

  const beginHold = () => {
    if (!micSupported || holdingRef.current) return;
    holdingRef.current = true;
    // Interrupt whatever Ellie is doing: stop her voice and drop the answer in progress.
    requestToken.current++;
    abortRef.current?.abort();
    busyRef.current = false;
    voice.current.stop();
    listenCtl.current?.abort();
    setError('');
    setInterim('');
    setPhase('listening');
    let gotFinal = false;
    holdCtl.current = startListening({
      onInterim: t => setInterim(t),
      onFinal: t => { gotFinal = true; setInterim(''); void send(t, true); },
      onError: m => setError(m),
      onEnd: () => {
        holdCtl.current = null;
        holdingRef.current = false;
        if (!gotFinal) { setInterim(''); setPhase(p => (p === 'listening' ? 'idle' : p)); }
      },
    }, { hold: true });
  };

  const endHold = () => {
    if (!holdingRef.current) return;
    holdCtl.current?.stop(); // delivers what was heard, then onEnd clears the hold
  };

  const toggleTalk = () => {
    if (talkMode) {
      setTalkMode(false);
      listenCtl.current?.abort();
      voice.current.stop();
      setPhase('idle');
      return;
    }
    if (!micSupported) { setError('Talk Mode needs the microphone in Chrome or Edge.'); return; }
    emptyListens.current = 0;
    setTalkMode(true);
    talkRef.current = true;
    if (phase === 'idle') listen();
  };

  // Space bar = hold to talk (when not typing in the text box).
  useEffect(() => {
    const typing = (e: KeyboardEvent) => ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName);
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e) || !micSupported) return;
      e.preventDefault();
      if (!e.repeat) beginHold();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e)) return;
      e.preventDefault();
      endHold();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  });

  const lastReply = [...messages].reverse().find(m => m.reply)?.reply;
  const pose = phase === 'listening' ? POSES.listening
    : phase === 'thinking' ? POSES.thinking
    : phase === 'speaking' ? POSES.speaking
    : lastReply?.mood === 'scared' ? POSES.scared
    : lastReply?.citations.length ? POSES.showing
    : POSES.idle;

  const muted = isDark ? 'text-text-secondary' : 'text-slate-500';
  const panel = isDark ? 'bg-black/30 border-white/10' : 'bg-white/70 border-black/10';

  // ---------- render ----------

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      {/* Header */}
      <div className="pb-3 border-b border-white/5 shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className={`font-headline text-sm font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
            🧭 ASK ELLIE · AI TUTOR
          </h3>
          <p className={`font-mono text-[10px] uppercase mt-0.5 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            Any tech question · cites AIQuest lessons when they match · talk or type
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowHistory(v => !v)} title={showHistory ? 'Hide chat history' : 'Show chat history'}
            className={`h-8 px-3 rounded-lg border font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 transition-colors ${showHistory ? 'border-primary/60 text-primary bg-primary/10' : `${panel} ${muted}`}`}>
            <History size={14} /> History{sessions.length ? ` (${sessions.length})` : ''}
          </button>
          <button onClick={newChat} title="Start a new chat"
            className={`h-8 px-3 rounded-lg border font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 ${panel} ${isDark ? 'text-white' : 'text-black'} hover:border-primary`}>
            <Plus size={14} /> New chat
          </button>
          <button
            onClick={() => { setVoiceOn(v => !v); if (voiceOn) voice.current.stop(); }}
            title={voiceOn ? 'Ellie speaks her answers' : 'Ellie is muted'}
            className={`h-8 px-3 rounded-lg border font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 transition-colors ${voiceOn ? 'border-cyber-cyan/60 text-cyber-cyan bg-cyber-cyan/10' : `${panel} ${muted}`}`}
          >
            {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />} {voiceOn ? 'Voice on' : 'Muted'}
          </button>
          <button
            onClick={toggleTalk}
            className={`h-8 px-3 rounded-lg border font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 transition-all ${talkMode ? 'bg-gradient-to-r from-rose-500 to-pink-500 border-rose-300 text-white shadow-[0_0_18px_rgba(244,63,94,0.55)]' : 'game-btn-primary'}`}
          >
            {talkMode ? <Square size={12} /> : <Radio size={14} />} {talkMode ? 'End talk mode' : 'Talk mode (live)'}
          </button>
        </div>
      </div>

      <div className={`flex-1 min-h-0 grid grid-cols-1 gap-4 mt-3 ${showHistory ? 'lg:grid-cols-[220px_minmax(0,1fr)_330px] 2xl:grid-cols-[250px_minmax(0,1fr)_380px]' : 'lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]'}`}>
        {/* Chat history */}
        {showHistory && (
          <aside className={`min-h-0 flex flex-col rounded-2xl border p-2 ${panel}`}>
            <div className="flex items-center justify-between px-1 pb-2">
              <span className={`font-headline text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-black'}`}>
                <History size={14} className="text-primary" /> Chats
              </span>
              <button onClick={() => setShowHistory(false)} title="Hide" className={`p-1 rounded hover:bg-white/10 ${muted}`}><PanelLeftClose size={14} /></button>
            </div>
            <button onClick={newChat}
              className="w-full h-9 rounded-xl game-btn-primary text-[10px] flex items-center justify-center gap-1.5 shrink-0">
              <Plus size={14} /> New chat
            </button>
            <div className="flex-1 min-h-0 overflow-y-auto mt-2 pr-0.5">
              {!sessions.length && (
                <p className={`text-[11px] px-2 py-3 ${muted}`}>Your chats with Ellie are saved here automatically. Ask your first question!</p>
              )}
              {sessions.map((s, i) => {
                const bucket = dayBucket(s.updatedAt);
                const showBucket = i === 0 || dayBucket(sessions[i - 1].updatedAt) !== bucket;
                const active = s.id === sessionId;
                const questions = s.messages.filter(m => m.role === 'user').length;
                return (
                  <div key={s.id}>
                    {showBucket && <p className={`font-mono text-[9px] uppercase tracking-wider px-2 pt-2 pb-1 ${muted}`}>{bucket}</p>}
                    <div className={`group flex items-start gap-2 rounded-xl px-2 py-1.5 cursor-pointer border transition-colors ${
                      active ? 'border-primary/50 bg-primary/15' : 'border-transparent hover:bg-white/5'}`}
                      onClick={() => openChat(s)}>
                      <MessageSquare size={13} className={`mt-0.5 shrink-0 ${active ? 'text-primary' : muted}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-[12px] leading-snug truncate ${isDark ? 'text-white' : 'text-black'}`}>{s.title}</p>
                        <p className={`font-mono text-[9px] ${muted}`}>
                          {new Date(s.updatedAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {questions} Q
                        </p>
                      </div>
                      <button onClick={e => { e.stopPropagation(); if (window.confirm('Delete this chat?')) removeChat(s.id); }}
                        title="Delete chat" className={`p-1 rounded opacity-0 group-hover:opacity-100 hover:text-rose-400 transition-opacity ${muted}`}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Conversation */}
        <div className="min-h-0 flex flex-col">
          <div className="flex items-start gap-3 mb-3 shrink-0">
            {/* Ellie + live state orb */}
            <div className="relative w-24 h-24 shrink-0">
              <motion.div
                className="absolute inset-0 rounded-full"
                animate={{
                  scale: phase === 'listening' ? [1, 1.15, 1] : phase === 'speaking' ? [1, 1.08, 1] : 1,
                  opacity: phase === 'idle' ? 0.35 : 0.85,
                }}
                transition={{ repeat: phase === 'idle' ? 0 : Infinity, duration: phase === 'listening' ? 1.1 : 0.6 }}
                style={{
                  background: phase === 'listening' ? 'radial-gradient(circle, rgba(244,63,94,0.55), transparent 70%)'
                    : phase === 'speaking' ? 'radial-gradient(circle, rgba(6,182,212,0.55), transparent 70%)'
                    : 'radial-gradient(circle, rgba(99,102,241,0.45), transparent 70%)',
                }}
              />
              <AnimatePresence mode="wait">
                <motion.img
                  key={pose}
                  src={encodeURI(pose)}
                  alt="Ellie"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]"
                />
              </AnimatePresence>
            </div>
            <div className={`flex-1 rounded-2xl border px-3 py-2 ${panel}`}>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${phase === 'listening' ? 'bg-rose-500 animate-pulse' : phase === 'thinking' ? 'bg-amber-400 animate-pulse' : phase === 'speaking' ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-500'}`} />
                <span className={isDark ? 'text-white' : 'text-black'}>
                  {phase === 'listening' ? (holdingRef.current ? 'Listening… release to send' : 'Listening… speak now') : phase === 'thinking' ? 'Searching my notes…' : phase === 'speaking' ? 'Ellie is speaking (hold the mic or Space to interrupt)' : talkMode ? 'Talk mode on' : 'Ready'}
                </span>
              </div>
              {phase === 'listening' ? (
                <div className="mt-1.5 flex items-center gap-2 min-h-[22px]">
                  <div className="flex items-end gap-0.5 h-4">
                    {[0, 1, 2, 3, 4].map(i => (
                      <motion.span key={i} className="w-1 bg-rose-400 rounded-full"
                        animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }}
                        transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
                    ))}
                  </div>
                  <span className={`text-sm italic ${interim ? (isDark ? 'text-white' : 'text-black') : muted}`}>{interim || '…'}</span>
                </div>
              ) : (
                <p className={`text-xs mt-1 ${muted}`}>
                  {micSupported ? 'Tip: hold the mic button (or Space) while you talk, then let go to send. Holding it also interrupts Ellie.' : 'Voice input works in Chrome or Edge. You can still type!'}
                </p>
              )}
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
            {messages.map(m => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  onClick={() => m.reply && setInspectId(m.id)}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed border ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-primary to-[#4f46e5] text-white border-[#818cf8]'
                      : `${panel} ${isDark ? 'text-white' : 'text-slate-900'} ${m.reply ? 'cursor-pointer' : ''} ${m.reply && phase !== 'thinking' && m.id === inspectedMsg?.id ? 'ring-1 ring-cyber-cyan/60' : ''}`
                  }`}
                >
                  {m.viaVoice && <span className="font-mono text-[9px] uppercase opacity-80 mr-1">🎙️</span>}
                  {renderWithCitations(m.text, n => { setInspectId(m.id); setHighlightN(n); })}
                  {m.reply && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button onClick={(e) => { e.stopPropagation(); setInspectId(m.id); setHighlightN(null); }}
                        className="font-mono text-[9px] px-1.5 py-0.5 rounded border border-primary/40 text-primary hover:bg-primary/10">
                        🧠 thinking
                      </button>
                      {m.reply.source === 'general' && (
                        <span title="No AIQuest lesson covered this, so Ellie used general tech knowledge"
                          className="font-mono text-[9px] px-1.5 py-0.5 rounded border border-amber-400/50 text-amber-300">
                          💡 GENERAL TECH KNOWLEDGE
                        </span>
                      )}
                      {m.reply.citations.map(c => (
                        <button key={c.n} onClick={(e) => { e.stopPropagation(); setInspectId(m.id); setHighlightN(c.n); }}
                          className="font-mono text-[9px] px-1.5 py-0.5 rounded border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/10">
                          [{c.n}] {c.title.replace(/^Concept: /, '').slice(0, 40)}
                        </button>
                      ))}
                      <button onClick={(e) => { e.stopPropagation(); setPhase('speaking'); void voice.current.speak(m.text, voiceOn).then(() => setPhase('idle')); }}
                        title="Hear it again" className={`p-1 rounded hover:bg-white/10 ${muted}`}><RotateCcw size={12} /></button>
                    </div>
                  )}
                  {m.reply?.followUp && (
                    <button onClick={(e) => { e.stopPropagation(); void send(m.reply!.followUp!); }}
                      className="mt-2 block text-left text-xs px-2.5 py-1 rounded-full border border-primary/50 text-primary hover:bg-primary/10">
                      ➜ {m.reply.followUp}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
            {phase === 'thinking' && (
              <div className={`text-xs font-mono ${muted} flex items-center gap-2`}>
                <span className="animate-spin">◌</span> Ellie is thinking… watch the steps on the right →
              </div>
            )}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {STARTERS.map(s => (
                  <button key={s} onClick={() => void send(s)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${isDark ? 'border-white/15 text-white hover:border-cyber-cyan hover:text-cyber-cyan' : 'border-black/15 text-black hover:border-primary hover:text-primary'}`}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && <div className="mt-2 text-xs text-amber-400 font-mono">{error}</div>}

          {/* Input bar */}
          <form className="mt-3 flex items-center gap-2 shrink-0" onSubmit={e => { e.preventDefault(); void send(input); }}>
            <button type="button" disabled={!micSupported}
              onPointerDown={e => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); beginHold(); }}
              onPointerUp={endHold}
              onPointerCancel={endHold}
              onContextMenu={e => e.preventDefault()}
              title="Hold to talk, release to send (or hold Space)"
              style={{ touchAction: 'none' }}
              className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all shrink-0 disabled:opacity-40 ${
                phase === 'listening' ? 'bg-rose-500 border-rose-300 text-white shadow-[0_0_18px_rgba(244,63,94,0.6)] animate-pulse'
                  : 'bg-gradient-to-br from-primary to-[#4f46e5] border-[#818cf8] text-white hover:shadow-[0_0_15px_rgba(99,102,241,0.6)]'}`}>
              <Mic size={18} />
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              maxLength={400}
              placeholder={phase === 'listening' ? 'Listening…' : 'Ask Ellie any tech question…'}
              className={`flex-1 h-11 rounded-xl px-4 text-sm border outline-none focus:ring-2 focus:ring-primary/60 ${isDark ? 'bg-black/40 border-white/10 text-white placeholder:text-white/30' : 'bg-white border-black/10 text-black'}`}
            />
            <button type="submit" disabled={!input.trim() || phase === 'thinking'}
              className="h-11 px-4 rounded-xl game-btn-primary flex items-center gap-1.5 text-xs disabled:opacity-40">
              <Send size={14} /> Ask
            </button>
          </form>
        </div>

        {/* Ellie's thinking */}
        <aside className={`min-h-0 flex flex-col rounded-2xl border p-3 ${panel}`}>
          <EllieThinkingPanel
            trace={panelTrace}
            isDark={isDark}
            live={phase === 'thinking'}
            highlightN={highlightN}
            onCite={n => setHighlightN(h => (h === n ? null : n))}
          />
        </aside>
      </div>
    </div>
  );
}

function renderWithCitations(text: string, onCite: (n: number) => void) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((p, i) => {
    const m = /^\[(\d+)\]$/.exec(p);
    if (!m) return <span key={i}>{p}</span>;
    return (
      <button key={i} onClick={(e) => { e.stopPropagation(); onCite(+m[1]); }}
        className="mx-0.5 align-super text-[9px] font-mono font-bold text-cyber-cyan hover:underline">
        [{m[1]}]
      </button>
    );
  });
}
