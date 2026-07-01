import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSignUp } from '@clerk/clerk-react';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import RobotCompanion from '../components/RobotCompanion';

interface SignupPageProps {
  onNavigate?: (page: string) => void;
  onSignupSuccess?: (username: string, role: string, avatar: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function SignupPage({ onNavigate, onSignupSuccess, isDark = true, onToggleTheme }: SignupPageProps) {
  const navigate = useNavigate();
  const { isGuest, loginGuest } = useAQuestAuth();
  
  // Conditionally call Clerk's signUp hook (only call if not in guest mode to avoid context errors)
  const clerkSignUp = isGuest ? null : useSignUp();

  const [step, setStep] = useState(1); // 1: Credentials, 2: Verification Code, 3: Companion Bot, 4: Quest Path
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'parent-teacher'>('student');
  const [parentEmail, setParentEmail] = useState('');
  const [avatar, setAvatar] = useState('BOT-X11');
  const [path, setPath] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const mentors = [
    { id: 'BOT-X11', desc: 'STORY BUILDER COMPILER (WORLD 1 EXPERT)', mood: 'happy' as const },
    { id: 'NEURAL-SHIELD', desc: 'ETHICAL FILTER AND SAFETY SHIELD ORACLE', mood: 'neutral' as const },
    { id: 'PROMPT-COMPILER', desc: 'VARIABLE INTEGRATION MODULE (WORLD 2 EXPERT)', mood: 'active' as const },
    { id: 'AGENT-BOSS', desc: 'MULTI-AGENT FLOW DECK ARCHITECT', mood: 'active' as const },
  ];

  const paths = [
    { id: 'PROMPT-PATH', title: 'PROMPT COGNITIVE WAY (WORLD 1-2)' },
    { id: 'RAG-PATH', title: 'VECTOR RAG COMPILING (WORLD 3-4)' },
    { id: 'AGENT-PATH', title: 'MULTI-AGENT FACTORY (WORLD 5-7)' },
  ];

  // Step 1: Submit Credentials & Prepare Verification
  const handleNextStepCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('ERROR: ALL CREDENTIAL FIELDS REQUIRED');
      return;
    }

    setError('');
    setLoading(true);

    // Guest Mode: Skip verification step entirely!
    if (isGuest) {
      setTimeout(() => {
        setLoading(false);
        setStep(3); // Go straight to companion select
      }, 400);
      return;
    }

    // Clerk Mode
    if (!clerkSignUp || !clerkSignUp.isLoaded) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    try {
      await clerkSignUp.signUp.create({
        emailAddress: email,
        password,
      });

      await clerkSignUp.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setLoading(false);
      setStep(2); // Go to verification code screen
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'REGISTRATION EXCEPTION');
    }
  };

  // Step 2: Verify Code (Clerk Mode only)
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode) {
      setError('ERROR: VERIFICATION CODE REQUIRED');
      return;
    }
    
    if (!clerkSignUp || !clerkSignUp.isLoaded) {
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const completeSignUp = await clerkSignUp.signUp.attemptEmailAddressVerification({
        code: verificationCode,
      });

      if (completeSignUp.status === 'complete') {
        await clerkSignUp.setActive({ session: completeSignUp.createdSessionId });
        setLoading(false);
        setStep(3); // Go to companion bot selection screen
      } else {
        setLoading(false);
        setError('UNEXPECTED REGISTRATION STATE DURING VERIFICATION');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'CODE VERIFICATION EXCEPTION');
    }
  };

  // Final step: Submit custom configurations & Sync backend
  const handleFinalSignupSubmit = async () => {
    if (!path) {
      setError('ERROR: INITIAL TRAINING PATH REQUIRED');
      return;
    }

    setError('');
    setLoading(true);

    // Guest Mode Sync
    if (isGuest) {
      setTimeout(() => {
        loginGuest(email.split('@')[0], role);
        localStorage.setItem('aiquest_user_avatar', avatar);
        setLoading(false);
        if (onSignupSuccess) {
          onSignupSuccess(email.split('@')[0].toUpperCase(), role, avatar);
        } else {
          navigate('/dashboard');
        }
      }, 500);
      return;
    }

    // Clerk Mode Sync
    if (!clerkSignUp || !clerkSignUp.isLoaded || !clerkSignUp.signUp || !clerkSignUp.setActive) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    const createdSessionId = clerkSignUp.signUp.createdSessionId;
    if (!createdSessionId) {
      setLoading(false);
      setError('CLERK SESSION UNINITIALIZED');
      return;
    }

    try {
      localStorage.setItem('aiquest_user_role', role);
      localStorage.setItem('aiquest_user_avatar', avatar);
      if (role === 'student' && parentEmail) {
        localStorage.setItem('aiquest_user_parent_email', parentEmail);
      }

      await clerkSignUp.setActive({ session: createdSessionId });
      setLoading(false);
      if (onSignupSuccess) {
        onSignupSuccess(email.split('@')[0].toUpperCase(), role, avatar);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'SESSION INITIALIZATION FAILURE');
    }
  };

  const selectedMentor = mentors.find(m => m.id === avatar) || mentors[0];

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body flex flex-col justify-between select-none relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      {/* Header */}
      <header className="border-b-5 border-black px-sp-4 py-sp-3 flex justify-between items-center bg-white dark:bg-dark-slate relative z-10">
        <div 
          onClick={() => navigate('/')}
          className="font-headline text-3xl uppercase tracking-tight cursor-pointer select-none text-black dark:text-white"
        >
          AIQuest<span className="text-blue dark:text-cyber-cyan">_</span>
        </div>
        <div className="flex items-center space-x-sp-3">
          <button 
            onClick={onToggleTheme}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
          <button 
            onClick={() => {
              if (onNavigate) onNavigate('landing');
              else navigate('/');
            }}
            className="font-mono font-bold text-xs uppercase underline hover:text-blue dark:hover:text-cyber-cyan text-black dark:text-white"
          >
            &lt;&lt; RETURN_TO_DECK
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow flex items-center justify-center p-sp-4 bg-white dark:bg-dark-slate relative z-10">
        <div className="border-5 border-black p-sp-5 w-full max-w-lg bg-white dark:bg-black relative">
          <div className="absolute -top-3 left-6 border-3 border-black bg-cyber-cyan px-2 py-0.5 font-mono text-[9px] text-black uppercase font-bold">
            {isGuest ? 'SIMULATOR_SANDBOX_GUEST_MODE' : 'CLERK_REGISTRATION_FLOW'}
          </div>

          {/* Progress Indicator */}
          <div className="flex justify-between items-center font-mono text-[10px] font-bold border-b-2 border-gray-300 dark:border-gray-800 pb-sp-2 mb-sp-4">
            <span className={step >= 1 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[1] CREDENTIALS</span>
            <span className="text-gray-600">&gt;&gt;</span>
            <span className={step >= 2 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[2] VERIFY</span>
            <span className="text-gray-600">&gt;&gt;</span>
            <span className={step >= 3 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[3] COMPANION</span>
            <span className="text-gray-600">&gt;&gt;</span>
            <span className={step >= 4 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[4] PATH</span>
          </div>

          <h2 className="text-4xl font-headline uppercase leading-none mb-sp-4 text-black dark:text-white">
            GENERATE ACCESS
          </h2>

          {error && (
            <div className="border-3 border-hot-pink p-sp-2 bg-white dark:bg-black text-hot-pink font-mono text-xs uppercase font-bold mb-sp-3">
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleNextStepCredentials} className="space-y-sp-3">
              <div>
                <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                  I AM SIGNING UP AS:
                </label>
                <div className="flex gap-sp-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`border-3 border-black px-sp-3 py-sp-1 font-mono text-xs uppercase tracking-wider transition-colors ${
                      role === 'student' ? 'bg-cyber-cyan text-black font-bold' : 'bg-gray-100 dark:bg-dark-slate text-black dark:text-cyber-cyan hover:bg-cyber-cyan hover:text-black'
                    }`}
                  >
                    Student Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('parent-teacher')}
                    className={`border-3 border-black px-sp-3 py-sp-1 font-mono text-xs uppercase tracking-wider transition-colors ${
                      role === 'parent-teacher' ? 'bg-neon-purple text-white font-bold' : 'bg-gray-100 dark:bg-dark-slate text-neon-purple hover:bg-neon-purple hover:text-black'
                    }`}
                  >
                    Supervisor
                  </button>
                </div>
              </div>

               <div>
                <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="STUDENT@AIQUEST.COM"
                  required
                  className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[15px] outline-none focus:border-blue dark:focus:border-cyber-cyan focus:border-5 transition-all"
                />
              </div>

              {role === 'student' && (
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                    PARENT EMAIL (SAFETY OVERWATCH)
                  </label>
                  <input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="PARENT@SECURE.COM"
                    required={!isGuest}
                    className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[15px] outline-none focus:border-cyber-cyan focus:border-5 transition-all"
                  />
                </div>
              )}

              <div>
                <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                  ACCESS PHRASE (PASSWORD)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[15px] outline-none focus:border-blue dark:focus:border-cyber-cyan focus:border-5 transition-all"
                />
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-lime-green text-black border-3 border-black font-headline text-sm uppercase tracking-widest py-sp-2 hover:bg-white hover:text-black transition-all disabled:opacity-50"
                >
                  {loading ? 'CREATING...' : 'NEXT: DISPATCH ACCESS >>'}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyCode} className="space-y-sp-3">
              <div>
                <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                  VERIFICATION CODE (SENT TO YOUR EMAIL)
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                  required
                  className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[20px] tracking-widest text-center outline-none focus:border-cyber-cyan focus:border-5 transition-all"
                />
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-lime-green text-black border-3 border-black font-headline text-sm uppercase tracking-widest py-sp-2 hover:bg-white hover:text-black transition-all disabled:opacity-50"
                >
                  {loading ? 'VERIFYING...' : 'VERIFY CODE >>'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-sp-4">
              <p className="font-mono text-sm text-black dark:text-white uppercase font-bold">
                SELECT RETRO COMPANION ROBOT:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-3 items-center">
                {/* Robot select buttons */}
                <div className="space-y-sp-2">
                  {mentors.map((mentor) => (
                    <button
                      key={mentor.id}
                      onClick={() => setAvatar(mentor.id)}
                      className={`w-full border-3 text-left p-sp-2 font-mono text-xs uppercase transition-colors ${
                        avatar === mentor.id 
                          ? 'border-cyber-cyan bg-cyber-cyan text-black font-bold' 
                          : 'border-black bg-gray-100 dark:bg-dark-slate text-blue dark:text-cyber-cyan hover:bg-blue dark:hover:bg-cyber-cyan hover:text-white dark:hover:text-black'
                      }`}
                    >
                      <div className="text-sm mb-0.5">{mentor.id}</div>
                    </button>
                  ))}
                </div>

                {/* Robot visualizer panel */}
                <div className="border-3 border-blue dark:border-cyber-cyan p-sp-3 bg-gray-100 dark:bg-dark-slate flex flex-col items-center justify-center space-y-sp-2">
                  <RobotCompanion size={110} mood={selectedMentor.mood} />
                  <div className="font-mono text-[11px] uppercase text-blue dark:text-cyber-cyan text-center font-bold">
                    {selectedMentor.id} SYSTEM STATE
                  </div>
                  <div className="font-mono text-[10px] text-gray-700 dark:text-gray-300 text-center">
                    {selectedMentor.desc}
                  </div>
                </div>
              </div>

              <div className="flex gap-sp-2 pt-sp-2">
                <button
                  onClick={() => setStep(1)}
                  disabled
                  className="w-1/2 bg-gray-200 dark:bg-dark-slate text-gray-400 border-3 border-gray-400 font-headline text-xs uppercase tracking-wider py-sp-2 cursor-not-allowed"
                >
                  &lt;&lt; BACK (VERIFIED)
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="w-1/2 bg-lime-green text-black border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-white hover:text-black transition-all"
                >
                  NEXT: TRAINING_PATH &gt;&gt;
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-sp-4">
              <p className="font-mono text-sm text-black dark:text-white uppercase font-bold">
                SELECT INITIAL TRAINING PATHWAY:
              </p>
              <div className="space-y-sp-2">
                {paths.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPath(p.id)}
                    className={`w-full border-3 text-left p-sp-3 font-mono text-xs uppercase transition-colors ${
                      path === p.id 
                        ? 'border-hot-pink bg-hot-pink text-white font-bold' 
                        : 'border-black bg-gray-100 dark:bg-dark-slate text-rose-600 dark:text-hot-pink hover:bg-rose-600 dark:hover:bg-hot-pink hover:text-white dark:hover:text-black'
                    }`}
                  >
                    <div className="font-bold">{p.title}</div>
                  </button>
                ))}
              </div>

              <div className="flex gap-sp-2 pt-sp-2">
                <button
                  onClick={() => setStep(3)}
                  className="w-1/2 bg-gray-200 dark:bg-dark-slate text-black dark:text-white border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-black hover:text-white transition-all"
                >
                  &lt;&lt; BACK
                </button>
                <button
                  onClick={handleFinalSignupSubmit}
                  disabled={loading}
                  className="w-1/2 bg-lime-green text-black border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-white hover:text-black transition-all disabled:opacity-50"
                >
                  {loading ? 'INITIALIZING...' : 'INITIALIZE SYSTEM'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-sp-4 text-center border-t border-gray-300 dark:border-gray-800 pt-sp-3">
            <button
              onClick={() => {
                if (onNavigate) onNavigate('login');
                else navigate('/login');
              }}
              className="font-mono text-xs text-blue dark:text-cyber-cyan underline uppercase hover:text-rose-600 dark:hover:text-hot-pink"
            >
              Already configured an access node? Login
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-5 border-black py-sp-3 text-center bg-black text-white font-mono text-[10px] relative z-10">
        SECURITY SHIELD COMPLIANT ARCADES ONLINE
      </footer>
    </div>
  );
}
