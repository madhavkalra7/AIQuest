import { useState } from 'react';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import RobotCompanion from './components/RobotCompanion';

export default function App() {
  const [currentPage, setCurrentPage] = useState<string>('landing');
  const [user, setUser] = useState<{ username: string; role: string; avatar?: string } | null>(null);
  const [coins, setCoins] = useState(120);
  const [level, setLevel] = useState('AI Explorer');
  const [xp, setXp] = useState(35); // 35% progress to next level
  const [isDark, setIsDark] = useState(true);

  const handleLoginSuccess = (username: string, role: string) => {
    setUser({ username, role, avatar: 'BOT-X11' });
    setCoins(150);
    setLevel(role === 'student' ? 'Prompt Wizard' : 'Supervisor');
    setXp(55);
    setCurrentPage('landing');
  };

  const handleSignupSuccess = (username: string, role: string, avatar: string) => {
    setUser({ username, role, avatar });
    setCoins(200);
    setLevel('AI Explorer');
    setXp(10);
    setCurrentPage('landing');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentPage('landing');
  };

  const [isGlitching, setIsGlitching] = useState(false);

  const toggleTheme = () => {
    if (isGlitching) return; // Prevent spamming toggles during transition
    setIsGlitching(true);
    // Switch the theme colors exactly at the peak of the 2s glitch (1 second mark)
    setTimeout(() => {
      setIsDark(prev => !prev);
    }, 1000);

    setTimeout(() => {
      setIsGlitching(false);
    }, 2000);
  };

  return (
    <div className={`
      ${isDark ? 'dark bg-dark-slate text-white min-h-screen crt-effect' : 'bg-white text-black min-h-screen'} 
      ${isGlitching ? 'glitch-active' : ''}
    `}>
      {/* Retro Arcade Status HUD (Heads-Up Display) */}
      {user && (
        <div className="bg-black text-white px-sp-4 py-sp-2 flex flex-col md:flex-row justify-between items-center text-xs font-mono border-b-5 border-black gap-sp-2 relative z-50">
          <div className="flex flex-wrap items-center gap-sp-4">
            {/* Robot companion mini display */}
            <div className="border-2 border-cyber-cyan p-0.5 bg-dark-slate">
              <RobotCompanion size={36} mood="active" />
            </div>

            {/* User credentials */}
            <div className="space-y-0.5">
              <div>PLAYER: <span className="text-hot-pink font-bold">{user.username}</span></div>
              <div className="text-[10px] text-gray-400">COMPANION: {user.avatar}</div>
            </div>

            {/* Level Tier */}
            <div className="border-l-3 border-black pl-sp-4 space-y-0.5">
              <div>LEVEL: <span className="text-cyber-cyan font-bold">{level.toUpperCase()}</span></div>
              <div className="text-gray-400">ROLE: {user.role.toUpperCase()}</div>
            </div>

            {/* XP Bar */}
            <div className="border-l-3 border-black pl-sp-4 flex items-center space-x-sp-2">
              <span className="text-gray-400">XP:</span>
              <div className="w-28 md:w-36 bg-gray-900 border-2 border-black h-4 relative">
                <div 
                  className="bg-lime-green h-full transition-all duration-500" 
                  style={{ width: `${xp}%` }}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white mix-blend-difference">
                  {xp}%
                </div>
              </div>
            </div>

            {/* Coin Balance */}
            <div className="border-l-3 border-black pl-sp-4 flex items-center space-x-sp-1.5">
              <span className="text-warning text-sm">🪙</span>
              <span>{coins} COINS</span>
            </div>
          </div>

          <div className="flex items-center space-x-sp-3">
            {/* Theme Toggle in HUD */}
            <button
              onClick={toggleTheme}
              className="border-2 border-white px-2 py-1 bg-black text-cyber-cyan font-bold font-mono text-[10px] uppercase hover:bg-white hover:text-black transition-colors"
            >
              {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
            </button>
            <button
              onClick={() => {
                // Earn XP test trigger
                setXp(prev => {
                  const nextXp = prev + 15;
                  if (nextXp >= 100) {
                    setLevel('Memory Engineer');
                    setCoins(c => c + 50);
                    return 0;
                  }
                  return nextXp;
                });
              }}
              className="border-2 border-lime-green bg-lime-green text-black font-bold uppercase px-2 py-1 hover:bg-black hover:text-lime-green text-[10px] transition-colors"
            >
              +15 XP
            </button>
            <button 
              onClick={handleLogout}
              className="border-2 border-hot-pink bg-black text-hot-pink font-bold uppercase px-3 py-1 hover:bg-hot-pink hover:text-black text-[10px] transition-colors"
            >
              DISCONNECT
            </button>
          </div>
        </div>
      )}

      {currentPage === 'landing' && (
        <LandingPage 
          onNavigate={setCurrentPage} 
          isDark={isDark} 
          onToggleTheme={toggleTheme} 
        />
      )}
      {currentPage === 'login' && (
        <LoginPage 
          onNavigate={setCurrentPage} 
          onLoginSuccess={handleLoginSuccess}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}
      {currentPage === 'signup' && (
        <SignupPage 
          onNavigate={setCurrentPage} 
          onSignupSuccess={handleSignupSuccess}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  );
}
