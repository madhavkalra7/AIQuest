import { useState, useEffect, useCallback } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Rocket,
  Check,
  Mail,
  Globe,
  User,
  Cake,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { waitlistApi } from '../lib/api';
import { asset } from '../lib/asset';

interface FormState {
  name: string;
  email: string;
  country: string;
  age: string;
}

const EMPTY: FormState = { name: '', email: '', country: '', age: '' };

const WORLDS = [
  'Prompt Village',
  'Logic Forest',
  'Code Canyon',
  'Agent City',
  'Model Mountain',
  'AI Galaxy',
];

const COUNTRIES = [
  'United States', 'United Kingdom', 'Canada', 'Australia', 'India', 'Germany',
  'France', 'Spain', 'Italy', 'Netherlands', 'Sweden', 'Norway', 'Denmark',
  'Finland', 'Ireland', 'Singapore', 'Japan', 'South Korea', 'Brazil', 'Mexico',
  'Argentina', 'South Africa', 'Nigeria', 'Kenya', 'Egypt', 'United Arab Emirates',
  'Saudi Arabia', 'Turkey', 'Poland', 'Portugal', 'Belgium', 'Switzerland',
  'Austria', 'New Zealand', 'Indonesia', 'Philippines', 'Pakistan', 'Bangladesh',
  'Other',
];

const AVATARS = [
  'avatar_core_bot.png',
  'avatar_neural_shield.png',
  'avatar_quantum_booster.png',
  'avatar_stealth_drone.png',
];

const WORLD_IMAGES: Record<string, string> = {
  'Prompt Village': 'world-prompt-village.png',
  'Logic Forest': 'world-logic-forest.png',
  'Code Canyon': 'world-code-canyon.png',
  'Agent City': 'world-agent-city.png',
  'Model Mountain': 'world-model-mountain.png',
  'AI Galaxy': 'world-ai-galaxy.png',
};

