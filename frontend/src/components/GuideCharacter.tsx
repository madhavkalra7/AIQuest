import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import './GameGuide.css';
import { synthAudio } from '../utils/synthAudio';
import { speak, stopVoice, isVoiceMuted, setVoiceMuted } from '../utils/voice';

export type GuidePose = 'first' | 'telling' | 'thinking' | 'showing' | 'wave' | 'cheer' | 'scared';

export interface GuideStep {
  text: string;
  pose?: GuidePose;
  /** CSS selector of the element to spotlight for this step (optional). */
  spotlight?: string;
  /** Force the character to a fixed spot instead of near the spotlight. */
  place?: 'center' | 'left' | 'right';
  /** Run a side-effect when this step becomes active (e.g. open a panel). */
  action?: () => void;
}

interface GuideCharacterProps {
  steps: GuideStep[];
  /** Called when the tour is finished or skipped. */
  onFinish?: () => void;
  /** Storage key — when set, the tour only auto-plays once per user/device. */
  storageKey?: string;
  /** Small heading shown above the character name bubble. */
  name?: string;
  /** If false, the guide doesn't mount at all. */
  active?: boolean;
}

const POSE_SRC: Record<GuidePose, string> = {
  first: '/guider/guider pose 1-simple first.png',
  telling: '/guider/guider pose 2-telling.png',
  thinking: '/guider/guider pose 3-thinking.png',
  showing: '/guider/guider pose 4-showing.png',
  wave: '/guider/pose-wave.png',
  cheer: '/guider/pose-cheer.png',
  scared: '/guider/pose-scared.png',
};

/** Map a game DialogueStep mood to a guide pose. */
export function moodToPose(mood: string): GuidePose {
  switch (mood) {
    case 'thinking':
    case 'error': return 'thinking';
    case 'active': return 'showing';
    case 'explaining': return 'telling';
    case 'celebrating': return 'cheer';
    case 'happy': return 'wave';
    case 'neutral':
    default: return 'first';
  }
}

type Rect = { top: number; left: number; width: number; height: number };

