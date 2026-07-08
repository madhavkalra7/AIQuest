import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAQuestAuth } from './context/AQuestAuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import WorkspacePage from './pages/WorkspacePage';

export default function App() {
  const { isLoaded, isSignedIn } = useAQuestAuth();
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('aiquest_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });
  const navigate = useNavigate();
  const location = useLocation();

  // Sync client routes on auth status changes
  useEffect(() => {
    if (!isLoaded) return;

    const path = location.pathname;
    if (isSignedIn) {
      // Logged in users bypass credentials grids and landing
      if (path === '/' || path === '/login' || path === '/signup') {
        navigate('/dashboard', { replace: true });
      }
    } else {
      // Disconnected users drop back to base landing deck
      if (path === '/dashboard' || path.startsWith('/workspace')) {
        navigate('/', { replace: true });
      }
    }
  }, [isLoaded, isSignedIn, location.pathname, navigate]);

  const [isGlitching, setIsGlitching] = useState(false);

  const toggleTheme = () => {
    if (isGlitching) return;
    setIsGlitching(true);
    setTimeout(() => {
      setIsDark(prev => {
        const next = !prev;
        try { localStorage.setItem('aiquest_theme', next ? 'dark' : 'light'); } catch {}
        return next;
      });
    }, 750);
    setTimeout(() => {
      setIsGlitching(false);
    }, 1500);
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
      <Routes>
        <Route 
          path="/" 
          element={
            <LandingPage 
              isDark={isDark} 
              onToggleTheme={toggleTheme} 
            />
          } 
        />
        <Route 
          path="/login" 
          element={
            <LoginPage 
              isDark={isDark}
              onToggleTheme={toggleTheme}
            />
          } 
        />
        <Route 
          path="/signup" 
          element={
            <SignupPage 
              isDark={isDark}
              onToggleTheme={toggleTheme}
            />
          } 
        />
        <Route 
          path="/dashboard/*" 
          element={
            isSignedIn ? (
              <DashboardPage
                isDark={isDark}
                onToggleTheme={toggleTheme}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route 
          path="/profile" 
          element={
            isSignedIn ? (
              <ProfilePage
                isDark={isDark}
                onToggleTheme={toggleTheme}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route 
          path="/workspace/:projectId" 
          element={
            isSignedIn ? (
              <WorkspacePage
                isDark={isDark}
                onToggleTheme={toggleTheme}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
