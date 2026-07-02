import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import RetroWorldMap from '../components/RetroWorldMap';
import RobotCompanion from '../components/RobotCompanion';
import { quests } from '../data/curriculum';
import { synthAudio } from '../utils/synthAudio';

interface Project {
  id: string;
  title: string;
  config: string;
  updatedAt: string;
}

interface DashboardPageProps {
  onSelectProject?: (projectId: string, title: string, configJson: string, questId?: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export default function DashboardPage({ onSelectProject, isDark, onToggleTheme }: DashboardPageProps) {
  const navigate = useNavigate();
  const { isGuest, user, getToken, signOut } = useAQuestAuth();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tab states
  const [activeTab, setActiveTab] = useState<'missions' | 'sandbox'>('missions');
  const [selectedWorld, setSelectedWorld] = useState(1);
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);

  // Sandbox project creation
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  // User Stats state
  const [profile, setProfile] = useState({
    xp: 35,
    coins: 120,
    level: 'AI Explorer',
    role: 'Prompt Apprentice',
    avatar: 'CORE-BOT'
  });

  // 1. Fetch completed quests and user stats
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
        const avatar = xp >= 150 ? 'NEURAL-SHIELD' : 'CORE-BOT';

        setProfile({ xp, coins, level, role, avatar });
        setLoading(false);
        return;
      }

