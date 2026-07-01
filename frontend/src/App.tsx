import { useState, useEffect } from 'react';
import { useAQuestAuth } from './context/AQuestAuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import WorkspacePage from './pages/WorkspacePage';

export default function App() {
  const { isLoaded, isSignedIn } = useAQuestAuth();
  
  const [currentPage, setCurrentPage] = useState<string>('landing');
  const [isDark, setIsDark] = useState(true);
  
  // Track active project workspace contexts
  const [activeProject, setActiveProject] = useState<{ id: string; title: string; config: string; questId?: string } | null>(null);

  // Sync client routes on auth status changes
  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      // Logged in users bypass credentials grids
      if (currentPage === 'landing' || currentPage === 'login' || currentPage === 'signup') {
        setCurrentPage('dashboard');
      }
    } else {
      // Disconnected users drop back to base landing deck
      if (currentPage === 'dashboard' || currentPage === 'workspace') {
        setCurrentPage('landing');
      }
    }
  }, [isLoaded, isSignedIn]);

  const [isGlitching, setIsGlitching] = useState(false);

  const toggleTheme = () => {
    if (isGlitching) return;
    setIsGlitching(true);
    setTimeout(() => {
      setIsDark(prev => !prev);
    }, 1000);
    setTimeout(() => {
      setIsGlitching(false);
    }, 2000);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-black text-cyber-cyan flex items-center justify-center font-mono text-xs uppercase select-none animate-pulse">
        [+] RUNNING SECURITY SHIELD ENCRYPTIONS...
      </div>
    );
  }

  return (
    <div className={`
      ${isDark ? 'dark bg-dark-slate text-white min-h-screen' : 'bg-white text-black min-h-screen'} 
      ${isGlitching ? 'glitch-active' : ''}
    `}>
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
          onLoginSuccess={() => {
            setCurrentPage('dashboard');
          }}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}

      {currentPage === 'signup' && (
        <SignupPage 
          onNavigate={setCurrentPage} 
          onSignupSuccess={() => {
            setCurrentPage('dashboard');
          }}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}

      {currentPage === 'dashboard' && (
        <DashboardPage
          onSelectProject={(id, title, config, questId) => {
            setActiveProject({ id, title, config, questId });
            setCurrentPage('workspace');
          }}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}

      {currentPage === 'workspace' && activeProject && (
        <WorkspacePage
          projectId={activeProject.id}
          projectTitle={activeProject.title}
          initialConfigJson={activeProject.config}
          questId={activeProject.questId}
          onNavigate={setCurrentPage}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  );
}
