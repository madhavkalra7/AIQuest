import { API_URL } from '../utils/api';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import { quests } from '../data/curriculum';
import { synthAudio } from '../utils/synthAudio';
import { motion } from 'framer-motion';
import RobotCompanion from '../components/RobotCompanion';
import GuideCharacter, { type GuideStep } from '../components/GuideCharacter';
import LearnTab from '../components/LearnTab';
import LeaderboardTab from '../components/LeaderboardTab';
import ShopTab from '../components/ShopTab';
import AchievementsTab from '../components/AchievementsTab';
import AskEllieTab from '../components/AskEllieTab';
import GameStudioTab from '../components/GameStudioTab';
import World6Transition from '../components/World6Transition';

const VALID_TABS = ['dashboard', 'learn', 'ellie', 'studio', 'leaderboard', 'shop', 'achievements'] as const;

interface DashboardPageProps {
  onSelectProject?: (projectId: string, title: string, configJson: string, questId?: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export default function DashboardPage({ onSelectProject, isDark, onToggleTheme }: DashboardPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isGuest, user, getToken, signOut } = useAQuestAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tab states — synced with the URL so each tab is a real route
  const [activeTab, setActiveTab] = useState<(typeof VALID_TABS)[number]>('dashboard');

  useEffect(() => {
    const seg = location.pathname.split('/')[2];
    if (seg && (VALID_TABS as readonly string[]).includes(seg)) {
      setActiveTab(seg as typeof activeTab);
    } else {
      setActiveTab('dashboard');
    }
  }, [location.pathname]);
  const [selectedWorld, setSelectedWorld] = useState<number | null>(null);
  const [world6Started, setWorld6Started] = useState(false);
  const dashboardRef = useRef<HTMLDivElement>(null);

  const launchWorld6 = () => {
    if (world6Started) return;
    setWorld6Started(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const debris = document.createElement('div');
    debris.className = 'world6-debris';
    document.body.appendChild(debris);
    const candidates = dashboardRef.current?.querySelectorAll<HTMLElement>(
      'header > *, main > *, main section, main section img, main section button, main section h4, main section p, main section [class*="rounded"]'
    );
    const candidateList = candidates ? Array.from(candidates) : [];
    const visible = candidateList.filter((piece) => {
      const rect = piece.getBoundingClientRect();
      return rect.width > 24 && rect.height > 12 && rect.left < innerWidth && rect.right > 0 && rect.top < innerHeight && rect.bottom > 0;
    });
    visible.slice(0, 110).forEach((piece, index) => {
      const rect = piece.getBoundingClientRect();
      const fragment = piece.cloneNode(true) as HTMLElement;
      fragment.removeAttribute('id');
      fragment.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;margin:0;pointer-events:none;overflow:hidden;transform-origin:center;`;
      debris.appendChild(fragment);
      const random = (salt: number) => (Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453) % 1;
      const unit = (salt: number) => Math.abs(random(salt));
      const scatterX = unit(1) * innerWidth - rect.left;
      const scatterY = unit(2) * innerHeight - rect.top;
      const fallX = scatterX + (unit(3) - .5) * innerWidth;
      const fallY = innerHeight + rect.height + unit(4) * 300 - rect.top;
      fragment.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${scatterX}px,${scatterY}px) rotate(${(unit(5) - .5) * 140}deg) scale(.85)`, opacity: 1, offset: .55 },
        { transform: `translate(${fallX}px,${fallY}px) rotate(${(unit(6) - .5) * 600}deg) scale(.3)`, opacity: 0 }
      ], { duration: 2300 + unit(7) * 650, delay: unit(8) * 350, easing: 'cubic-bezier(.2,.7,.8,1)', fill: 'forwards' });
    });
    window.setTimeout(() => debris.remove(), 3400);
  };
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);
  const [tourNonce, setTourNonce] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(3);

  // Replay the guided tour on demand (clears the "seen" flag and remounts it).
  const replayTour = () => {
    localStorage.removeItem('aiquest_tour_dashboard');
    setSelectedWorld(null);
    setTourNonce((n) => n + 1);
  };

  // First-visit tour narrated by Explorer Ellie. Steps can spotlight a dashboard
  // element and run an action (e.g. open the missions panel by selecting a world).
  const dashboardTour: GuideStep[] = [
    { text: "Hi explorer! I'm Ellie, your guide. Welcome to AIQuest — where you LEARN AI by building real AI. Let me show you around!", pose: 'wave', place: 'center', action: () => setSelectedWorld(null) },
    { text: 'This is your Quest Map. Each floating island is a WORLD that teaches one big AI idea — start at World 1 and unlock the rest as you go!', pose: 'showing', spotlight: '[data-tour="map"]' },
    { text: 'Earn XP by finishing missions. Level up from AI Explorer all the way to AI Master — watch this bar climb!', pose: 'showing', spotlight: '[data-tour="xp"]' },
    { text: 'Coins are your reward money. Spend them in the Shop on robot skins and cool workspace themes.', pose: 'showing', spotlight: '[data-tour="coins"]' },
    { text: 'This is your player card — your avatar, rank, streak and badges all live here. Keep your streak alive daily!', pose: 'showing', spotlight: '[data-tour="profile"]' },
    { text: 'Use these tabs to jump between the map, lessons, leaderboard, shop and achievements.', pose: 'showing', spotlight: '[data-tour="tabs"]' },
    { text: "When you tap a world, your missions appear here. Pick one and hit Launch to start a game — I'll pop in to guide you!", pose: 'showing', spotlight: '[data-tour="missions"]', action: () => setSelectedWorld(1) },
    { text: "That's the tour! Tap a world, pick a mission, and let's build some real AI together. You've got this! 🚀", pose: 'cheer', place: 'center' },
  ];

  // User Stats state
  const [profile, setProfile] = useState({
    xp: 35,
    coins: 120,
    level: 'AI Explorer',
    role: 'Prompt Apprentice',
    avatar: 'CORE-BOT'
  });

  const handleUpdateProfile = async (updates: { xp?: number; coins?: number; avatar?: string; level?: string }) => {
    // 1. Update React state
    setProfile(prev => {
      const next = { ...prev };
      if (updates.xp !== undefined) next.xp = updates.xp;
      if (updates.coins !== undefined) next.coins = updates.coins;
      if (updates.avatar !== undefined) next.avatar = updates.avatar;
      
      // Auto level bounds
      let newLevel = next.level;
      if (next.xp >= 300) newLevel = 'AI Architect';
      else if (next.xp >= 150) newLevel = 'Agent Builder';
      else if (next.xp >= 50) newLevel = 'Prompt Wizard';
      else newLevel = 'AI Explorer';
      next.level = newLevel;

      // Update role based on level
      let newRole = next.role;
      if (newLevel === 'AI Architect') newRole = 'AI Mastermind';
      else if (newLevel === 'Agent Builder') newRole = 'Multi-Agent Architect';
      else if (newLevel === 'Prompt Wizard') newRole = 'Prompt Engineer';
      else newRole = 'Prompt Apprentice';
      next.role = newRole;

      return next;
    });

    // 2. Persist
    if (isGuest) {
      if (updates.xp !== undefined) localStorage.setItem('aiquest_user_xp', String(updates.xp));
      if (updates.coins !== undefined) localStorage.setItem('aiquest_user_coins', String(updates.coins));
      if (updates.avatar !== undefined) localStorage.setItem('aiquest_user_avatar', updates.avatar);
      
      // Auto level bounds & role
      const nextXp = updates.xp !== undefined ? updates.xp : profile.xp;
      let newLevel = 'AI Explorer';
      if (nextXp >= 300) newLevel = 'AI Architect';
      else if (nextXp >= 150) newLevel = 'Agent Builder';
      else if (nextXp >= 50) newLevel = 'Prompt Wizard';
      localStorage.setItem('aiquest_user_level', newLevel);

      let newRole = 'Prompt Apprentice';
      if (newLevel === 'AI Architect') newRole = 'AI Mastermind';
      else if (newLevel === 'Agent Builder') newRole = 'Multi-Agent Architect';
      else if (newLevel === 'Prompt Wizard') newRole = 'Prompt Engineer';
      localStorage.setItem('aiquest_user_role', newRole);
    } else {
      // Sync Clerk user
      try {
        const token = await getToken();
        // If we are claiming XP/coins
        if (updates.xp !== undefined || updates.coins !== undefined) {
          const xpToAdd = updates.xp !== undefined ? (updates.xp - profile.xp) : 0;
          const coinsToAdd = updates.coins !== undefined ? (updates.coins - profile.coins) : 0;

          await fetch(`${API_URL}/api/auth/progress`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              xpToAdd,
              coinsToAdd
            })
          });
        }
      } catch (err) {
        console.error('Failed to sync profile update to server:', err);
      }
    }
  };

  // Fetch completed quests and user stats
  useEffect(() => {
    const fetchProgress = async () => {
      if (isGuest) {
        // Load Guest Mode local progress
        const localCompleted = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');
        setCompletedQuests(localCompleted);

        const xp = Number(localStorage.getItem('aiquest_user_xp') || '35');
        const coins = Number(localStorage.getItem('aiquest_user_coins') || '120');
        const level = localStorage.getItem('aiquest_user_level') || 'AI Explorer';
        const role = localStorage.getItem('aiquest_user_role') || 'Prompt Apprentice';
        const avatar = localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT';

        setProfile({ xp, coins, level, role, avatar });
        setLoading(false);
        return;
      }

      // Load Clerk Auth user progress
      try {
        // Use the supervisor token only for its matching signed-in account.
        const adminSessionStr = localStorage.getItem('aiquest_admin_session');
        const adminSession = adminSessionStr ? JSON.parse(adminSessionStr) : null;
        const userEmail = user?.emailAddresses?.[0]?.emailAddress || user?.email;
        const token = adminSession?.email === userEmail ? adminSession.token : await getToken();

        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          const userData = data.user || data;
          setCompletedQuests(userData.completedQuests || []);
          setProfile({
            xp: userData.xp || 35,
            coins: userData.coins || 120,
            level: userData.level || 'AI Explorer',
            role: localStorage.getItem('aiquest_user_role') || userData.role || 'Prompt Apprentice',
            avatar: localStorage.getItem('aiquest_user_avatar') || userData.avatar || 'CORE-BOT'
          });
        }
      } catch (err) {
        console.error('Failed to load profile details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, [isGuest, getToken, user]);

  // Quest execution handler
  const handleStartQuest = async (quest: any) => {
    synthAudio.playClick();
    const initialConfig = JSON.stringify(quest.starterGraph || { nodes: [], edges: [] });
    const projectTitle = `MISSION: ${quest.title}`;

    if (isGuest) {
      const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
      let existing = guestProjects.find((p: any) => p.title === projectTitle);

      if (!existing) {
        existing = {
          id: `quest_${quest.id}_${Date.now()}`,
          title: projectTitle,
          config: initialConfig,
          updatedAt: new Date().toISOString()
        };
        guestProjects.push(existing);
        localStorage.setItem('aiquest_guest_projects', JSON.stringify(guestProjects));
      }

      if (onSelectProject) {
        onSelectProject(existing.id, existing.title, existing.config, quest.id);
      } else {
        navigate(`/workspace/${existing.id}`, {
          state: {
            projectId: existing.id,
            projectTitle: existing.title,
            initialConfigJson: existing.config,
            questId: quest.id
          }
        });
      }
      return;
    }

    // Clerk Mode quest routing
    try {
      const token = await getToken();
      
      // Fetch projects to find if it exists
      const responseList = await fetch(`${API_URL}/api/projects`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      let existing = null;
      if (responseList.ok) {
        const data = await responseList.json();
        existing = (data.projects || []).find((p: any) => p.title === projectTitle);
      }

      if (existing) {
        if (onSelectProject) {
          onSelectProject(existing.id, existing.title, existing.config, quest.id);
        } else {
          navigate(`/workspace/${existing.id}`, {
            state: {
              projectId: existing.id,
              projectTitle: existing.title,
              initialConfigJson: existing.config,
              questId: quest.id
            }
          });
        }
        return;
      }

      const response = await fetch(`${API_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: projectTitle,
          config: initialConfig
        })
      });

      if (response.ok) {
        const created = await response.json();
        const projectData = created.project || created;
        if (onSelectProject) {
          onSelectProject(projectData.id, projectData.title, projectData.config, quest.id);
        } else {
          navigate(`/workspace/${projectData.id}`, {
            state: {
              projectId: projectData.id,
              projectTitle: projectData.title,
              initialConfigJson: projectData.config,
              questId: quest.id
            }
          });
        }
      } else {
        setError('Failed to instantiate quest framework.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection timeout when spawning quest node.');
    }
  };

  const companionMood = profile.avatar === 'NEURAL-SHIELD' ? 'neutral' : 'happy';

  // Floating world islands matching requested path coordinates & adventure trail:
  // Village -> Forest -> Canyon -> City -> Mountain -> Galaxy
  const worlds = [
    {
      id: 1,
      title: 'Prompt Village',
      image: '/2dassets/world-prompt-village.png',
      missionsText: '0/3 Missions',
      x: '4%',
      y: '10%',
      width: '17%',
      unlocked: true,
      label: 'WORLD 1'
    },
    {
      id: 2,
      title: 'Logic Forest',
      image: '/2dassets/world-logic-forest.png',
      missionsText: '0/3 Missions',
      x: '18%',
      y: '50%',
      width: '17%',
      unlocked: false,
      label: 'WORLD 2'
    },
    {
      id: 3,
      title: 'Memory Castle',
      image: '/2dassets/world-code-canyon.png',
      missionsText: '0/3 Missions',
      x: '32%',
      y: '1%',
      width: '17%',
      unlocked: false,
      label: 'WORLD 3'
    },
    {
      id: 4,
      title: 'Agent City',
      image: '/2dassets/world-agent-city.png',
      missionsText: '0/3 Missions',
      x: '46%',
      y: '36%',
      width: '21%', // Keep largest relatively
      unlocked: false,
      label: 'WORLD 4'
    },
    {
      id: 5,
      title: 'RAG Station',
      image: '/2dassets/world-model-mountain.png',
      missionsText: '0/3 Missions',
      x: '62%',
      y: '8%',
      width: '18%',
      unlocked: false,
      label: 'WORLD 5'
    },
    {
      id: 6,
      title: 'Creator Portal',
      image: '/2dassets/world-ai-galaxy.png',
      missionsText: 'Final World',
      x: '78%',
      y: '48%',
      width: '18%',
      unlocked: false,
      label: 'WORLD 6'
    }
  ];

  const adminSessionStr = localStorage.getItem('aiquest_admin_session');
  const adminSession = adminSessionStr ? JSON.parse(adminSessionStr) : null;
  const userEmail = user?.emailAddresses?.[0]?.emailAddress || user?.email;
  const isSupervisorAccount = userEmail?.trim().toLowerCase() === 'madhavkalra2005@gmail.com';
  const isAdminUser = !isGuest && (isSupervisorAccount || (!!adminSession?.token && adminSession.email === userEmail));
  const currentWorldObj = worlds.find(w => w.id === selectedWorld);
  const isSelectedWorldUnlocked = currentWorldObj ? (currentWorldObj.id === 1 || completedQuests.includes(`w${currentWorldObj.id - 1}-m3`) || isAdminUser) : false;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080B15] flex flex-col items-center justify-center font-mono text-xs uppercase tracking-widest text-[#9CA3AF]">
        <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin mb-4"></div>
        Syncing Cognitive Channels...
      </div>
    );
  }

  return (
    <div ref={dashboardRef} className={`h-screen font-body flex flex-col justify-between select-none relative overflow-hidden transition-colors duration-300 ${world6Started ? 'world6-fracturing' : ''} ${
      isDark ? 'bg-[#080B15]' : 'bg-gradient-to-br from-[#e0e7ff]/30 via-[#f1f5f9]/70 to-[#dbeafe]/20 text-[#1E293B]'
    }`}>

      {/* Explorer Ellie — first-visit guided tour */}
      {!world6Started && <GuideCharacter steps={dashboardTour} storageKey="aiquest_tour_dashboard" key={tourNonce} />}
      {world6Started && <World6Transition getToken={getToken} viewerName={isSupervisorAccount ? 'MADHAV KALRA' : (user?.fullName || user?.username || user?.firstName || 'EXPLORER')} />}

      {/* Immersive star matrix background inside dark theme */}
      {isDark ? (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:40px_40px]"></div>
          {/* Subtle animated grid */}
          <div className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(to_right,#6366F1_2px,transparent_2px),linear-gradient(to_bottom,#6366F1_2px,transparent_2px)] bg-[size:80px_80px]"></div>
          {/* Nebula glows */}
          <div className="absolute top-[20%] left-[20%] w-[600px] h-[600px] rounded-full bg-primary/10 blur-[130px] pointer-events-none animate-pulse" style={{ animationDuration: '8s' }}></div>
          <div className="absolute bottom-[10%] right-[10%] w-[500px] h-[500px] rounded-full bg-cyber-cyan/6 blur-[110px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }}></div>
          
          {/* Floating tiny particles / stars */}
          {[...Array(30)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-white opacity-[0.4]"
              style={{
                width: Math.random() * 2 + 1 + 'px',
                height: Math.random() * 2 + 1 + 'px',
                top: Math.random() * 100 + '%',
                left: Math.random() * 100 + '%',
              }}
              animate={{
                y: [0, -40, 0],
                opacity: [0.2, 0.6, 0.2]
              }}
              transition={{
                duration: Math.random() * 6 + 4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: Math.random() * 3
              }}
            />
          ))}
        </div>
      ) : (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute inset-0 opacity-[0.25] bg-[linear-gradient(to_right,#E2E8F0_1px,transparent_1px),linear-gradient(to_bottom,#E2E8F0_1px,transparent_1px)] bg-[size:40px_40px]"></div>
          <div className="absolute inset-0 opacity-[0.1] bg-[linear-gradient(to_right,#CBD5E1_2px,transparent_2px),linear-gradient(to_bottom,#CBD5E1_2px,transparent_2px)] bg-[size:80px_80px]"></div>
          <div className="absolute top-[10%] left-[20%] w-[600px] h-[600px] rounded-full bg-indigo-100/40 blur-[140px] pointer-events-none"></div>
          <div className="absolute bottom-[20%] right-[10%] w-[500px] h-[500px] rounded-full bg-blue-100/30 blur-[130px] pointer-events-none"></div>
        </div>
      )}

      {/* Floating Error Alert */}
      {error && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 border border-error bg-error/10 p-3 text-error text-xs font-mono uppercase tracking-wider rounded-xl z-50 animate-bounce">
          ⚠️ {error}
        </div>
      )}

      {/* Top Navigation */}
      <header className={`px-3 sm:px-5 py-2 lg:py-2.5 flex items-center gap-2 lg:gap-3 relative z-20 transition-all border-b min-w-0 ${
        isDark ? 'bg-[#080B15]/92 border-white/5 shadow-[0_4px_30px_rgba(0,0,0,0.5)]' : 'bg-white/75 border-black/5 shadow-sm'
      } backdrop-blur-md`}>
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <div className="relative w-8 h-8 lg:w-9 lg:h-9 flex items-center justify-center shrink-0">
            {/* Glowing backdrop circle */}
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-[6px] animate-pulse" />
            <img 
              src="/2dassets/logo.png" 
              alt="AIQuest Logo" 
              className="w-full h-full object-contain relative z-10 filter drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" 
            />
          </div>
          <span className={`lg:hidden xl:inline font-headline text-lg lg:text-xl font-black tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r ${
            isDark ? 'from-white via-indigo-100 to-cyber-cyan' : 'from-[#0A0E17] via-indigo-950 to-primary'
          }`}>
            AIQUEST<span className="text-primary">_</span>
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="hidden lg:flex flex-1 min-w-0 items-center justify-center">
          <nav className="flex items-center gap-1 xl:gap-1.5 min-[1700px]:gap-2.5 min-w-0" data-tour="tabs">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: '/2dassets/tab_dashboard.png', glow: 'rgba(6,182,212,0.45)' },
              { id: 'learn', label: 'Learn', icon: '/2dassets/tab_learn.png', glow: 'rgba(168,85,247,0.45)' },
              { id: 'ellie', label: 'Ask Ellie', icon: '/guider/pose-wave.png', glow: 'rgba(6,182,212,0.5)' },
              { id: 'studio', label: 'Studio', icon: '/2dassets/icon-spellbook.png', glow: 'rgba(16,185,129,0.45)' },
              { id: 'leaderboard', label: 'Leaderboard', icon: '/2dassets/tab_leaderboard.png', glow: 'rgba(236,72,153,0.45)' },
              { id: 'shop', label: 'Shop', icon: '/2dassets/tab_shop.png', glow: 'rgba(245,158,11,0.45)' },
              { id: 'achievements', label: 'Achievements', icon: '/2dassets/tab_achievements.png', glow: 'rgba(99,102,241,0.45)' }
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { synthAudio.playClick(); navigate(tab.id === 'dashboard' ? '/dashboard' : `/dashboard/${tab.id}`); }}
                  title={tab.label}
                  className={`h-8 lg:h-9 px-1.5 xl:px-2 min-[1700px]:px-3.5 font-headline text-[9.5px] xl:text-[10px] font-black uppercase tracking-normal min-[1700px]:tracking-wide rounded-lg transition-all border flex items-center gap-1.5 min-[1700px]:gap-2 relative shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-primary to-[#4f46e5] border-[#818cf8] text-white shadow-[0_0_15px_rgba(99,102,241,0.45)]'
                      : (isDark ? 'bg-black/40 border-white/5 text-text-secondary hover:text-white hover:bg-black/60' : 'bg-slate-200/50 border-black/5 text-gray-500 hover:bg-slate-200 text-black hover:shadow-sm')
                  }`}
                >
                  {/* Glowing background container for tab icon */}
                  <div className="relative w-5 h-5 min-[1700px]:w-6 min-[1700px]:h-6 hidden xl:flex items-center justify-center shrink-0">
                    <div 
                      className="absolute inset-0 rounded-full blur-[6px] opacity-75"
                      style={{
                        background: `radial-gradient(circle, ${tab.glow} 0%, transparent 70%)`
                      }}
                    />
                    <img 
                      src={tab.icon} 
                      alt={tab.label} 
                      className="w-4.5 h-4.5 lg:w-5.5 lg:h-5.5 object-contain relative z-10 filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)]" 
                    />
                  </div>
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        
        {/* Right HUD Pills */}
        <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-1.5 min-[1700px]:gap-2.5 shrink-0 min-w-0" data-tour="hud">
          {/* Coin Counter Pill */}
          <motion.div
            whileHover={{ scale: 1.04 }}
            data-tour="coins"
            className={`inline-flex items-center gap-1.5 px-2 min-[1700px]:px-3 h-8 lg:h-9 border rounded-lg font-headline text-[10px] font-black uppercase transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] shrink-0 ${
              isDark ? 'bg-black/50 border-yellow-500/35 text-yellow-400 shadow-[0_0_15px_rgba(245,158,11,0.25)]' : 'bg-yellow-500/10 border-yellow-500/40 text-yellow-600'
            }`}
          >
            <img src="/2dassets/coin-stack.png" alt="coins" className="w-4.5 h-4.5 lg:w-5 lg:h-5 object-contain shrink-0" />
            <span>{profile.coins} <span className="hidden min-[1700px]:inline">Coins</span></span>
          </motion.div>

          {/* XP Counter Pill */}
          <motion.div
            whileHover={{ scale: 1.04 }}
            data-tour="xp"
            className={`inline-flex items-center gap-1.5 px-2 min-[1700px]:px-3 h-8 lg:h-9 border rounded-lg font-headline text-[10px] font-black uppercase transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] shrink-0 ${
              isDark ? 'bg-black/50 border-primary/30 text-cyber-cyan shadow-[0_0_15px_rgba(99,102,241,0.25)]' : 'bg-indigo-50 border-primary/40 text-primary'
            }`}
          >
            <img src="/2dassets/xp-badge-purple-blue.png" alt="xp" className="w-4.5 h-4.5 lg:w-5 lg:h-5 object-contain shrink-0" />
            <span>{profile.xp} <span className="hidden min-[1700px]:inline">XP</span></span>
          </motion.div>

          {/* Guided Tour button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => { synthAudio.playClick(); replayTour(); }}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 lg:px-3 h-8 lg:h-9 border rounded-lg font-headline text-[10px] font-black uppercase tracking-wide transition-all shrink-0 ${
              isDark
                ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/15 border-amber-500/40 text-amber-300 hover:shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                : 'bg-amber-50 border-amber-400/50 text-amber-600 hover:shadow-sm'
            }`}
            title="Meet Explorer Ellie and tour the dashboard"
          >
            <span className="text-sm">🧭</span>
            <span className="hidden min-[1700px]:inline">Guided Tour</span>
          </motion.button>

          {/* Theme Switcher slider */}
          <button
            onClick={onToggleTheme}
            className={`w-12 lg:w-15 h-7 lg:h-8 rounded-full p-1 transition-all border shrink-0 ${
              isDark ? 'bg-black/50 border-white/10' : 'bg-slate-200 border-black/10'
            } flex items-center relative overflow-hidden`}
          >
            <motion.div
              layout
              className={`w-5 h-5 lg:w-6 lg:h-6 rounded-full flex items-center justify-center text-[10px] shadow-md ${
                isDark ? 'bg-primary text-cyber-cyan ml-auto' : 'bg-white text-yellow-500'
              }`}
            >
              {isDark ? '🌙' : '☀️'}
            </motion.div>
          </button>

          {/* Notifications bell */}
          <div className="relative shrink-0 flex items-center">
            <button 
              onClick={() => { synthAudio.playClick(); setShowNotifications(!showNotifications); }}
              className="relative cursor-pointer hover:scale-110 transition-all shrink-0 flex items-center bg-transparent border-0 p-1"
            >
              <img src="/2dassets/notification-bell.png" alt="bell" className="w-5 h-5 lg:w-6 lg:h-6 object-contain" />
              {notificationsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-error text-white font-mono text-[8px] font-black w-4 h-4 lg:w-4.5 lg:h-4.5 rounded-full flex items-center justify-center border border-white dark:border-black shadow-md animate-bounce">
                  {notificationsCount}
                </span>
              )}
            </button>

            {/* Scroll Dropdown Container */}
            {showNotifications && (
              <>
                {/* Click outside shield */}
                <div 
                  className="fixed inset-0 z-40 cursor-default" 
                  onClick={() => setShowNotifications(false)}
                />
                
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-12 right-0 z-50 w-[570px] h-[380px] drop-shadow-2xl flex items-center justify-center pointer-events-auto"
                >
                  <img 
                    src="/2dassets/notification_board.png" 
                    alt="Parchment scroll board" 
                    className="w-full h-full object-contain absolute inset-0 select-none pointer-events-none" 
                  />
                  
                  {/* Parchment Text overlay */}
                  <div className="absolute top-[23%] bottom-[21%] left-[24%] right-[24%] flex flex-col justify-start text-[#4e3621] select-none text-left">
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-[#8a6847]/25 pb-1.5 mb-2.5 shrink-0">
                      <span className="font-headline text-[10px] font-black uppercase tracking-wider text-[#634227]">
                        ANNOUNCEMENTS
                      </span>
                      {notificationsCount > 0 && (
                        <button
                          onClick={() => { synthAudio.playClick(); setNotificationsCount(0); }}
                          className="font-mono text-[9px] font-black text-[#8a6847] hover:text-[#4e3621] hover:underline uppercase cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    
                    {/* Items List */}
                    <div 
                      className="h-[155px] overflow-y-auto space-y-3.5 pr-0.5 text-[12.5px] leading-relaxed select-text"
                      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                      {notificationsCount > 0 ? (
                        <>
                          <div className="hover:bg-[#8a6847]/5 p-1 rounded transition-colors">
                            <strong className="text-[#634227]">Explorer Badge Unlocked!</strong> Go to the Achievements tab to claim your reward.
                          </div>
                          <div className="hover:bg-[#8a6847]/5 p-1 rounded transition-colors">
                            <strong className="text-[#634227]">Daily Streak Active!</strong> You are keeping the learning fire burning today.
                          </div>
                          <div className="hover:bg-[#8a6847]/5 p-1 rounded transition-colors">
                            <strong className="text-[#634227]">Welcome Explorer!</strong> Ellie has prepared prompt challenges for you.
                          </div>
                        </>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center text-[#8a6847]/70 py-4 font-mono text-[9.5px] uppercase">
                          <span className="mt-1">All clear, explorer!</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </div>

          {/* Disconnect terminal */}
          <button 
            onClick={() => signOut()}
                  className="hidden lg:inline-flex h-8 lg:h-9 px-2 lg:px-3 font-headline font-bold text-[10px] tracking-wide uppercase rounded-lg border border-error/60 text-error hover:bg-error hover:text-white transition-all hover:shadow-[0_0_18px_rgba(239,68,68,0.45)] bg-transparent shrink-0 items-center justify-center gap-1.5"
          >
            <span className="min-[1700px]:hidden">🔌</span>
            <span className="hidden min-[1700px]:inline">DISCONNECT</span>
          </button>
        </div>
      </header>

      {/* Main Game Interface */}
      <main className="flex-grow p-6 relative z-10 grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-full px-6 md:px-8 w-full items-stretch overflow-hidden min-h-0">
        
        {/* Left Section: Student Profile HUD (Dashboard only) */}
        {activeTab === 'dashboard' && (
          <section 
            data-tour="profile" 
            className={`lg:col-span-1 h-full p-4.5 flex flex-col space-y-4 relative overflow-y-auto transition-all ${
              isDark 
                ? 'shadow-[0_16px_45px_0_rgba(0,0,0,0.5)]' 
                : 'bg-white/75 border border-[#e2e8f0] shadow-2xl rounded-3xl'
            } backdrop-blur-2xl`}
            style={isDark ? {
              background: 'linear-gradient(#0b101c, #0b101c) padding-box, linear-gradient(to bottom, #a855f7, #06b6d4, #ec4899) border-box',
              border: '1.5px solid transparent',
              borderRadius: '24px'
            } : undefined}
          >
            {/* Header Title & Edit button */}
            <div className="relative py-1 flex items-center justify-center shrink-0">
              <span className={`font-headline text-[10px] tracking-widest uppercase font-black ${isDark ? 'text-[#a5b4fc]/70' : 'text-indigo-950/85'}`}>
                PLAYER IDENTITY
              </span>
              <button
                onClick={() => { synthAudio.playClick(); navigate('/profile'); }}
                title="Edit Profile"
                className={`absolute right-1 w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
                  isDark 
                    ? 'border-white/10 bg-black/40 hover:bg-black/60 text-gray-400 hover:text-white' 
                    : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-black shadow-xs'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                </svg>
              </button>
            </div>

            {/* Centered Avatar Frame & Name Ribbon */}
            <div className="flex flex-col items-center justify-center relative py-1 shrink-0">
              
              <div className="relative group p-1 w-32 h-32 flex items-center justify-center">
                {/* Robot Companion inside the frame */}
                <div className="w-18 h-18 rounded-full overflow-hidden flex items-center justify-center bg-black/50 relative z-10">
                  <RobotCompanion size={54} mood={companionMood} skin={profile.avatar} />
                </div>
                {/* Avatar Frame Image Overlay */}
                <img 
                  src="/2dassets/avatar_frame.png" 
                  alt="Companion Avatar Frame" 
                  className="w-full h-full object-contain absolute inset-0 z-20 pointer-events-none filter drop-shadow-[0_0_12px_rgba(6,182,212,0.45)]" 
                />
              </div>

              {/* Gold Name Ribbon Overlay */}
              <div className="relative w-[230px] h-[58px] -mt-5 flex items-center justify-center select-none shrink-0 z-30">
                <img 
                  src="/2dassets/gold_ribbon.png" 
                  alt="Player gold ribbon name banner" 
                  className="w-full h-full object-contain absolute inset-0 pointer-events-none" 
                />
                <span className="font-headline text-[9px] sm:text-[9.5px] lg:text-[10px] font-black uppercase text-black z-10 mt-[2px] tracking-wider select-text truncate max-w-[65%] text-center">
                  {isGuest 
                    ? (user?.username || 'GUEST')
                    : (localStorage.getItem('aiquest_display_name') || user?.username || user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] || user?.email?.split('@')[0] || 'PLAYER')
                  }
                </span>
              </div>

              {/* AI Rank Pill */}
              <div className={`mt-3 px-3 py-1 border rounded-full flex items-center gap-1.5 shrink-0 shadow-xs transition-all ${
                isDark 
                  ? 'bg-black/40 border-white/5 shadow-[0_2px_8px_rgba(0,0,0,0.3)] text-cyber-cyan' 
                  : 'bg-indigo-50 border-indigo-100/70 text-indigo-700'
              }`}>
                <span className="text-[10px] shrink-0">🔮</span>
                <span className="font-headline text-[9.5px] font-black uppercase tracking-widest">
                  {profile.level}
                </span>
              </div>

              {/* Companion ID text */}
              <div className={`font-mono text-[8px] uppercase tracking-widest mt-2 flex items-center gap-1 shrink-0 ${
                isDark ? 'text-[#a5b4fc]/70' : 'text-indigo-950/70 font-semibold'
              }`}>
                ⚔️ COMPANION ID: {profile.avatar}
              </div>
            </div>

            {/* Streak & Badges Earned Grid */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 shrink-0">
              <div className={`p-3 border rounded-xl text-center flex flex-col items-center justify-center relative overflow-hidden transition-all hover:scale-105 ${
                isDark ? 'bg-black/40 border-white/5 text-white shadow-inner' : 'bg-slate-100/60 border-slate-200 text-black shadow-sm'
              }`}>
                <img src="/2dassets/icon-campfire.png" alt="campfire" className="w-8 h-8 object-contain animate-pulse" />
                <span className="text-base font-black mt-1.5">7</span>
                <span className="text-[7.5px] font-mono uppercase tracking-wider text-text-secondary leading-none mt-1">DAY STREAK</span>
              </div>
              <div className={`p-3 border rounded-xl text-center flex flex-col items-center justify-center relative overflow-hidden transition-all hover:scale-105 ${
                isDark ? 'bg-black/40 border-white/5 text-white shadow-inner' : 'bg-slate-100/60 border-slate-200 text-black shadow-sm'
              }`}>
                <img src="/2dassets/xp-badge-gold.png" alt="badges" className="w-8 h-8 object-contain" />
                <span className="text-base font-black mt-1.5">12</span>
                <span className="text-[7.5px] font-mono uppercase tracking-wider text-text-secondary leading-none mt-1">BADGES EARNED</span>
              </div>
            </div>

            {/* Level & XP Progression HUD */}
            <div className={`space-y-2 pt-2 border-t transition-colors shrink-0 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <div className="flex justify-between items-end font-mono text-[9px] font-black text-text-secondary">
                <span className={`text-[10px] font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>LEVEL 3</span>
                <div className="text-right flex flex-col leading-tight">
                  <span className={isDark ? 'text-text-secondary' : 'text-slate-600'}>{profile.xp} / 1000 XP</span>
                  <span className="text-[7px] text-gray-500 font-bold uppercase tracking-wider">TO NEXT LEVEL</span>
                </div>
              </div>
              
              {/* Glowing XP Progress Bar */}
              <div className={`w-full border h-3 overflow-hidden relative rounded-xl p-0.5 transition-all ${
                isDark ? 'bg-black/60 border-white/10' : 'bg-slate-100 border-slate-300 shadow-inner'
              }`}>
                <div 
                  className="bg-gradient-to-r from-primary via-secondary to-cyber-cyan h-full rounded-lg transition-all duration-700 relative shadow-[0_0_15px_rgba(99,102,241,0.7)]"
                  style={{ width: `${Math.min((profile.xp / 1000) * 100, 100)}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
            </div>

            {/* Mascot Live Dialogue Bubbles */}
            <div className="flex flex-col space-y-1 pt-1 shrink-0">
              <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-indigo-400 pl-1">HUD MESSAGE</span>
              <div className={`p-3 text-center font-mono text-[8.5px] uppercase leading-relaxed rounded-xl border relative transition-all ${
                isDark 
                  ? 'border-cyber-cyan/20 bg-black/40 text-cyber-cyan shadow-[0_0_12px_rgba(6,182,212,0.1)]' 
                  : 'border-indigo-100 bg-indigo-50/50 text-indigo-950 font-semibold'
              }`}>
                "WELCOME BACK, PLAYER. THE STREAM CORE CHANNELS ARE SYNCED."
              </div>
            </div>

            {/* Coins & XP Grid */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 shrink-0">
              <div className={`p-2.5 border rounded-xl text-center flex flex-col items-center justify-center relative overflow-hidden transition-all hover:scale-105 ${
                isDark ? 'bg-black/40 border-white/5 text-white shadow-inner' : 'bg-slate-100/60 border-slate-200 text-black shadow-sm'
              }`}>
                <div className="flex items-center gap-1.5">
                  <img src="/2dassets/coin-stack.png" alt="coins" className="w-5 h-5 object-contain" />
                  <span className="text-base font-headline font-black text-yellow-500">{profile.coins}</span>
                </div>
                <span className="text-[7px] font-mono uppercase tracking-widest text-text-secondary mt-1">COINS</span>
              </div>
              <div className={`p-2.5 border rounded-xl text-center flex flex-col items-center justify-center relative overflow-hidden transition-all hover:scale-105 ${
                isDark ? 'bg-black/40 border-white/5 text-white shadow-inner' : 'bg-slate-100/60 border-slate-200 text-black shadow-sm'
              }`}>
                <div className="flex items-center gap-1.5">
                  <img src="/2dassets/xp-badge-purple-blue.png" alt="xp" className="w-5 h-5 object-contain" />
                  <span className="text-base font-headline font-black text-cyber-cyan">{profile.xp}</span>
                </div>
                <span className="text-[7px] font-mono uppercase tracking-widest text-text-secondary mt-1">XP POINTS</span>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'dashboard' ? (
          <>
            {/* Center Section: World Select Tactical Map */}
            <section data-tour="map" className={`transition-all duration-350 ${selectedWorld ? 'lg:col-span-2' : 'lg:col-span-3'} h-full p-4 flex flex-col justify-between relative game-card border ${
              isDark 
                ? 'bg-[#0b101c]/75 border-white/5 shadow-[0_16px_45px_0_rgba(0,0,0,0.4)]' 
                : 'bg-white/70 border-[#e2e8f0] shadow-2xl rounded-3xl'
            } backdrop-blur-2xl overflow-hidden`}>

              {/* Tactical map header */}
              <div className="flex justify-between items-start shrink-0 pt-1 z-10 relative">
                <div>
                  <h3 className={`font-headline text-sm font-black uppercase flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-black'}`}>
                    📍 QUEST MAP
                  </h3>
                  <p className="font-mono text-xs md:text-sm text-[#6366F1] dark:text-cyber-cyan uppercase font-extrabold tracking-widest mt-1">
                    📌 Your AI Learning Journey
                  </p>
                </div>
                
                <button className={`px-3 py-1.5 font-headline text-[8.5px] font-bold uppercase tracking-widest rounded-lg border flex items-center gap-1 ${
                  isDark ? 'bg-black/50 border-white/10 text-white hover:bg-black/70' : 'bg-slate-200/50 border-black/5 text-gray-700 hover:bg-slate-250'
                }`}>
                  ⚙️ WORLD SELECT
                </button>
              </div>

              {/* Map viewport - zoomed into map with minimal 6% padding */}
              <div className={`my-3 border rounded-2xl flex-grow min-h-0 h-full relative overflow-hidden transition-all p-3 lg:p-4 ${
                isDark ? 'border-white/5 bg-black/60 shadow-inner' : 'border-slate-250 bg-indigo-50/15 shadow-sm'
              }`}>
                {/* Ambient cloud layers floating in space */}
                <motion.img 
                  src="/2dassets/cloud-large.png" 
                  alt="cloud" 
                  className="absolute pointer-events-none opacity-[0.22] w-48 z-0"
                  animate={{ left: ['-25%', '125%'] }}
                  transition={{ repeat: Infinity, duration: 32, ease: 'linear' }}
                  style={{ top: '10%', position: 'absolute' }}
                />
                {/* Cloud coming from right to left */}
                <motion.img 
                  src="/2dassets/cloud-large-2.png" 
                  alt="cloud" 
                  className="absolute pointer-events-none opacity-[0.25] w-52 z-0"
                  animate={{ left: ['125%', '-25%'] }}
                  transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
                  style={{ top: '30%', position: 'absolute' }}
                />
                <motion.img 
                  src="/2dassets/cloud-medium.png" 
                  alt="cloud" 
                  className="absolute pointer-events-none opacity-[0.25] w-36 z-0"
                  animate={{ left: ['125%', '-25%'] }}
                  transition={{ repeat: Infinity, duration: 38, ease: 'linear' }}
                  style={{ top: '50%', position: 'absolute' }}
                />
                <motion.img 
                  src="/2dassets/cloud-small.png" 
                  alt="cloud" 
                  className="absolute pointer-events-none opacity-[0.20] w-24 z-0"
                  animate={{ left: ['-25%', '125%'] }}
                  transition={{ repeat: Infinity, duration: 25, ease: 'linear' }}
                  style={{ top: '75%', position: 'absolute' }}
                />

                {/* Glowing neon path connectors between coordinates using the supplied path-neon PNG assets */}
                <img 
                  src="/2dassets/path-neon-4.png" 
                  alt="path" 
                  className="absolute pointer-events-none opacity-85 z-0 animate-pulse" 
                  style={{ left: '10%', top: '22%', width: '12%', transform: 'scaleY(-1) rotate(10deg)' }} 
                />
                <img 
                  src="/2dassets/path-neon-4.png" 
                  alt="path" 
                  className="absolute pointer-events-none opacity-85 z-0 animate-pulse" 
                  style={{ left: '23%', top: '24%', width: '12%', transform: 'rotate(-15deg)' }} 
                />
                <img 
                  src="/2dassets/path-neon-4.png" 
                  alt="path" 
                  className="absolute pointer-events-none opacity-85 z-0 animate-pulse" 
                  style={{ left: '38%', top: '16%', width: '12%', transform: 'scaleY(-1) rotate(15deg)' }} 
                />
                <img 
                  src="/2dassets/path-neon-3.png" 
                  alt="path" 
                  className="absolute pointer-events-none opacity-85 z-0 animate-pulse" 
                  style={{ left: '52%', top: '16%', width: '14%', transform: 'rotate(-20deg)' }} 
                />
                <img 
                  src="/2dassets/path-neon-2.png" 
                  alt="path" 
                  className="absolute pointer-events-none opacity-85 z-0 animate-pulse" 
                  style={{ left: '68%', top: '20%', width: '12%', transform: 'rotate(40deg)' }} 
                />

                {/* Interactive World Map Islands */}
                {worlds.map((w) => {
                  const active = selectedWorld === w.id;
                  const completed = completedQuests.filter(q => q.startsWith(`w${w.id}-`)).length;
                  const isUnlocked = w.id === 1 || completedQuests.includes(`w${w.id - 1}-m3`) || isAdminUser; // World 1 is unlocked, or previous world complete

                  return (
                    <div
                      key={w.id}
                      className="absolute z-10 flex flex-col items-center cursor-pointer select-none"
                      style={{ top: w.y, left: w.x, width: w.width }}
                      onClick={() => {
                        synthAudio.playClick();
                        if (isUnlocked || w.id === 1) {
                          if (w.id === 6) launchWorld6();
                          else setSelectedWorld(w.id);
                        } else {
                          setError(`SECTOR SECURED. COMPLETE WORLDS TO ACCESS SECTOR ${w.id}.`);
                          setTimeout(() => setError(''), 3000);
                        }
                      }}
                    >
                      <motion.div
                        className="relative w-full"
                        animate={{
                          y: active ? [0, -10, 0] : [0, -6, 0]
                        }}
                        transition={{
                          repeat: Infinity,
                          duration: active ? 3.5 : 4.5,
                          ease: 'easeInOut',
                          delay: w.id * 0.4
                        }}
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {/* Ring glow outline for current world (Prompt Village) or active selection */}
                        {(active || (w.id === 1 && !completedQuests.includes('w1-m3'))) && (
                          <div className="absolute -inset-3 bg-gradient-to-tr from-primary via-indigo-400 to-cyber-cyan rounded-full blur-[14px] opacity-40 z-0 animate-pulse" />
                        )}
                        {active && (
                          <div className="absolute -inset-2 rounded-full border-2 border-primary/60 scale-105 z-0 animate-ping" style={{ animationDuration: '3s' }}></div>
                        )}
                        
                        {/* The physical PNG artwork (styled based on state) */}
                        <img 
                          src={w.image} 
                          alt={w.title} 
                          className={`w-full object-contain filter drop-shadow-[0_12px_22px_rgba(0,0,0,0.55)] transition-all ${
                            isUnlocked || w.id === 1 
                              ? 'opacity-100 brightness-100 hover:brightness-110 saturate-100' 
                              : 'opacity-60 brightness-[0.75] saturate-[0.4] blur-[0.2px]' // Adjusted visibility filter for dark/locked canyon
                          }`}
                        />

                        {/* Padlock lock symbol overlay on locked worlds */}
                        {!(isUnlocked || w.id === 1) && (
                          <div className="absolute inset-0 flex items-center justify-center z-10">
                            <div className="w-8 h-8 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white text-xs shadow-lg">
                              🔒
                            </div>
                          </div>
                        )}
                      </motion.div>

                      {/* Island description tag (outside artwork, never overlapping) */}
                      <div className={`${w.id === 3 ? '-mt-7 md:-mt-8' : 'mt-3'} px-3 py-2 text-center rounded-xl border transition-all shadow-lg backdrop-blur-sm relative z-10 min-w-[110px] ${
                        active 
                          ? 'bg-primary border-primary text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' 
                          : (isUnlocked || w.id === 1 
                            ? (isDark ? 'bg-slate-900/90 border-indigo-500/40 text-white' : 'bg-white border-indigo-150 text-black shadow-md')
                            : 'bg-black/85 border-transparent text-gray-500 opacity-60')
                      }`}>
                        <div className="text-[8.5px] md:text-[9.5px] font-mono font-bold tracking-widest text-[#a5b4fc]">{w.label}</div>
                        <div className="text-[11px] md:text-xs font-headline font-black uppercase truncate mt-0.5">{w.title}</div>
                        <div className="text-[8px] md:text-[9px] font-mono uppercase mt-0.5 text-cyber-cyan">{w.id === 6 ? 'ENTER THE FINALE' : `${completed}/3 Missions`}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Map bottom toolbar */}
              <div className="flex justify-between items-center shrink-0 pt-1 z-10 relative">
                <button onClick={() => { synthAudio.playClick(); replayTour(); }} className={`px-3 py-1.5 font-headline text-[8.5px] font-bold uppercase tracking-widest rounded-lg border flex items-center gap-1 ${
                  isDark ? 'bg-black/50 border-white/10 text-text-secondary hover:text-white' : 'bg-slate-200/50 border-black/10 text-slate-600 hover:bg-slate-250'
                }`}>
                  📖 HOW TO PLAY
                </button>

            {/* Centered Continue Journey primary glowing button */}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                synthAudio.playClick();
                setSelectedWorld(1);
              }}
              className="game-btn-primary px-6 py-3 text-[10px] rounded-xl flex items-center gap-2 shadow-[0_0_20px_rgba(99,102,241,0.5)]"
            >
              🚀 CONTINUE JOURNEY <span className="text-cyber-cyan">»</span>
            </motion.button>
          </div>
        </section>
        {selectedWorld && (
          <section className={`lg:col-span-1 h-full p-4 flex flex-col justify-between relative game-card border transition-all ${
            isDark 
              ? 'bg-[#0b101c]/75 border-white/5 shadow-[0_16px_45px_0_rgba(0,0,0,0.4)]' 
              : 'bg-white/70 border-[#e2e8f0] shadow-2xl rounded-3xl'
          } backdrop-blur-2xl overflow-hidden`}>

                <div className="space-y-4 flex-grow flex flex-col justify-between min-h-0 overflow-hidden">
                  {/* Missions List Header */}
                  <div className="pt-2 flex justify-between items-center">
                    <h4 className={`font-headline text-xs font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
                      🎯 TODAY'S MISSIONS
                    </h4>
                    <button 
                      onClick={() => setSelectedWorld(null)}
                      className="w-6 h-6 rounded-full flex items-center justify-center border border-slate-350 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 text-xs transition-all font-black text-text-primary"
                    >
                      ✕
                    </button>
                  </div>

                  {/* List entries container */}
                  <div className="space-y-4 flex-grow overflow-y-auto min-h-0 pr-1 mt-2">
                    {(() => {
                      const worldQuests = quests.filter(q => q.id.startsWith(`w${selectedWorld}-`));
                      if (worldQuests.length > 0) {
                        return worldQuests.map((quest, index) => {
                          const isCompleted = completedQuests.includes(quest.id);
                          const isUnlocked = index === 0 || completedQuests.includes(worldQuests[index - 1].id) || isAdminUser;

                          return (
                            <div 
                              key={quest.id} 
                              className={`border p-4.5 flex gap-4 rounded-2xl transition-all duration-250 relative overflow-hidden shadow-sm ${
                                isCompleted 
                                  ? 'border-success/35 bg-success/5 text-text-primary' 
                                  : isUnlocked 
                                    ? (isDark ? 'bg-dark-surface/80 border-white/5 hover:border-primary/45 hover:shadow-[0_0_15px_rgba(99,102,241,0.25)] text-text-primary' : 'bg-white border-[#e0e7ff] shadow hover:border-primary/45 hover:shadow-md')
                                    : 'opacity-40 bg-black/10 border-white/5 cursor-not-allowed' // ~40% opacity as requested
                              }`}
                            >
                              {/* Left: Illustration icon container */}
                              <div className={`shrink-0 flex items-center justify-center w-16 h-16 rounded-2xl border transition-all ${
                                isDark ? 'bg-black/40 border-white/10 shadow-inner' : 'bg-indigo-50/55 border-indigo-100 shadow-sm'
                              }`}>
                                {quest.id.endsWith('m1') && <img src="/2dassets/icon-spellbook.png" alt="spellbook" className="w-11 h-11 object-contain" />}
                                {quest.id.endsWith('m2') && <img src="/2dassets/icon-robot.png" alt="robot" className="w-11 h-11 object-contain" />}
                                {quest.id.endsWith('m3') && <img src="/2dassets/icon-spellbook.png" alt="spellbook" className="w-11 h-11 object-contain" />}
                              </div>

                              {/* Right: Info & Actions */}
                              <div className="flex-grow flex flex-col justify-between min-w-0">
                                <div className="flex justify-between items-start">
                                  <h5 className={`font-headline text-[13px] md:text-sm font-black uppercase truncate pr-1 ${isCompleted ? 'text-success' : (isDark ? 'text-white' : 'text-black')}`}>
                                    {quest.title}
                                  </h5>
                                  <span className="font-mono text-[9px] md:text-[10px] font-black text-yellow-500 bg-yellow-500/10 border border-yellow-500/25 px-2 py-0.5 rounded shrink-0 shadow-sm">
                                    +{quest.rewardXp} XP
                                  </span>
                                </div>
                                
                                <p className={`font-body text-xs mt-1 leading-relaxed truncate ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>
                                  {quest.description}
                                </p>

                                <div className="mt-4.5 pt-2.5 border-t border-slate-100 dark:border-white/5 flex justify-between items-center">
                                  <span className={`font-mono text-[9px] md:text-[10px] font-black tracking-wider ${isCompleted ? 'text-success' : isUnlocked ? 'text-primary' : 'text-gray-500'}`}>
                                    {isCompleted ? '🔓 COMPLETED' : isUnlocked ? '🚀 READY' : '🔒 LOCKED'}
                                  </span>
                                  {isUnlocked ? (
                                    <motion.button
                                      whileHover={{ scale: 1.06 }}
                                      whileTap={{ scale: 0.94 }}
                                      onClick={() => handleStartQuest(quest)}
                                      className="game-btn-primary px-4 py-1.5 text-[9.5px] rounded-lg font-black"
                                    >
                                      {isCompleted ? 'REPLAY' : 'LAUNCH'}
                                    </motion.button>
                                  ) : (
                                    <div className="text-xs text-gray-500 pr-2">🔒</div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        });
                      }
                      return isSelectedWorldUnlocked ? (
                        <div className="flex flex-col items-center justify-center text-center h-full py-14">
                          <div className="relative p-6 border-2 border-dashed border-[#00C853]/40 bg-[#00C853]/5 rounded-2xl max-w-sm">
                            <span className="block text-3xl mb-3">🔓</span>
                            <h4 className="font-headline text-xs font-black uppercase text-[#00C853] tracking-widest">[ SECTOR UNLOCKED ]</h4>
                            <p className="font-mono text-[9.5px] text-text-secondary uppercase mt-2.5 leading-relaxed">
                              Sector W{selectedWorld} ({currentWorldObj?.title}) is now fully unlocked! Prepare your nodes for the next coding campaigns.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center h-full py-14">
                          <div className="relative p-6 border-2 border-dashed border-error/40 bg-error/5 rounded-2xl max-w-sm">
                            <span className="block text-3xl mb-3">🔒</span>
                            <h4 className="font-headline text-xs font-black uppercase text-error tracking-widest">[ RESTRICTED SECTOR ]</h4>
                            <p className="font-mono text-[9.5px] text-text-secondary uppercase mt-2.5 leading-relaxed">
                              Sector W{selectedWorld} is offline. Complete current quests in World {selectedWorld ? selectedWorld - 1 : 1} to unlock access.
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Daily Bonus Progress Card matching reference */}
                  <div className={`p-4 border rounded-xl relative transition-all mt-4 ${
                    isDark ? 'bg-gradient-to-r from-yellow-500/5 to-primary/5 border-yellow-500/25 shadow-inner' : 'bg-yellow-500/5 border-yellow-500/40 shadow-sm'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div className="flex items-start gap-2.5">
                        <span className="text-lg">🎁</span>
                        <div>
                          <h5 className="font-headline text-[9.5px] font-black uppercase text-yellow-500">DAILY BONUS</h5>
                          <p className="font-mono text-[7px] text-text-secondary uppercase mt-0.5">Complete all missions to earn</p>
                        </div>
                      </div>
                      <div className="font-mono text-[8px] font-black text-yellow-500 bg-yellow-500/10 border border-yellow-500/25 px-1.5 py-0.5 rounded shrink-0">
                        +100 XP
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3">
                      <div className="flex justify-between items-center font-mono text-[7.5px] text-text-secondary mb-1">
                        <span>BONUS PROGRESS</span>
                        <span>1/3 Completed</span>
                      </div>
                      <div className="w-full bg-black/30 border border-white/5 h-2 overflow-hidden relative rounded-full p-0.5">
                        <div className="bg-gradient-to-r from-yellow-500 to-amber-500 h-full rounded-full w-1/3 shadow-[0_0_8px_rgba(245,158,11,0.5)]"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="lg:col-span-4 h-full p-5 flex flex-col justify-between relative game-card border border-white/5 bg-[#0b101c]/75 backdrop-blur-2xl overflow-hidden rounded-3xl">
            {activeTab === 'learn' && (
              <LearnTab
                isDark={isDark}
                isAdmin={isAdminUser}
                userCoins={profile.coins}
                onUpdateCoins={(coins) => handleUpdateProfile({ coins })}
                completedQuests={completedQuests}
              />
            )}
            {activeTab === 'ellie' && <AskEllieTab isDark={isDark} userKey={String(user?.id || user?.username || 'guest')} />}
            {activeTab === 'studio' && (
              <GameStudioTab
                isDark={isDark}
                userXp={profile.xp}
                userCoins={profile.coins}
                onAward={(xp, coins) => handleUpdateProfile({ xp, coins })}
              />
            )}
            {activeTab === 'leaderboard' && (
              <LeaderboardTab
                isDark={isDark}
                currentUser={{
                  username: isGuest ? (user?.username || 'GUEST') : (user?.username || user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] || user?.email?.split('@')[0] || 'PLAYER'),
                  xp: profile.xp,
                  level: profile.level,
                  avatar: profile.avatar
                }}
                getToken={getToken}
                isGuest={isGuest}
              />
            )}
            {activeTab === 'shop' && (
              <ShopTab
                isDark={isDark}
                userCoins={profile.coins}
                currentAvatar={profile.avatar}
                onUpdateAvatar={(avatar) => handleUpdateProfile({ avatar })}
                onUpdateCoins={(coins) => handleUpdateProfile({ coins })}
                getToken={getToken}
                isGuest={isGuest}
              />
            )}
            {activeTab === 'achievements' && (
              <AchievementsTab
                isDark={isDark}
                isAdmin={isAdminUser}
                completedQuests={completedQuests}
                userXp={profile.xp}
                userCoins={profile.coins}
                onUpdateStats={(xp, coins) => handleUpdateProfile({ xp, coins })}
              />
            )}
          </section>
        )}
      </main>
    </div>
  );
}