      // Load Clerk Auth user progress
      try {
        const token = await getToken();
        const response = await fetch('http://localhost:5001/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setCompletedQuests(data.completedQuests || []);
          setProfile({
            xp: data.xp || 35,
            coins: data.coins || 120,
            level: data.level || 'AI Explorer',
            role: data.role || 'Prompt Apprentice',
            avatar: data.avatar || 'CORE-BOT'
          });
        }
      } catch (err) {
        console.error('Failed to load profile details:', err);
      }
    };

    fetchProgress();
  }, [isGuest, getToken]);

  // 2. Fetch Projects (sandbox and quest-persisted data)
  useEffect(() => {
    const fetchProjects = async () => {
      if (isGuest) {
        // Load Guest Mode local storage projects
        const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
        setProjects(guestProjects);
        setLoading(false);
        return;
      }

      // Load Clerk Mode database projects
      try {
        const token = await getToken();
        const response = await fetch('http://localhost:5001/api/projects', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setProjects(data.projects || []);
        } else {
          setError('Failed to retrieve schematics index.');
        }
      } catch (err: any) {
        console.error(err);
        setError('Error establishing database connection.');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [isGuest, getToken]);

  // 3. Quest execution handler
  const handleStartQuest = async (quest: any) => {
    synthAudio.playClick();
    const initialConfig = JSON.stringify(quest.initialConfig);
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
        setProjects(guestProjects);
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
      
      // Look for existing project with this title
      const existing = projects.find(p => p.title === projectTitle);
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

      const response = await fetch('http://localhost:5001/api/projects', {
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
        if (onSelectProject) {
          onSelectProject(created.id, created.title, created.config, quest.id);
        } else {
          navigate(`/workspace/${created.id}`, {
            state: {
              projectId: created.id,
              projectTitle: created.title,
              initialConfigJson: created.config,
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

  // 4. Create Sandbox Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    synthAudio.playClick();
    setCreating(true);

    const baseConfig = JSON.stringify({
      nodes: [
        { id: '1', type: 'input', position: { x: 80, y: 150 }, data: { label: 'INPUT: cats in outer space' } },
        { id: '2', type: 'prompt', position: { x: 300, y: 100 }, data: { label: 'PROMPT: Write a short story about {topic}.' } },
        { id: '3', type: 'llm', position: { x: 580, y: 150 }, data: { label: 'LLM: Gemini Flash' } }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2' },
        { id: 'e2-3', source: '2', target: '3' }
      ]
    });

    if (isGuest) {
      const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
      const newProj = {
        id: `sandbox_${Date.now()}`,
        title: `Sandbox: ${newTitle}`,
        config: baseConfig,
        updatedAt: new Date().toISOString()
      };
      guestProjects.push(newProj);
      localStorage.setItem('aiquest_guest_projects', JSON.stringify(guestProjects));
      setProjects(guestProjects);
      setNewTitle('');
      setCreating(false);
      return;
    }

    // Clerk Mode DB creation
    try {
      const token = await getToken();
      const response = await fetch('http://localhost:5001/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: `Sandbox: ${newTitle}`,
          config: baseConfig
        })
      });

      if (response.ok) {
        const created = await response.json();
        setProjects(prev => [...prev, created]);
        setNewTitle('');
      } else {
        setError('Creation rejected.');
      }
    } catch (err: any) {
      setError(err.message || 'Link failed.');
    } finally {
      setCreating(false);
    }
  };

  // 5. Delete Project
  const handleDeleteProject = async (projectId: string) => {
    synthAudio.playClick();
    if (!window.confirm('Delete this pipeline schematic permanently?')) return;

    if (isGuest) {
      const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
      const filtered = guestProjects.filter((p: any) => p.id !== projectId);
      localStorage.setItem('aiquest_guest_projects', JSON.stringify(filtered));
      setProjects(filtered);
      return;
    }

    try {
      const token = await getToken();
      const response = await fetch(`http://localhost:5001/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        setError('Server rejected deletion request.');
        return;
      }

      setProjects(projects.filter(p => p.id !== projectId));
    } catch (err: any) {
      setError(err.message || 'DELETE EXCEPTION');
    }
  };

  const companionMood = profile.avatar === 'NEURAL-SHIELD' ? 'neutral' : 'happy';
  const sandboxProjects = projects.filter(p => !p.title.startsWith('MISSION: '));

  return (
    <div className={`min-h-screen font-body flex flex-col justify-between select-none relative overflow-hidden transition-colors duration-200 ${isDark ? 'bg-[#060913] text-[#efeff1]' : 'bg-[#f4f6fa] text-[#1e293b]'}`}>
      {/* Immersive star matrix background */}
      <div className={`absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(to_right,#312e81_1px,transparent_1px),linear-gradient(to_bottom,#312e81_1px,transparent_1px)] bg-[size:40px_40px]`}></div>

      {/* Sleek Game Header */}
      <header className={`px-6 py-4 flex justify-between items-center relative z-20 transition-all border-b ${isDark ? 'bg-[#090d16]/95 border-white/5 shadow-[0_4px_30px_rgba(0,0,0,0.5)]' : 'bg-white/90 border-black/5 shadow-sm'} backdrop-blur-md`}>
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-cyber-cyan flex items-center justify-center text-white font-black text-xl shadow-[0_0_15px_#6366F1]">
            ⚡
          </div>
          <span className={`font-headline text-2xl font-black tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r ${isDark ? 'from-white via-indigo-100 to-cyber-cyan' : 'from-black via-indigo-950 to-primary'}`}>
            AIQuest<span className="text-primary">_</span>
          </span>
        </div>
        
        <div className="flex items-center space-x-3">
          <button 
            onClick={onToggleTheme}
            className={`px-4 py-2 font-headline font-bold text-xs uppercase rounded-xl transition-all border ${isDark ? 'bg-black/40 hover:bg-white/5 text-cyber-cyan border-white/10 hover:shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'bg-white hover:bg-gray-100 text-primary border-black/10 hover:shadow-sm'}`}
          >
            {isDark ? '🌙 DARK THEME' : '☀️ LIGHT THEME'}
          </button>
          <button 
            onClick={() => signOut()}
            className="px-4 py-2 font-headline font-bold text-xs uppercase rounded-xl border border-error/50 text-error hover:bg-error hover:text-white transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] bg-transparent"
          >
            DISCONNECT
          </button>
        </div>
      </header>

      {/* Main Responsive Grid */}
      <main className="flex-grow p-6 relative z-10 grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-full px-6 md:px-8 w-full">
        
        {/* Left Section: Student Profile HUD */}
        <section className={`lg:col-span-1 lg:sticky lg:top-6 self-start p-5 flex flex-col space-y-5 relative game-card border transition-all ${isDark ? 'border-white/5' : 'bg-white border-black/5 shadow-md'}`}>
          <div className={`absolute -top-3 left-6 px-3 py-1 font-mono text-[8px] uppercase font-black rounded-full border tracking-widest bg-gradient-to-r from-primary to-cyber-cyan text-white border-transparent shadow-[0_0_10px_rgba(99,102,241,0.5)]`}>
            {isGuest ? 'STUDENT_MODE_ACTIVE' : 'COMPILER_ONLINE'}
          </div>

          {/* Access Credentials Card */}
          <div className={`p-4 rounded-2xl border transition-all mt-2 ${isDark ? 'bg-black/40 border-white/5' : 'bg-gray-100/60 border-gray-200'}`}>
            <span className={`block font-mono text-[8px] uppercase tracking-widest ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>// PILOT IDENTITY</span>
            <div className={`font-headline text-lg font-black uppercase truncate mt-0.5 ${isDark ? 'text-white' : 'text-black'}`}>
              {isGuest ? user?.username : user?.emailAddresses[0]?.emailAddress.split('@')[0]}
            </div>
            <div className="inline-flex items-center gap-1.5 bg-primary/20 text-white text-[9px] font-extrabold uppercase mt-2 px-3 py-1 rounded-lg border border-primary/45 shadow-[0_0_8px_rgba(99,102,241,0.2)]">
              🏆 LEVEL: {profile.role}
            </div>
          </div>

          {/* Holographic Companion Avatar */}
          <div className={`p-4 flex flex-col items-center justify-center relative rounded-2xl border transition-all ${isDark ? 'bg-black/20 border-white/5' : 'bg-gray-150 border-gray-200'}`}>
            <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-0.5 bg-success/20 border border-success/30 text-success font-mono text-[7px] uppercase rounded-full font-black shadow-[0_0_8px_rgba(16,185,129,0.3)]">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-ping"></span>
              ONLINE
            </div>
            
            <div className="relative group">
              <div className="absolute -inset-1.5 bg-gradient-to-tr from-primary via-secondary to-cyber-cyan rounded-full blur opacity-25 group-hover:opacity-40 transition duration-300"></div>
              <RobotCompanion size={110} mood={companionMood} />
            </div>

            <div className={`font-mono text-[9px] font-black uppercase mt-3 transition-colors text-primary dark:text-cyber-cyan`}>
              🛰️ COMPANION ID: {profile.avatar}
            </div>
          </div>

          {/* Mascot Live Dialogue Bubbles */}
          <div className={`p-3.5 text-center font-mono text-[9px] uppercase leading-relaxed rounded-xl border relative ${isDark ? 'bg-black/30 border-white/5 text-[#adadb8]' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
            <span className="absolute -top-2 left-4 px-1.5 bg-primary text-white text-[7px] font-bold rounded">HUD_MESSAGE</span>
            "Welcome back, Pilot. The Stream Core channels are synced."
          </div>

          {/* Level & XP Progression HUD */}
          <div className={`space-y-3 pt-4 border-t transition-colors ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex justify-between font-mono text-[9px] font-black text-text-secondary">
              <span>PILOT RANK</span>
              <span className="text-secondary tracking-widest font-extrabold">{profile.level.toUpperCase()}</span>
            </div>
            
            <div className={`w-full border h-5 overflow-hidden relative rounded-xl p-0.5 transition-all ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-100 border-gray-300'}`}>
              <div 
                className="bg-gradient-to-r from-primary via-secondary to-cyber-cyan h-full rounded-lg transition-all duration-700 relative shadow-[0_0_12px_#6366F1]"
                style={{ width: `${Math.min((profile.xp % 100), 100)}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
              </div>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] text-white font-extrabold tracking-widest drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {profile.xp % 100} / 100 XP TO ASCENSION
              </span>
            </div>

            {/* Coins Balance indicator */}
            <div className="flex justify-between items-center bg-yellow-500/10 border border-yellow-500/20 p-2.5 rounded-xl mt-3 transition-all">
              <span className="font-headline text-[9px] text-yellow-600 dark:text-yellow-500 font-bold tracking-widest">COIN BALANCE:</span>
              <span className="font-headline text-xs text-yellow-600 dark:text-yellow-500 font-black flex items-center gap-1">
                🪙 {profile.coins} COINS
              </span>
            </div>
          </div>
        </section>

        {/* Right Section: Active Projects Desk / Game Roadmaps */}
        <section className={`lg:col-span-3 p-6 flex flex-col justify-between relative game-card border transition-all ${isDark ? 'border-white/5' : 'bg-white border-black/5 shadow-md'}`}>
          <div className="absolute -top-3 left-6 px-3 py-1 font-mono text-[8px] uppercase font-black rounded-full border tracking-widest bg-gradient-to-r from-primary to-cyber-cyan text-white border-transparent shadow-[0_0_10px_rgba(99,102,241,0.5)]">
            AGENTS DESK CONSOLE
          </div>

          {/* Gamified Selector Tabs */}
          <div className={`flex space-x-3 border-b pb-4 mb-4 shrink-0 pt-2 transition-colors ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('missions'); }}
              className={`px-4 py-2 font-headline text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border flex items-center gap-1.5 ${
                activeTab === 'missions' 
                  ? 'game-btn-primary border-transparent text-white' 
                  : (isDark ? 'bg-black/30 border-white/10 text-text-secondary hover:text-white hover:bg-black/50' : 'bg-gray-150 border-black/10 text-gray-500 hover:bg-gray-250 text-black')
              }`}
            >
              🗺️ QUEST MAP ROADMAPS
            </button>
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('sandbox'); }}
              className={`px-4 py-2 font-headline text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border flex items-center gap-1.5 ${
                activeTab === 'sandbox' 
                  ? 'game-btn-primary border-transparent text-white' 
                  : (isDark ? 'bg-black/30 border-white/10 text-text-secondary hover:text-white hover:bg-black/50' : 'bg-gray-150 border-black/10 text-gray-500 hover:bg-gray-250 text-black')
              }`}
            >
              🛠️ SANDBOX CREATIVE DECKS
            </button>
          </div>

          {error && (
            <div className="border border-error p-3 bg-error/10 text-error font-mono text-xs uppercase font-bold mb-4 rounded-xl">
              ⚠️ {error}
            </div>
          )}

          {/* Tab 1: Curriculum Missions Roadmap */}
          {activeTab === 'missions' && (
            <div className="flex-grow flex flex-col justify-between overflow-y-auto">
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 flex-grow">
                {/* Visual Map rendering (left 3 cols) */}
                <div className={`xl:col-span-3 border p-2 flex items-center justify-center min-h-[300px] rounded-2xl transition-all ${isDark ? 'border-white/5 bg-black/40 shadow-inner' : 'border-gray-250 bg-gray-100 shadow-sm'} overflow-hidden relative`}>
                  <div className="absolute top-2 left-2 border border-white/10 bg-black/40 text-[7px] font-mono text-secondary px-1.5 py-0.5 rounded uppercase font-bold tracking-wider z-10">
                    Tactical World Map selector
                  </div>
                  <RetroWorldMap activeWorld={selectedWorld} isDark={isDark} onSelectWorld={(w) => { synthAudio.playClick(); setSelectedWorld(w); }} />
                </div>

                {/* Quests lists for Selected World (right 2 cols) */}
                <div className={`xl:col-span-2 flex flex-col justify-between border p-4 h-full overflow-y-auto rounded-2xl transition-all ${isDark ? 'border-white/5 bg-black/40' : 'border-gray-200 bg-gray-50 shadow-sm'}`}>
                  {selectedWorld === 1 ? (
                    <div className="space-y-4">
                      <div className="border-b border-white/10 pb-2 mb-2 flex justify-between items-center">
                        <div>
                          <h4 className={`font-headline text-[11px] font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>WORLD 1: PROMPT VILLAGE</h4>
                          <span className="font-mono text-[8px] text-primary uppercase font-bold">PROGRESS: {completedQuests.filter(q => q.startsWith('w1-')).length}/3 MISSIONS DONE</span>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                        {quests.map((quest, index) => {
                          const isCompleted = completedQuests.includes(quest.id);
                          const isUnlocked = index === 0 || completedQuests.includes(quests[index - 1].id);

                          return (
                            <div 
                              key={quest.id} 
                              className={`border p-3.5 flex flex-col justify-between rounded-xl transition-all duration-200 relative overflow-hidden ${
                                isCompleted 
                                  ? 'border-success/30 bg-success/5 text-text-primary' 
                                  : isUnlocked 
                                    ? (isDark ? 'bg-dark-surface/80 border-white/5 hover:border-primary/40 hover:shadow-[0_0_12px_rgba(99,102,241,0.15)] text-text-primary' : 'bg-white border-gray-200 shadow-sm hover:border-primary/45 hover:shadow-md')
                                    : 'opacity-40 bg-black/10 border-white/5 cursor-not-allowed'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-grow pr-2">
                                  <h5 className={`font-headline text-[10px] font-black uppercase flex items-center ${isCompleted ? 'text-success' : (isDark ? 'text-white' : 'text-black')}`}>
                                    {isCompleted && <span className="text-success mr-1">✅</span>}
                                    {quest.title}
                                  </h5>
                                  <p className={`font-body text-[8.5px] mt-1 leading-normal ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>{quest.description}</p>
                                </div>
                                <span className="font-mono text-[8px] font-extrabold text-yellow-500 bg-yellow-500/10 border border-yellow-500/20 px-1.5 py-0.5 rounded shrink-0">+{quest.rewardXp} XP</span>
                              </div>

                              <div className="mt-3 pt-2 border-t border-white/5 flex justify-between items-center">
                                <span className={`font-mono text-[8px] font-bold ${isCompleted ? 'text-success' : isUnlocked ? 'text-primary' : 'text-gray-500'}`}>
                                  {isCompleted ? '🔓 COMPLETED' : isUnlocked ? '🚀 UNLOCKED' : '🔒 LOCKED'}
                                </span>
                                {isUnlocked ? (
                                  <button
                                    onClick={() => handleStartQuest(quest)}
                                    className={`font-headline text-[9px] px-3.5 py-1 rounded-lg font-bold transition-all ${
                                      isCompleted 
                                        ? 'bg-secondary hover:bg-primary-hover text-white font-extrabold' 
                                        : 'game-btn-primary px-3.5 py-1 text-[9px] rounded-lg'
                                    }`}
                                  >
                                    {isCompleted ? 'REPLAY' : 'LAUNCH'}
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    className="font-headline text-[9px] uppercase px-3 py-1 bg-gray-250 dark:bg-black/40 text-gray-500 rounded-lg cursor-not-allowed"
                                  >
                                    LOCKED
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full py-10">
                      <div className="relative p-6 border-2 border-dashed border-error/40 bg-error/5 rounded-2xl max-w-sm shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                        <span className="block text-3xl mb-3">🔒</span>
                        <h4 className="font-headline text-xs font-black uppercase text-error tracking-widest">[ RESTRICTED SECTOR ]</h4>
                        <p className="font-mono text-[9px] text-text-secondary uppercase mt-2.5 leading-relaxed">
                          Sector W{selectedWorld} is offline. Complete current quests in World 1 to unlock access credentials.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Custom Sandbox Canvas */}
          {activeTab === 'sandbox' && (
            <div className="flex-grow flex flex-col justify-between overflow-y-auto">
              {/* Creator Card */}
              <div className={`p-4 mb-4 rounded-2xl border transition-all ${isDark ? 'bg-black/30 border-white/5' : 'bg-gray-50 border-gray-200'}`}>
                <h3 className={`font-headline text-xs font-black uppercase mb-2.5 ${isDark ? 'text-white' : 'text-black'}`}>Initialize Sandbox Canvas</h3>
                <form onSubmit={handleCreateProject} className="flex flex-col md:flex-row gap-3">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ENTER PIPELINE TITLE..."
                    required
                    className={`flex-grow border px-4 py-2 font-mono text-xs uppercase outline-none rounded-xl transition-all ${
                      isDark 
                        ? 'bg-black/40 border-white/10 text-cyber-cyan focus:border-primary' 
                        : 'bg-white border-gray-300 text-black focus:border-primary'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="game-btn-primary px-5 py-2 text-xs rounded-xl disabled:opacity-50"
                  >
                    {creating ? 'COMPILING...' : 'CREATE NEW CANVAS'}
                  </button>
                </form>
              </div>

              {/* Projects Grid Deck */}
              <div className="flex-grow overflow-y-auto space-y-3 max-h-[300px]">
                <h3 className={`font-headline text-xs font-black uppercase border-b pb-1 mb-2.5 ${isDark ? 'border-white/10 text-white' : 'border-gray-200 text-black'}`}>
                  Active schematic data decks
                </h3>

                {loading ? (
                  <div className="font-mono text-xs uppercase animate-pulse py-6 text-center text-text-secondary">
                    DOWNLOADING INDEXES...
                  </div>
                ) : sandboxProjects.length === 0 ? (
                  <div className={`border border-dashed p-6 text-center font-mono text-xs text-text-secondary uppercase rounded-xl ${isDark ? 'border-white/10' : 'border-gray-300'}`}>
                    NO SCHEMATICS FOUND. CONFIGURE A NEW DATA DECK ABOVE.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sandboxProjects.map((project) => (
                      <div 
                        key={project.id} 
                        className={`p-4 flex flex-col justify-between space-y-3 border rounded-xl transition-all duration-200 ${
                          isDark 
                            ? 'bg-black/40 border-white/5 hover:border-primary/40 hover:shadow-[0_0_12px_rgba(99,102,241,0.15)] text-text-primary' 
                            : 'bg-white border-gray-200 hover:border-primary/40 hover:shadow-md text-black'
                        }`}
                      >
                        <div>
                          <h4 className={`font-headline text-xs font-black uppercase tracking-wide truncate ${isDark ? 'text-white' : 'text-black'}`}>
                            {project.title.replace('Sandbox: ', '')}
                          </h4>
                          <p className={`font-mono text-[8px] uppercase mt-1 ${isDark ? 'text-text-secondary' : 'text-gray-400'}`}>
                            UPDATED: {new Date(project.updatedAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex space-x-2 pt-1">
                          <button
                            onClick={() => {
                              if (onSelectProject) {
                                onSelectProject(project.id, project.title, project.config);
                              } else {
                                navigate(`/workspace/${project.id}`, {
                                  state: {
                                    projectId: project.id,
                                    projectTitle: project.title,
                                    initialConfigJson: project.config
                                  }
                                });
                              }
                            }}
                            className="w-2/3 game-btn-primary py-2 text-[9px] rounded-lg"
                          >
                            LAUNCH
                          </button>
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className={`w-1/3 border font-headline text-[9px] uppercase py-2 tracking-widest rounded-lg transition-colors font-bold ${
                              isDark ? 'bg-black/20 border-error/50 text-error hover:bg-error hover:text-white' : 'bg-white border-error/50 text-error hover:bg-error hover:text-white'
                            }`}
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </section>

      </main>

      {/* Footer */}
      <footer className={`border-t py-sp-2 text-center font-mono text-[9px] relative z-10 uppercase tracking-widest transition-colors ${isDark ? 'border-border-color bg-[#090d16] text-text-secondary' : 'border-gray-200 bg-gray-50 text-gray-500'}`}>
        STREAM COMPILER channels online • system security active
      </footer>
    </div>
  );
}
