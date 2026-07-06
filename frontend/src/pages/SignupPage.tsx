import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSignUp } from '@clerk/clerk-react';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import RobotCompanion from '../components/RobotCompanion';
import { synthAudio } from '../utils/synthAudio';

interface SignupPageProps {
  onNavigate?: (page: string) => void;
  onSignupSuccess?: (username: string, role: string, avatar: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

type ClerkSignUp = ReturnType<typeof useSignUp> | null;

function SignupPageBody({ onNavigate, onSignupSuccess, isDark = true, onToggleTheme, clerkSignUp }: SignupPageProps & { clerkSignUp: ClerkSignUp }) {
  const navigate = useNavigate();
  const { isGuest, loginGuest } = useAQuestAuth();

  const [step, setStep] = useState(1); // 1: Credentials, 2: Verification Code, 3: Companion Bot, 4: Quest Path
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'student' | 'parent-teacher'>('student');
  const [parentEmail, setParentEmail] = useState('');
  const [avatar, setAvatar] = useState('BOT-X11');
  const [path, setPath] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);

  useEffect(() => {
    if (step !== 2) return;
    if (resendCooldown === 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendCooldown]);

  const handleResendOTP = async () => {
    synthAudio.playClick();
    setError('');
    setLoading(true);
    
    if (isGuest) {
      setTimeout(() => {
        setLoading(false);
        setResendCooldown(60);
        setError('SUCCESS: OTP DISPATCHED (SIMULATOR CODE: 123456)');
      }, 500);
      return;
    }

    if (!clerkSignUp || !clerkSignUp.isLoaded) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    try {
      await clerkSignUp.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setLoading(false);
      setResendCooldown(60);
      setError('SUCCESS: VERIFICATION CODE RESENT');
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'RESEND CODE EXCEPTION');
    }
  };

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
    if (!email || !password || !nickname || !confirmPassword) {
      setError('ERROR: ALL CREDENTIAL FIELDS REQUIRED');
      return;
    }

    if (password !== confirmPassword) {
      setError('ERROR: PASSWORDS DO NOT MATCH');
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

    // Generate unique slugified username based on nickname
    const baseUsername = nickname.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const finalUsername = `${baseUsername}_${Math.random().toString(36).substring(2, 6)}`;

    try {
      await clerkSignUp.signUp.create({
        emailAddress: email,
        password,
        username: finalUsername,
        firstName: nickname,
      });

      await clerkSignUp.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setLoading(false);
      setResendCooldown(60);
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
        console.log('Clerk SignUp details:', completeSignUp);
        setError(`UNEXPECTED REGISTRATION STATE: ${completeSignUp.status}. MISSING FIELDS: ${JSON.stringify(completeSignUp.missingFields)}`);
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
    <div className="min-h-screen bg-dark-bg text-text-primary font-body flex flex-col justify-between select-none relative overflow-hidden">
      
      {/* Header */}
      <header className="border-b border-border-color px-sp-4 py-4 flex justify-between items-center bg-dark-surface relative z-10">
        <div 
          onClick={() => navigate('/')}
          className="font-headline text-2xl font-bold cursor-pointer select-none text-text-primary"
        >
          AIQuest<span className="text-primary">_</span>
        </div>
        <div className="flex items-center space-x-sp-3">
          <button 
            onClick={onToggleTheme}
            className="bg-dark-bg hover:bg-border-color text-text-primary border border-border-color px-sp-3 py-1.5 font-headline font-semibold text-xs uppercase rounded transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
          <button 
            onClick={() => {
              if (onNavigate) onNavigate('landing');
              else navigate('/');
            }}
            className="font-headline font-semibold text-xs uppercase hover:text-primary text-text-secondary transition-colors"
          >
            &lt;&lt; RETURN_TO_DECK
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow flex items-center justify-center p-sp-4 bg-dark-bg relative z-10">
        <div className="border border-border-color p-sp-5 w-full max-w-lg bg-dark-surface relative rounded-[6px] shadow-2xl">
          <div className="absolute -top-3 left-6 border border-border-color bg-primary px-2 py-0.5 font-mono text-[8px] text-white uppercase font-bold rounded-[2px] tracking-wider">
            {isGuest ? 'SIMULATOR_SANDBOX_GUEST_MODE' : 'REGISTRATION_FLOW'}
          </div>

          {/* Progress Indicator */}
          <div className="flex justify-between items-center font-mono text-[9px] font-semibold border-b border-border-color pb-sp-2 mb-sp-4 text-text-secondary">
            <span className={step >= 1 ? 'text-primary font-bold' : ''}>[1] CREDENTIALS</span>
            <span>&gt;&gt;</span>
            <span className={step >= 2 ? 'text-primary font-bold' : ''}>[2] VERIFY</span>
            <span>&gt;&gt;</span>
            <span className={step >= 3 ? 'text-primary font-bold' : ''}>[3] COMPANION</span>
            <span>&gt;&gt;</span>
            <span className={step >= 4 ? 'text-primary font-bold' : ''}>[4] PATH</span>
          </div>

          <h2 className="text-2xl font-headline uppercase font-bold tracking-tight text-text-primary mb-sp-4">
            GENERATE ACCESS
          </h2>

          {error && (
            <div className="border border-error p-sp-2 bg-red-950/20 text-error font-mono text-xs uppercase font-bold mb-sp-3 rounded-[4px]">
              {error}
            </div>
          )}

          {/* CAPTCHA element container for Clerk Custom flow Bot Protection */}
          <div id="clerk-captcha" className="mb-4"></div>

          {step === 1 && (
            <form onSubmit={handleNextStepCredentials} className="space-y-sp-3">
              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  I AM SIGNING UP AS:
                </label>
                <div className="flex gap-sp-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`flex-grow py-1.5 font-headline text-[10px] font-semibold uppercase tracking-wider rounded-[4px] border text-center transition-colors ${
                      role === 'student' ? 'bg-primary border-transparent text-white font-bold' : 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Student Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('parent-teacher')}
                    className={`flex-grow py-1.5 font-headline text-[10px] font-semibold uppercase tracking-wider rounded-[4px] border text-center transition-colors ${
                      role === 'parent-teacher' ? 'bg-primary border-transparent text-white font-bold' : 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Supervisor
                  </button>
                </div>
              </div>

               <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="STUDENT@AIQUEST.COM"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] transition-colors"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  YOUR NICKNAME
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="E.G. SUPER_CODER"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] transition-colors"
                />
              </div>

              {role === 'student' && (
                <div>
                  <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                    PARENT EMAIL (SAFETY OVERWATCH)
                  </label>
                  <input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="PARENT@SECURE.COM"
                    required={!isGuest}
                    className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  ACCESS PHRASE (PASSWORD)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] transition-colors"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  RETYPE ACCESS PHRASE (CONFIRM PASSWORD)
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] transition-colors"
                />
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors disabled:opacity-40"
                >
                  {loading ? 'CREATING...' : 'NEXT: DISPATCH ACCESS >>'}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyCode} className="space-y-sp-3">
              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  VERIFICATION CODE (SENT TO YOUR EMAIL)
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-sm tracking-widest text-center outline-none focus:border-primary rounded-[4px]"
                />
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono shrink-0 py-1">
                <span className="text-text-secondary">DIDN'T RECEIVE CODE?</span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleResendOTP}
                  className={`underline font-bold uppercase transition-all ${
                    resendCooldown > 0 
                      ? 'text-text-secondary cursor-not-allowed opacity-55' 
                      : 'text-primary hover:text-primary-hover cursor-pointer'
                  }`}
                >
                  {resendCooldown > 0 ? `RESEND IN ${resendCooldown}S` : 'RESEND OTP'}
                </button>
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors disabled:opacity-40"
                >
                  {loading ? 'VERIFYING...' : 'VERIFY CODE >>'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-sp-4">
              <p className="font-mono text-xs text-text-secondary uppercase font-bold">
                SELECT RETRO COMPANION ROBOT:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-3 items-center">
                {/* Robot select buttons */}
                <div className="space-y-sp-2">
                  {mentors.map((mentor) => (
                    <button
                      key={mentor.id}
                      onClick={() => setAvatar(mentor.id)}
                      className={`w-full border p-3 font-mono text-xs uppercase transition-all rounded-[4px] text-left ${
                        avatar === mentor.id 
                          ? 'border-primary bg-primary/10 text-primary font-bold shadow-[0_0_0_1px_#9146FF]' 
                          : 'border-border-color bg-dark-bg text-text-secondary hover:text-text-primary hover:bg-dark-surface'
                      }`}
                    >
                      <div className="text-sm mb-0.5">{mentor.id}</div>
                    </button>
                  ))}
                </div>

                {/* Robot visualizer panel */}
                <div className="border border-border-color p-sp-3 bg-dark-bg flex flex-col items-center justify-center space-y-sp-2 rounded-[6px]">
                  <RobotCompanion size={110} mood={selectedMentor.mood} />
                  <div className="font-mono text-[10px] uppercase text-secondary text-center font-bold">
                    {selectedMentor.id} SYSTEM STATE
                  </div>
                  <div className="font-mono text-[9px] text-text-secondary text-center">
                    {selectedMentor.desc}
                  </div>
                </div>
              </div>

              <div className="flex gap-sp-2 pt-sp-2">
                <button
                  onClick={() => setStep(1)}
                  disabled
                  className="w-1/2 bg-dark-bg text-text-secondary border border-border-color font-headline text-xs uppercase py-2 rounded opacity-40 cursor-not-allowed"
                >
                  &lt;&lt; BACK (VERIFIED)
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="w-1/2 bg-primary hover:bg-primary-hover text-white border border-transparent font-headline text-xs uppercase py-2 tracking-wider rounded transition-colors"
                >
                  NEXT: TRAINING_PATH &gt;&gt;
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-sp-4">
              <p className="font-mono text-xs text-text-secondary uppercase font-bold">
                SELECT INITIAL TRAINING PATHWAY:
              </p>
              <div className="space-y-sp-2">
                {paths.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPath(p.id)}
                    className={`w-full border p-3 font-mono text-xs uppercase transition-all rounded-[4px] text-left ${
                      path === p.id 
                        ? 'border-primary bg-primary/10 text-primary font-bold shadow-[0_0_0_1px_#9146FF]' 
                        : 'border-border-color bg-dark-bg text-text-secondary hover:text-text-primary hover:bg-dark-surface'
                    }`}
                  >
                    <div className="font-bold">{p.title}</div>
                  </button>
                ))}
              </div>

              <div className="flex gap-sp-2 pt-sp-2">
                <button
                  onClick={() => setStep(3)}
                  className="w-1/2 bg-dark-bg text-text-secondary border border-border-color font-headline text-xs uppercase py-2 hover:bg-border-color rounded transition-colors"
                >
                  &lt;&lt; BACK
                </button>
                <button
                  onClick={handleFinalSignupSubmit}
                  disabled={loading}
                  className="w-1/2 bg-primary hover:bg-primary-hover text-white border border-transparent font-headline text-xs uppercase py-2 tracking-wider rounded transition-colors disabled:opacity-40"
                >
                  {loading ? 'INITIALIZING...' : 'INITIALIZE SYSTEM'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-sp-4 text-center border-t border-border-color pt-sp-3">
            <button
              onClick={() => {
                if (onNavigate) onNavigate('login');
                else navigate('/login');
              }}
              className="font-mono text-xs text-primary underline uppercase hover:text-primary-hover"
            >
              Already configured an access node? Login
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-color py-sp-2 text-center bg-dark-surface text-text-secondary font-mono text-[9px] relative z-10 uppercase tracking-widest">
        STREAM COMPILER channels online • system security active
      </footer>
    </div>
  );
}

// Clerk-enabled variant: calls useSignUp() unconditionally (only mounted when a ClerkProvider exists).
function SignupPageClerk(props: SignupPageProps) {
  const clerkSignUp = useSignUp();
  return <SignupPageBody {...props} clerkSignUp={clerkSignUp} />;
}

// Entry point: picks the Clerk or guest variant so hooks are never called conditionally.
export default function SignupPage(props: SignupPageProps) {
  const { isGuest } = useAQuestAuth();
  return isGuest
    ? <SignupPageBody {...props} clerkSignUp={null} />
    : <SignupPageClerk {...props} />;
}
