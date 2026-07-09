import { useState, useEffect, useCallback } from 'react';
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

export default function WaitlistPage() {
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

  const handleSubmit = async (e: React.FormEvent) => {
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
      <AnimatePresence>
        {confirmed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 flex items-center gap-2 justify-center text-sm font-medium text-secondary bg-secondary/10 border border-secondary/30 rounded-full py-2.5 px-4 max-w-md mx-auto"
          >
            <Check className="w-4 h-4" /> You're confirmed — see you at liftoff! 🚀
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-2 gap-10 items-center">
        {/* Left: copy + form */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-primary text-xs font-mono uppercase tracking-widest mb-5"
          >
            <Sparkles className="w-3.5 h-3.5" /> Early Access · Waitlist Open
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-4xl sm:text-5xl font-extrabold leading-tight"
          >
            Build the future of{' '}
            <span className="bg-gradient-to-r from-primary via-cyber-cyan to-secondary bg-clip-text text-transparent">
              AI learning
            </span>
            .<br /> Join the waitlist.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-4 text-text-secondary text-base max-w-md"
          >
            AIQuest turns kids and teens (ages 10–17) into real AI builders — visually
            architecting chatbots, agents, and RAG apps. Be first through the portal.
          </motion.p>

          <div className="mt-6 flex items-center gap-3 text-sm">
            <div className="flex -space-x-2">
              {AVATARS.map((a) => (
                <img
                  key={a}
                  src={asset(`2dassets/${a}`)}
                  alt=""
                  className="w-8 h-8 rounded-full border-2 border-dark-surface"
                />
              ))}
            </div>
            <span className="text-text-secondary">
              {count === null ? (
                <span className="font-mono animate-pulse">… explorers waiting</span>
              ) : (
                <>
                  <span className="font-mono text-text-primary font-bold">
                    {count.toLocaleString()}
                  </span>{' '}
                  explorers already waiting
                </>
              )}
            </span>
          </div>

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
                className="game-card mt-8 p-6 sm:p-7 w-full max-w-md"
                noValidate
              >
                <Field icon={<User className="w-4 h-4" />} label="Name" error={errors.name}>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    placeholder="Ada Lovelace"
                    className={inputCls(errors.name)}
                  />
                </Field>

                <Field icon={<Mail className="w-4 h-4" />} label="Email" error={errors.email}>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="you@galaxy.ai"
                    className={inputCls(errors.email)}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field icon={<Globe className="w-4 h-4" />} label="Country" error={errors.country}>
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

                  <Field icon={<Cake className="w-4 h-4" />} label="Age" error={errors.age}>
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
                  <p className="mt-3 text-sm text-error font-medium">{serverError}</p>
                )}

                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="game-btn-primary w-full mt-5 py-3.5 rounded-full text-sm flex items-center justify-center gap-2"
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Joining…
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4" /> Claim my spot
                    </>
                  )}
                </button>

                <p className="mt-3 text-xs text-text-secondary text-center">
                  No spam. One launch email, that's it. 🚀
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Right: guide character + worlds */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative hidden lg:block"
        >
          <div className="game-card p-8 text-center">
            <img
              src={asset('guider/guider pose 1-simple first.png')}
              alt="Ellie, your AI guide"
              className="w-56 mx-auto floaty drop-shadow-[0_0_30px_rgba(99,102,241,0.35)]"
            />
            <p className="mt-4 font-mono text-sm text-text-secondary">
              “Hey! I'm Ellie — I'll be your guide when you land. Save a spot?”
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {WORLDS.map((w) => (
                <span
                  key={w}
                  className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border border-border-color text-text-secondary"
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Marquee */}
      <div className="mt-14 relative overflow-hidden border-y border-border-color py-3">
        <div className="animate-marquee gap-10 whitespace-nowrap text-text-secondary font-mono uppercase tracking-widest text-sm">
          {[...WORLDS, ...WORLDS].map((w, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="text-primary">◆</span> {w}
            </span>
          ))}
        </div>
      </div>

      <footer className="mt-10 text-center text-xs text-text-secondary">
        <p>Part of the AIQuest universe · A gamified way to learn real AI.</p>
      </footer>
    </main>
  );
}

function inputCls(error?: string) {
  return [
    'w-full rounded-xl px-3 py-2.5 bg-dark-surface/70 border text-sm text-text-primary outline-none transition',
    'focus:ring-2 focus:ring-primary/60',
    error ? 'border-error' : 'border-border-color',
  ].join(' ');
}

function Field({
  icon,
  label,
  error,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block mt-4">
      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
        {icon} {label}
      </span>
      {children}
      {error && <span className="block mt-1 text-xs text-error">{error}</span>}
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
      className="game-card mt-8 p-7 w-full max-w-md text-center relative overflow-hidden"
    >
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="success-burst w-40 h-40 rounded-full bg-primary/30 blur-2xl" />
      </div>
      <div className="relative">
        <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-primary to-cyber-cyan grid place-items-center shadow-[0_0_30px_rgba(99,102,241,0.5)]">
          <Check className="w-8 h-8 text-white" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold">You're in, {name}! 🚀</h2>
        <p className="mt-2 text-text-secondary">
          {position ? (
            <>
              You're <span className="text-primary font-bold font-mono">#{position}</span> in line.
            </>
          ) : (
            <>You've secured your spot on the waitlist.</>
          )}
        </p>
        <p className="mt-3 text-sm text-text-secondary">
          We sent a confirmation to your inbox. Watch for liftoff. 🛰️
        </p>
        <button onClick={onReset} className="game-btn-secondary mt-5 px-5 py-2.5 rounded-full text-xs">
          Add another explorer
        </button>
      </div>
    </motion.div>
  );
}
