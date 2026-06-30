import { useState } from 'react';
import RobotCompanion from '../components/RobotCompanion';

interface SignupPageProps {
  onNavigate: (page: string) => void;
  onSignupSuccess: (username: string, role: string, avatar: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function SignupPage({ onNavigate, onSignupSuccess, isDark = true, onToggleTheme }: SignupPageProps) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'parent-teacher'>('student');
  const [avatar, setAvatar] = useState('BOT-X11');
  const [path, setPath] = useState('');
  const [error, setError] = useState('');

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

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!email || !password) {
        setError('ERROR: ALL CREDENTIAL FIELDS REQUIRED');
        return;
      }
      setError('');
      setStep(2);
    } else if (step === 2) {
      if (!avatar) {
        setError('ERROR: MUST SELECT COMPANION DECK');
        return;
      }
      setError('');
      setStep(3);
    }
  };

  const handleSignupSubmit = () => {
    if (!path) {
      setError('ERROR: INITIAL TRAINING PATH REQUIRED');
      return;
    }
    const username = email.split('@')[0].toUpperCase();
    onSignupSuccess(username, role, avatar);
  };

  const selectedMentor = mentors.find(m => m.id === avatar) || mentors[0];

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body flex flex-col justify-between select-none relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      {/* Header */}
      <header className="border-b-5 border-black px-sp-4 py-sp-3 flex justify-between items-center bg-white dark:bg-dark-slate relative z-10">
        <div 
          onClick={() => onNavigate('landing')}
          className="font-headline text-3xl uppercase tracking-tight cursor-pointer select-none text-black dark:text-white"
        >
          AIQuest<span className="text-blue dark:text-cyber-cyan">_</span>
        </div>
        <div className="flex items-center space-x-sp-3">
          {/* Theme Toggle Button */}
          <button 
            onClick={onToggleTheme}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
          <button 
            onClick={() => onNavigate('landing')}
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
            SETUP_INITIAL_ACCOUNT
          </div>

          {/* Progress Indicator */}
          <div className="flex justify-between items-center font-mono text-[10px] font-bold border-b-2 border-gray-300 dark:border-gray-800 pb-sp-2 mb-sp-4">
            <span className={step >= 1 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[1] CREDENTIALS</span>
            <span className="text-gray-600">&gt;&gt;</span>
            <span className={step >= 2 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[2] COMPANION_BOT</span>
            <span className="text-gray-600">&gt;&gt;</span>
            <span className={step >= 3 ? 'text-blue dark:text-cyber-cyan animate-pulse' : 'text-gray-600'}>[3] QUEST_PATH</span>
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
            <form onSubmit={handleNextStep} className="space-y-sp-3">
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
                  className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[15px] outline-none focus:border-blue dark:focus:border-cyber-cyan focus:border-5 transition-all"
                />
              </div>

              <div>
                <label className="block text-gray-500 dark:text-gray-400 font-headline text-xs uppercase tracking-wider mb-sp-1">
                  ACCESS PHRASE
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-gray-100 dark:bg-dark-slate hover:bg-gray-200 dark:hover:bg-gray-900 text-black dark:text-cyber-cyan placeholder-gray-500 dark:placeholder-gray-600 border-3 border-black px-sp-3 py-sp-2 font-mono text-[15px] outline-none focus:border-blue dark:focus:border-cyber-cyan focus:border-5 transition-all"
                />
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  className="w-full bg-lime-green text-black border-3 border-black font-headline text-sm uppercase tracking-widest py-sp-2 hover:bg-white hover:text-black transition-all"
                >
                  NEXT: SELECT COMPANION_BOT &gt;&gt;
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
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
                  className="w-1/2 bg-gray-200 dark:bg-dark-slate text-black dark:text-white border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-black hover:text-white transition-all"
                >
                  &lt;&lt; BACK
                </button>
                <button
                  onClick={handleNextStep}
                  className="w-1/2 bg-lime-green text-black border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-white hover:text-black transition-all"
                >
                  NEXT: TRAINING_PATH &gt;&gt;
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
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
                  onClick={() => setStep(2)}
                  className="w-1/2 bg-gray-200 dark:bg-dark-slate text-black dark:text-white border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-black hover:text-white transition-all"
                >
                  &lt;&lt; BACK
                </button>
                <button
                  onClick={handleSignupSubmit}
                  className="w-1/2 bg-lime-green text-black border-3 border-black font-headline text-xs uppercase tracking-wider py-sp-2 hover:bg-white hover:text-black transition-all"
                >
                  INITIALIZE SYSTEM
                </button>
              </div>
            </div>
          )}

          <div className="mt-sp-4 text-center border-t border-gray-300 dark:border-gray-800 pt-sp-3">
            <button
              onClick={() => onNavigate('login')}
              className="font-mono text-xs text-blue dark:text-cyber-cyan underline uppercase hover:text-rose-600 dark:hover:text-hot-pink"
            >
              Already configured an access node? Login
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-5 border-black py-sp-3 text-center bg-black text-white font-mono text-[10px] relative z-10">
        RAWBLOCK SYSTEM COMPLIANT SECURITY PROTOCOL SHIELD ACTIVE
      </footer>
    </div>
  );
}