export default function WaitlistPage() {
  const location = useLocation();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [serverError, setServerError] = useState('');
  const [position, setPosition] = useState<number | null>(null);
  const [joinedName, setJoinedName] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('confirmed') === '1') setConfirmed(true);
  }, []);

  useEffect(() => {
    if (location.hash === '#signup-form') {
      setTimeout(() => {
        const el = document.getElementById('signup-form');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [location.hash]);

  const loadCount = useCallback(async () => {
    try {
      const res = await waitlistApi.count();
      setCount(res.count);
    } catch {
      /* non-blocking */
    }
  }, []);

  useEffect(() => {
    loadCount();
  }, [loadCount]);

  const update = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = 'Tell us your name.';
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'That email looks off.';
    if (!form.country) next.country = 'Pick your country.';
    const ageNum = Number(form.age);
    if (!form.age) next.age = 'How old are you?';
    else if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) next.age = 'Enter a valid age (1–120).';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;
    if (!validate()) return;
    setStatus('loading');
    setServerError('');
    try {
      const res = await waitlistApi.join({
        name: form.name.trim(),
        email: form.email.trim(),
        country: form.country,
        age: Number(form.age),
      });
      setPosition(res.position);
      setJoinedName(form.name.trim().split(' ')[0] || 'explorer');
      setStatus('success');
      loadCount();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setStatus('error');
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setStatus('idle');
    setPosition(null);
    setServerError('');
  };

  return (
    <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-10">
      {/* On-brand pixel decor */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <img src={asset('2dassets/cloud-large.png')} alt="" className="absolute -top-2 right-0 w-44 sm:w-56 opacity-60" />
        <img src={asset('2dassets/portal-magic.png')} alt="" className="absolute bottom-24 right-2 w-14 opacity-40" />
      </div>
      <AnimatePresence>
        {confirmed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 flex items-center gap-2 justify-center text-sm font-bold text-[#10b981] bg-[#10b981]/10 border-2 border-[#10b981]/40 rounded-full py-2.5 px-4 max-w-md mx-auto shadow-sm"
          >
            <Check className="w-4 h-4" /> You're confirmed — see you at liftoff! 🚀
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECTION 1: Grand Hero Fold */}
      <div className="grid lg:grid-cols-12 gap-8 items-center min-h-[60vh] py-4 sm:py-6">
        {/* Left column: large hero explanation */}
        <div className="lg:col-span-7 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-[#3c2f1f] bg-[#e8d0a7] text-[#3c2f1f] text-xs font-mono uppercase tracking-widest font-bold shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#563c6d]" /> Early Access · Waitlist Open
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-3xl sm:text-4xl md:text-5xl font-serif font-extrabold leading-tight text-[#2b1e0a]"
          >
            Build the future of{' '}
            <span className="text-[#563c6d]">
              AI learning
            </span>
            .<br /> Join the waitlist.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="text-sm sm:text-base md:text-lg text-[#4a3a25] leading-relaxed max-w-xl font-medium"
          >
            AIQuest turns kids and teens (ages 10–17) into real AI builders — visually
            architecting chatbots, agents, and RAG apps. Be first through the portal.
          </motion.p>

          <div className="flex items-center gap-3 text-sm sm:text-base text-[#4a3a25] font-semibold pt-1">
            <div className="flex -space-x-2">
              {AVATARS.map((a) => (
                <img
                  key={a}
                  src={asset(`2dassets/${a}`)}
                  alt=""
                  className="w-8 h-8 rounded-full border-2 border-[#3c2f1f]"
                />
              ))}
            </div>
            <span>
              {count === null ? (
                <span className="font-mono animate-pulse">… explorers waiting</span>
              ) : (
                <>
                  <span className="font-mono text-[#2b1e0a] font-bold">
                    {count.toLocaleString()}
                  </span>{' '}
                  explorers already waiting
                </>
              )}
            </span>
          </div>

          <div className="pt-3">
            <button
              onClick={() => document.getElementById('signup-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="scroll-banner-btn px-6 py-2.5 text-xs sm:text-sm tracking-widest uppercase font-bold relative cursor-pointer"
            >
              <div className="scroll-roller-left"></div>
              <span>Secure Your Spot ⬇️</span>
              <div className="scroll-roller-right"></div>
            </button>
          </div>
        </div>

        {/* Right column: massive Ellie guide character */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="lg:col-span-5 flex flex-col items-center justify-center text-center"
        >
          <img
            src={asset('guider/guider pose 1-simple first.png')}
            alt="Ellie, your AI guide"
            className="w-52 sm:w-60 md:w-[280px] mx-auto floaty drop-shadow-[0_10px_50px_rgba(90,60,30,0.25)]"
          />
          <p className="mt-3 font-serif text-xs sm:text-sm text-[#2b1e0a] font-bold italic bg-[#e8d0a7]/75 border border-[#3c2f1f]/35 rounded-xl px-4 py-2 shadow-md max-w-xs">
            “Hey! I'm Ellie — I'll be your guide when you land. Save a spot?”
          </p>
        </motion.div>
      </div>

      {/* Separator Marquee */}
      <div className="relative overflow-hidden border-y-2 border-[#3c2f1f] py-3 my-10">
        <div className="animate-marquee gap-10 whitespace-nowrap text-[#4a3a25] font-serif uppercase tracking-widest text-sm font-bold">
          {[...WORLDS, ...WORLDS].map((w, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="text-[#563c6d]">◆</span> {w}
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 2: Form Section */}
      <div id="signup-form" className="py-16 sm:py-24 border-t-2 border-dashed border-[#3c2f1f]/20 flex flex-col items-center justify-center">
        <motion.h2
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-serif font-extrabold text-3xl sm:text-4xl text-[#2b1e0a] text-center mb-8"
        >
          🎖️ Claim Your Early Access Spot
        </motion.h2>

        <AnimatePresence mode="wait">
          {status === 'success' ? (
            <SuccessPanel name={joinedName} position={position} onReset={reset} />
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="parchment-form-card p-6 sm:p-8 w-full max-w-lg"
              noValidate
            >
              <Field icon={<User className="w-4 h-4 text-[#3c2f1f]" />} label="Name" error={errors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="Ada Lovelace"
                  className={inputCls(errors.name)}
                />
              </Field>

              <Field icon={<Mail className="w-4 h-4 text-[#3c2f1f]" />} label="Email" error={errors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="you@galaxy.ai"
                  className={inputCls(errors.email)}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field icon={<Globe className="w-4 h-4 text-[#3c2f1f]" />} label="Country" error={errors.country}>
                  <select
                    value={form.country}
                    onChange={(e) => update('country', e.target.value)}
                    className={inputCls(errors.country)}
                  >
                    <option value="">Select…</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field icon={<Cake className="w-4 h-4 text-[#3c2f1f]" />} label="Age" error={errors.age}>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={form.age}
                    onChange={(e) => update('age', e.target.value)}
                    placeholder="13"
                    className={inputCls(errors.age)}
                  />
                </Field>
              </div>

              {status === 'error' && serverError && (
                <p className="mt-3 text-sm text-red-600 font-bold">{serverError}</p>
              )}

              <button
                type="submit"
                disabled={status === 'loading'}
                className="scroll-banner-btn w-full mt-8 py-4 text-sm sm:text-base tracking-widest uppercase font-bold cursor-pointer relative"
              >
                <div className="scroll-roller-left"></div>
                {status === 'loading' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin inline-block mr-2" /> Joining…
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 inline-block mr-2" /> Claim my spot
                  </>
                )}
                <div className="scroll-roller-right"></div>
              </button>

              <p className="mt-4 text-xs text-[#5a4835] text-center font-medium">
                No spam. One launch email, that's it. 🚀
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* World preview strip */}
      <div className="mt-14 grid grid-cols-3 sm:grid-cols-6 gap-3">
        {WORLDS.map((w) => (
          <Link key={w} to="/about" className="parchment-world-card p-3 text-center no-underline transition">
            <img src={asset(`2dassets/${WORLD_IMAGES[w]}`)} alt={w} className="w-12 h-12 mx-auto object-contain" />
            <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#3c2f1f] font-serif">{w}</p>
          </Link>
        ))}
      </div>

      {/* Marquee */}
      <div className="mt-14 relative overflow-hidden border-y-2 border-[#3c2f1f] py-3">
        <div className="animate-marquee gap-10 whitespace-nowrap text-[#4a3a25] font-serif uppercase tracking-widest text-sm font-bold">
          {[...WORLDS, ...WORLDS].map((w, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="text-[#563c6d]">◆</span> {w}
            </span>
          ))}
        </div>
      </div>

      <footer className="mt-10 text-center text-xs text-[#4a3a25] font-semibold">
        <p>Part of the AIQuest universe · A gamified way to learn real AI.</p>
      </footer>
    </main>
  );
}

function inputCls(error?: string) {
  return [
    'w-full rounded-xl px-3 py-2.5 bg-[#fffbf2] border-2 text-sm text-[#3c2f1f] placeholder-[#8c7b6d] outline-none transition font-medium',
    'focus:border-[#563c6d] focus:ring-2 focus:ring-[#563c6d]/25',
    error ? 'border-red-600' : 'border-[#3c2f1f]',
  ].join(' ');
}

function Field({
  icon,
  label,
  error,
  children,
}: {
  icon: ReactNode;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block mt-4">
      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3c2f1f] mb-1.5 font-serif">
        {icon} {label}
      </span>
      {children}
      {error && <span className="block mt-1 text-xs text-red-600 font-bold">{error}</span>}
    </label>
  );
}

function SuccessPanel({
  name,
  position,
  onReset,
}: {
  name: string;
  position: number | null;
  onReset: () => void;
}) {
  return (
    <motion.div
      key="success"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      className="parchment-form-card mt-8 p-7 w-full max-w-md text-center relative overflow-hidden"
    >
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="success-burst w-40 h-40 rounded-full bg-[#563c6d]/20 blur-2xl" />
      </div>
      <div className="relative">
        <div className="mx-auto w-16 h-16 rounded-full bg-[#563c6d] grid place-items-center shadow-[0_0_20px_rgba(86,60,109,0.4)]">
          <Check className="w-8 h-8 text-[#fffde6]" />
        </div>
        <h2 className="mt-4 text-2xl font-serif font-extrabold text-[#2b1e0a]">You're in, {name}! 🚀</h2>
        <p className="mt-2 text-[#4a3a25] font-semibold">
          {position ? (
            <>
              You're <span className="text-[#563c6d] font-bold font-mono">#{position}</span> in line.
            </>
          ) : (
            <>You've secured your spot on the waitlist.</>
          )}
        </p>
        <p className="mt-3 text-sm text-[#4a3a25] font-medium">
          We sent a confirmation to your inbox. Watch for liftoff. 🛰️
        </p>
        
        <button
          onClick={onReset}
          className="scroll-banner-btn mt-6 px-6 py-2.5 text-xs tracking-widest uppercase font-bold relative"
        >
          <div className="scroll-roller-left"></div>
          <span>Add another explorer</span>
          <div className="scroll-roller-right"></div>
        </button>
      </div>
    </motion.div>
  );
}
