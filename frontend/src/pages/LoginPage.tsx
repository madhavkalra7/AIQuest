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

export default function LoginPage({ onNavigate, onLoginSuccess, isDark = true, onToggleTheme }: LoginPageProps) {
  const navigate = useNavigate();
  const { isGuest, loginGuest } = useAQuestAuth();
  
  // Conditionally call Clerk's signIn hook (only call if not in guest mode to avoid context errors)
  const clerkSignIn = isGuest ? null : useSignIn();
  
  const [role, setRole] = useState<'student' | 'parent-teacher'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
            onClick={() => navigate('/')}
            className="font-mono font-bold text-xs uppercase underline hover:text-blue dark:hover:text-cyber-cyan text-black dark:text-white"
          >
            &lt;&lt; RETURN_TO_DECK
          </button>
        </div>
      </header>

      {/* Main Login Form */}
      <main className="flex-grow flex items-center justify-center p-sp-4 bg-white dark:bg-dark-slate relative z-10">
        <div className="border-5 border-black p-sp-5 w-full max-w-md bg-white dark:bg-black relative">
          <div className="absolute -top-3 left-6 border-3 border-black bg-hot-pink px-2 py-0.5 font-mono text-[9px] text-white uppercase font-bold">
            {isGuest ? 'SIMULATOR_SANDBOX_GUEST_MODE' : 'CLERK_AUTHENTICATION_SYSTEM'}
          </div>

          <h2 className="text-4xl font-headline uppercase leading-none mb-sp-4 text-black dark:text-white">
            AUTHENTICATE
          </h2>

          {/* Role Filter Chips */}
          <div className="flex gap-sp-2 mb-sp-4 border-b-2 border-gray-300 dark:border-gray-800 pb-sp-3">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`border-3 border-black px-sp-3 py-sp-1 font-mono text-xs uppercase tracking-wider transition-colors ${
                role === 'student' ? 'bg-cyber-cyan text-black font-bold' : 'bg-gray-200 dark:bg-dark-slate text-black dark:text-cyber-cyan hover:bg-cyber-cyan hover:text-black'
              }`}
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => setRole('parent-teacher')}
              className={`border-3 border-black px-sp-3 py-sp-1 font-mono text-xs uppercase tracking-wider transition-colors ${
                role === 'parent-teacher' ? 'bg-neon-purple text-white font-bold' : 'bg-gray-200 dark:bg-dark-slate text-neon-purple hover:bg-neon-purple hover:text-black'
              }`}
            >
              Supervisor
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-sp-3">
            {error && (
              <div className="border-3 border-hot-pink p-sp-2 bg-white dark:bg-black text-hot-pink font-mono text-xs uppercase font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                ACCESS KEY (EMAIL)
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

            <div>
              <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                SECURITY PHRASE (PASSWORD)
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

            <div className="pt-sp-2 flex flex-col space-y-sp-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-lime-green text-black border-3 border-black font-headline text-sm uppercase tracking-widest py-sp-2 hover:bg-white hover:text-black transition-all disabled:opacity-50"
              >
                {loading ? 'CONNECTING...' : 'CONNECT TERMINAL'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onNavigate) onNavigate('signup');
                  else navigate('/signup');
                }}
                className="w-full bg-white dark:bg-black text-rose-600 dark:text-hot-pink border-3 border-rose-600 dark:border-hot-pink font-headline text-sm uppercase tracking-widest py-sp-2 hover:bg-rose-600 dark:hover:bg-hot-pink hover:text-white dark:hover:text-black transition-all"
              >
                GENERATE NEW ACCESS
              </button>
            </div>
          </form>
          <div className="mt-sp-4 text-center">
            <a href="#reset" className="font-mono text-xs text-blue dark:text-cyber-cyan underline uppercase hover:text-rose-600 dark:hover:text-hot-pink">
              Lost credentials decryption key?
            </a>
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
