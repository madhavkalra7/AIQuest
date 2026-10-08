import { API_URL } from '../utils/api';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSignIn } from '@clerk/clerk-react';
import { useAQuestAuth } from '../context/AQuestAuthContext';

interface LoginPageProps {
  onNavigate?: (page: string) => void;
  onLoginSuccess?: (username: string, role: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

type ClerkSignIn = ReturnType<typeof useSignIn> | null;

function LoginPageBody({ onNavigate, onLoginSuccess, isDark = true, onToggleTheme, clerkSignIn }: LoginPageProps & { clerkSignIn: ClerkSignIn }) {
  const navigate = useNavigate();
  const { isGuest, loginGuest } = useAQuestAuth();

  const [step, setStep] = useState<'login' | 'reset_verify'>('login');
  const [role, setRole] = useState<'student' | 'parent-teacher'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // normal sign in submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('ERROR: CREDENTIAL FIELDS ARE REQUIRED');
      return;
    }

    setError('');
    setLoading(true);

    // Guest Mode Fallback
    if (isGuest) {
      setTimeout(() => {
        setLoading(false);
        loginGuest(email.split('@')[0], role);
        if (onLoginSuccess) {
          onLoginSuccess(email.split('@')[0].toUpperCase(), role);
        } else {
          navigate('/dashboard');
        }
      }, 500);
      return;
    }

    // Clerk Mode
    if (email.trim().toLowerCase() === 'madhavkalra2005@gmail.com') {
      const supervisorEmail = email.trim().toLowerCase();
      try {
        const response = await fetch(`${API_URL}/api/auth/signin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email: supervisorEmail, password })
        });
        if (response.ok) {
          const data = await response.json();
          const token = data.token;
          localStorage.setItem('aiquest_admin_session', JSON.stringify({
            email: supervisorEmail,
            token,
            user: data.user
          }));
          localStorage.setItem('aiquest_user_role', 'parent-teacher');
          setLoading(false);
          // Use full page navigation (not React Router) so ClerkAuthLoader remounts
          // and reads the fresh admin session from localStorage via useState initializer
          window.location.href = '/dashboard';
          return;
        } else {
          const data = await response.json();
          setError(data.error || 'ADMIN AUTHENTICATION FAILED');
          setLoading(false);
          return;
        }
      } catch (err: any) {
        setError(err.message || 'CONNECTION ERROR');
        setLoading(false);
        return;
      }
    }

    if (!clerkSignIn || !clerkSignIn.isLoaded) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    try {
      const result = await clerkSignIn.signIn.create({
        identifier: email,
        password,
      });

      if (result.status === 'complete') {
        localStorage.setItem('aiquest_user_role', role);
        await clerkSignIn.setActive({ session: result.createdSessionId });
        setLoading(false);
        if (onLoginSuccess) {
          onLoginSuccess(email.split('@')[0].toUpperCase(), role);
        } else {
          navigate('/dashboard');
        }
      } else {
        setLoading(false);
        setError('UNEXPECTED CLERK AUTHENTICATION STATE');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'AUTHENTICATION EXCEPTION');
    }
  };

  // Start password reset flow
  const handleForgotPassword = async () => {
    if (!email) {
      setError('ERROR: ENTER YOUR ACCESS KEY (EMAIL) FIRST TO RECEIVE A RESET CODE');
      return;
    }
    
    setError('');
    setLoading(true);

    if (isGuest) {
      setTimeout(() => {
        setLoading(false);
        setStep('reset_verify');
        setError('GUEST SIMULATION: CHECK YOUR CONSOLE FOR THE CODE');
        console.log('GUEST RESET CODE: 123456');
      }, 500);
      return;
    }

    if (!clerkSignIn || !clerkSignIn.isLoaded) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    try {
      await clerkSignIn.signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });
      setLoading(false);
      setStep('reset_verify');
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'FORGOT PASSWORD EXCEPTION');
    }
  };

  // Submit new password with verification code
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode || !newPassword) {
      setError('ERROR: CODE AND NEW PASSWORD ARE REQUIRED');
      return;
    }

    setError('');
    setLoading(true);

    if (isGuest) {
      setTimeout(() => {
        setLoading(false);
        setPassword(newPassword);
        setStep('login');
        setError('GUEST SIMULATION: PASSWORD SUCCESSFULLY RESET. LOG IN NOW.');
      }, 500);
      return;
    }

    if (!clerkSignIn || !clerkSignIn.isLoaded) {
      setLoading(false);
      setError('CLERK AUTHENTICATION MODULE NOT YET INITIALIZED');
      return;
    }

    try {
      const result = await clerkSignIn.signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: resetCode,
        password: newPassword,
      });

      if (result.status === 'complete') {
        await clerkSignIn.setActive({ session: result.createdSessionId });
        setLoading(false);
        if (onLoginSuccess) {
          onLoginSuccess(email.split('@')[0].toUpperCase(), role);
        } else {
          navigate('/dashboard');
        }
      } else {
        setLoading(false);
        setError('UNEXPECTED CLERK RESET STATE');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.errors?.[0]?.message || err.message || 'PASSWORD RESET EXCEPTION');
    }
  };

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
            onClick={() => navigate('/')}
            className="font-headline font-semibold text-xs uppercase hover:text-primary text-text-secondary transition-colors"
          >
            &lt;&lt; RETURN_TO_DECK
          </button>
        </div>
      </header>

      {/* Main Login Form */}
      <main className="flex-grow flex items-center justify-center p-sp-4 bg-dark-bg relative z-10">
        <div className="border border-border-color p-sp-5 w-full max-w-md bg-dark-surface relative rounded-[6px] shadow-2xl">
          <div className="absolute -top-3 left-6 border border-border-color bg-primary px-2 py-0.5 font-mono text-[8px] text-white uppercase font-bold rounded-[2px] tracking-wider">
            {isGuest ? 'SIMULATOR_SANDBOX_GUEST_MODE' : 'AUTHENTICATION_SYSTEM'}
          </div>

          <h2 className="text-2xl font-headline uppercase font-bold tracking-tight text-text-primary mb-sp-4">
            {step === 'login' ? 'AUTHENTICATE' : 'DECRYPT ACCESS KEY'}
          </h2>

          {error && (
            <div className={`border p-sp-2 font-mono text-xs uppercase font-bold mb-sp-3 rounded-[4px] ${error.includes('SUCCESS') ? 'border-success bg-green-950/20 text-success' : 'border-error bg-red-950/20 text-error'}`}>
              {error}
            </div>
          )}

          {step === 'login' ? (
            <form onSubmit={handleSubmit} className="space-y-sp-3">
              {/* Role Filter Chips */}
              <div className="flex gap-sp-2 border-b border-border-color pb-sp-3 mb-2">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex-grow py-1.5 font-headline text-[10px] font-semibold uppercase tracking-wider rounded-[4px] border text-center transition-colors ${
                    role === 'student' ? 'bg-primary border-transparent text-white font-bold' : 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Student Portal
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

              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  ACCESS KEY (EMAIL)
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
                  SECURITY PHRASE (PASSWORD)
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

              <div className="pt-sp-2 flex flex-col space-y-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors disabled:opacity-40"
                >
                  {loading ? 'CONNECTING...' : 'CONNECT TERMINAL'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) onNavigate('signup');
                    else navigate('/signup');
                  }}
                  className="w-full bg-dark-bg text-secondary border border-border-color hover:bg-border-color font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors"
                >
                  GENERATE NEW ACCESS
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-sp-3">
              <p className="font-body text-xs text-text-secondary leading-normal">
                Enter the decryption verification code sent to <strong className="text-text-primary">{email}</strong> and set a new password.
              </p>
              
              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  DECRYPTION CODE
                </label>
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="123456"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px] tracking-wider text-center"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-headline text-xs font-semibold uppercase tracking-wider mb-sp-1">
                  NEW PASSWORD
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-dark-bg border border-border-color px-3 py-2 text-text-primary font-mono text-xs outline-none focus:border-primary rounded-[4px]"
                />
              </div>

              <div className="pt-sp-2 flex flex-col space-y-sp-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors disabled:opacity-40"
                >
                  {loading ? 'RESETTING...' : 'CONFIRM RESET PASSWORD'}
                </button>
                <button
                  type="button"
                  onClick={() => { setError(''); setStep('login'); }}
                  className="w-full bg-dark-bg text-secondary border border-border-color hover:bg-border-color font-headline font-bold text-xs uppercase py-2.5 tracking-wider rounded-[4px] transition-colors"
                >
                  BACK TO LOGIN
                </button>
              </div>
            </form>
          )}

          {step === 'login' && (
            <div className="mt-sp-4 text-center">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-mono text-[10px] text-primary underline uppercase hover:text-primary-hover"
              >
                Lost credentials decryption key?
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-color py-sp-2 text-center bg-dark-surface text-text-secondary font-mono text-[9px] relative z-10 uppercase tracking-widest">
        STREAM COMPILER channels online • system security active
      </footer>
    </div>
  );
}

// Clerk-enabled variant: calls useSignIn() unconditionally (only mounted when a ClerkProvider exists).
function LoginPageClerk(props: LoginPageProps) {
  const clerkSignIn = useSignIn();
  return <LoginPageBody {...props} clerkSignIn={clerkSignIn} />;
}

// Entry point: picks the Clerk or guest variant so hooks are never called conditionally.
export default function LoginPage(props: LoginPageProps) {
  const { isGuest } = useAQuestAuth();
  return isGuest
    ? <LoginPageBody {...props} clerkSignIn={null} />
    : <LoginPageClerk {...props} />;
}