// A friendly explorer guide who slides in (Clash-of-Clans style), speaks in a
// square wooden bubble, and can spotlight any element on the page step-by-step.
export default function GuideCharacter({ steps, onFinish, storageKey, name = 'Explorer Ellie', active = true }: GuideCharacterProps) {
  const seen = useMemo(() => (storageKey ? localStorage.getItem(storageKey) === '1' : false), [storageKey]);
  const [open, setOpen] = useState(active && !seen && steps.length > 0);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [rect, setRect] = useState<Rect | null>(null);
  const [charW, setCharW] = useState(220);
  const [muted, setMuted] = useState(isVoiceMuted());
  const step = steps[i];
  const typingRef = useRef<number | null>(null);
  const charRef = useRef<HTMLDivElement>(null);

  // run a step's side-effect (e.g. open the missions panel) when it activates
  useEffect(() => {
    if (open && step?.action) step.action();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, open]);

  // measure the rendered character width so we can place her beside the target
  useEffect(() => {
    if (charRef.current) setCharW(charRef.current.offsetWidth);
  }, [i, open]);

  // measure + track the spotlight target
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      if (!step?.spotlight) { setRect(null); return; }
      const el = document.querySelector(step.spotlight) as HTMLElement | null;
      if (!el) { setRect(null); return; }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    measure();
    const id = window.setInterval(measure, 400); // follow layout/animations
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => { clearInterval(id); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [open, step]);

  // Speak the line + reveal captions. If the neural voice file loads, the
  // typewriter is paced to finish exactly with the audio, so text and voice move
  // together. Otherwise (muted / file missing) it falls back to a steady speed.
  useEffect(() => {
    if (!open || !step) return;
    setTyped('');
    if (typingRef.current) clearInterval(typingRef.current);

    const startTyping = (perChar: number) => {
      let n = 0;
      typingRef.current = window.setInterval(() => {
        n++;
        setTyped(step.text.slice(0, n));
        if (n >= step.text.length && typingRef.current) { clearInterval(typingRef.current); typingRef.current = null; }
      }, perChar);
    };

    const audio = speak(step.text, (a) => {
      // sync the reveal to the actual clip length (leave a small tail so text
      // never lags behind the last spoken words)
      const ms = Math.max(300, a.duration * 1000 - 250);
      if (typingRef.current) clearInterval(typingRef.current);
      startTyping(Math.max(12, ms / step.text.length));
    });
    // start immediately at a default cadence; the loadedmetadata callback retunes it
    startTyping(audio ? 34 : 20);

    return () => { if (typingRef.current) clearInterval(typingRef.current); stopVoice(); };
  }, [i, open, step]);

  if (!open || !step) return null;

  const pose = step.pose || 'telling';

  const finish = () => {
    if (typingRef.current) clearInterval(typingRef.current);
    stopVoice();
    if (storageKey) localStorage.setItem(storageKey, '1');
    setOpen(false);
    onFinish?.();
  };
  const next = () => {
    synthAudio.playClick();
    if (typed.length < step.text.length) { setTyped(step.text); if (typingRef.current) { clearInterval(typingRef.current); typingRef.current = null; } return; }
    if (i < steps.length - 1) setI(i + 1); else finish();
  };
  const prev = () => { synthAudio.playClick(); if (i > 0) setI(i - 1); };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    setVoiceMuted(m);
    if (m) stopVoice();
    else speak(step.text); // hear the current line right away when unmuting
  };

  // ---- placement: stand JUST OUTSIDE the spotlighted target and FACE it ----
  // She gestures toward her right by default; flipping makes her gesture left.
  // Stand on the side of the target with more room, beside (not over) its border.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const GAP = 8;                      // small gap so she sits outside the border
  const OFF = Math.round(charW * 0.32); // how far she may hang off a screen edge
  let anchorLeft = 24;
  let flip = false;
  let placeCenter = false;

  if (step.place === 'center' || (!rect && !step.place)) {
    placeCenter = true;
  } else if (step.place === 'left') {
    anchorLeft = 24; flip = false;
  } else if (step.place === 'right') {
    anchorLeft = vw - charW - 24; flip = true;
  } else if (rect) {
    const roomLeft = rect.left;
    const roomRight = vw - (rect.left + rect.width);
    if (roomLeft >= roomRight) {
      // stand to the LEFT of the target (outside its border) and point right at it
      anchorLeft = Math.max(-OFF, rect.left - charW - GAP);
      flip = false;
    } else {
      // stand to the RIGHT of the target (outside its border) and flip to point left
      anchorLeft = Math.min(vw - charW + OFF, rect.left + rect.width + GAP);
      flip = true;
    }
  }

  const charLeft = placeCenter ? Math.round(vw / 2 - charW / 2) : Math.round(anchorLeft);
  // keep the bubble on-screen relative to the character
  const bubbleW = Math.min(360, vw - 24);
  const bubbleLeft = Math.max(12, Math.min(vw - bubbleW - 12, charLeft + charW / 2 - bubbleW / 2));

  return (
    <div className="fixed inset-0 z-[100]" style={{ pointerEvents: 'auto' }}>
      {/* ===== dim + spotlight cutout ===== */}
      <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none' }}>
        <defs>
          <mask id="guide-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && (
              <motion.rect
                initial={false}
                animate={{ x: rect.left - 10, y: rect.top - 10, width: rect.width + 20, height: rect.height + 20 }}
                transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                rx="16" fill="black"
              />
            )}
          </mask>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="rgba(4,10,18,0.72)" mask="url(#guide-mask)" />
      </svg>

      {/* glowing ring around the spotlight */}
      {rect && (
        <motion.div
          initial={false}
          animate={{ top: rect.top - 10, left: rect.left - 10, width: rect.width + 20, height: rect.height + 20 }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
          className="absolute rounded-2xl pointer-events-none"
          style={{ boxShadow: '0 0 0 3px #ffd54a, 0 0 26px 6px rgba(255,213,74,0.55)' }}
        >
          <motion.div className="absolute inset-0 rounded-2xl" style={{ boxShadow: '0 0 0 2px rgba(255,213,74,0.6)' }}
            animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }} />
        </motion.div>
      )}

      {/* top-right controls: mute toggle + skip */}
      <div className="absolute top-4 right-5 z-[102] flex items-center gap-2">
        <button onClick={toggleMute} title={muted ? 'Turn voice on' : 'Turn voice off'}
          className="font-headline text-[13px] w-9 h-9 flex items-center justify-center rounded-lg border text-white/85 hover:text-white"
          style={{ borderColor: 'rgba(255,255,255,0.25)', background: 'rgba(0,0,0,0.35)' }}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button onClick={finish}
          className="font-headline text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-lg border text-white/80 hover:text-white"
          style={{ borderColor: 'rgba(255,255,255,0.25)', background: 'rgba(0,0,0,0.35)' }}>
          Skip tour ✕
        </button>
      </div>

      {/* click-catcher (advance on click of dim area) */}
      <div className="absolute inset-0" onClick={next} />

      {/* ===== character ===== */}
      <motion.div
        ref={charRef}
        className="absolute bottom-0 z-[101] pointer-events-none"
        animate={{ left: charLeft }}
        transition={{ type: 'spring', stiffness: 210, damping: 26 }}
        style={{ left: charLeft }}
      >
        <div style={{ transform: flip ? 'scaleX(-1)' : 'none', transformOrigin: 'bottom center' }}>
          <AnimatePresence mode="popLayout">
            <motion.img
              key={pose}
              src={POSE_SRC[pose]}
              alt="guide"
              initial={{ y: 220, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 16 }}
              className="select-none"
              style={{ height: 'clamp(300px, 46vh, 460px)', filter: 'drop-shadow(0 12px 22px rgba(0,0,0,0.55))' }}
            />
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ===== speech bubble ===== */}
      <motion.div
        key={`bubble-${i}`}
        initial={{ y: 24, opacity: 0, scale: 0.94 }}
        animate={{ y: 0, opacity: 1, scale: 1, left: bubbleLeft }}
        transition={{ type: 'spring', stiffness: 180, damping: 18, delay: 0.1 }}
        className="absolute z-[102]"
        style={{ left: bubbleLeft, bottom: 'clamp(300px, 46vh, 460px)', width: bubbleW }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative rounded-2xl p-4 pb-3"
          style={{ background: 'linear-gradient(180deg,#fff7e6,#ffe9bf)', border: '3px solid #b5722b', boxShadow: '0 10px 30px rgba(0,0,0,0.4), inset 0 0 0 2px #ffd89a' }}>
          {/* corner close (X) */}
          <button onClick={finish} title="Close guide"
            className="absolute -top-3 -right-3 w-7 h-7 rounded-full flex items-center justify-center font-black text-sm"
            style={{ background: '#b5722b', color: '#fff3d6', boxShadow: '0 2px 0 #7c4d18', border: '2px solid #ffe9bf' }}>
            ✕
          </button>
          {/* name plate */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg mb-2 font-headline text-[10px] font-black uppercase tracking-widest"
            style={{ background: '#b5722b', color: '#fff3d6' }}>
            🧭 {name}
          </div>
          <p className="font-body text-[14px] leading-relaxed" style={{ color: '#4a2f12', minHeight: 60 }}>
            {typed}<span className="inline-block w-1.5 h-4 align-middle ml-0.5" style={{ background: typed.length < step.text.length ? '#b5722b' : 'transparent' }} />
          </p>

          {/* controls */}
          <div className="flex items-center justify-between mt-2 pt-2" style={{ borderTop: '2px dashed rgba(181,114,43,0.35)' }}>
            <div className="flex items-center gap-1">
              {steps.map((_, k) => (
                <span key={k} className="w-1.5 h-1.5 rounded-full" style={{ background: k === i ? '#b5722b' : 'rgba(181,114,43,0.35)' }} />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {i > 0 && (
                <button onClick={prev} className="font-headline text-[10px] uppercase tracking-widest px-3 py-1.5 rounded-lg" style={{ color: '#8a5a20', background: 'rgba(181,114,43,0.12)' }}>‹ Back</button>
              )}
              <button onClick={next} className="font-headline text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-lg"
                style={{ background: 'linear-gradient(90deg,#e79a2b,#c9741d)', color: '#fff7e6', boxShadow: '0 3px 0 #8a5a20' }}>
                {i < steps.length - 1 ? 'Next »' : 'Got it! ✓'}
              </button>
            </div>
          </div>

          {/* tail pointing down toward the character */}
          <div className="absolute -bottom-3" style={{ left: Math.max(16, Math.min(bubbleW - 40, charLeft + charW / 2 - bubbleLeft - 12)) }}>
            <div style={{ width: 0, height: 0, borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '14px solid #b5722b' }} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Convenience wrapper for the 3 game engines: narrates a quest's mentorScript
 * (mood-tagged) through Explorer Ellie the first time that quest is opened.
 */
export function GameGuide({ questId, script, name }: { questId: string; script: { text: string; mood: string }[]; name?: string }) {
  const [replay, setReplay] = useState(0);
  const [guideOpen, setGuideOpen] = useState(() => localStorage.getItem(`aiquest_guide_${questId}`) !== '1');
  const steps = useMemo<GuideStep[]>(() => script.map((s) => ({ text: s.text, pose: moodToPose(s.mood) })), [script]);

  // The Creator Portal has its own cinematic guide and must not get this control.
  if (/^w6(?:-|$)/.test(questId) || steps.length === 0) return null;

  return <>
    <button type="button" className="game-guide-replay" aria-label="Replay game guide" aria-expanded={guideOpen} title="Ask Ellie to explain this game again" onClick={() => {
      synthAudio.playClick();
      setGuideOpen(true);
      setReplay(value => value + 1);
    }}>
      <span className="game-guide-face"><img src={POSE_SRC.first} alt="" draggable={false} /></span>
      <span className="game-guide-help" aria-hidden="true">?</span>
      <span className="game-guide-tooltip" aria-hidden="true">Replay game guide</span>
    </button>
    {createPortal(<GuideCharacter key={`${questId}:${replay}`} steps={steps} storageKey={replay === 0 ? `aiquest_guide_${questId}` : undefined} name={name} onFinish={() => setGuideOpen(false)} />, document.body)}
  </>;
}
