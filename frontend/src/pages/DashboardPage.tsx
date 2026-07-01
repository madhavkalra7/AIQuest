import { useState, useEffect } from 'react';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import RobotCompanion from '../components/RobotCompanion';
import RetroWorldMap from '../components/RetroWorldMap';
import { quests } from '../data/curriculum';
import { synthAudio } from '../utils/synthAudio';

interface ProjectData {
  id: string;
  title: string;
  config: string;
  updatedAt: string;
}

interface DashboardPageProps {
  onSelectProject: (projectId: string, projectTitle: string, configJson: string, questId?: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function DashboardPage({ onSelectProject, isDark = true, onToggleTheme }: DashboardPageProps) {
  const { isGuest, user, getToken, signOut } = useAQuestAuth();

  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [profile, setProfile] = useState({
    role: 'student',
    xp: 0,
    coins: 120,
    avatar: 'BOT-X11',
    level: 'AI Explorer'
  });
  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // New tab state and completed quests tracking
  const [activeTab, setActiveTab] = useState<'missions' | 'sandbox'>('missions');
  const [selectedWorld, setSelectedWorld] = useState<number>(1);
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);

  // Load user profile stats and projects
  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      if (isGuest) {
        // GUEST MODE: Read stats and projects locally from localStorage
        const signupRole = localStorage.getItem('aiquest_user_role') || 'student';
        const signupAvatar = localStorage.getItem('aiquest_user_avatar') || 'BOT-X11';
        const localXp = Number(localStorage.getItem('aiquest_user_xp') || '35');
        const localCoins = Number(localStorage.getItem('aiquest_user_coins') || '120');
        const localLevel = localStorage.getItem('aiquest_user_level') || 'AI Explorer';
        const localCompleted = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');

        setProfile({
          role: signupRole,
          avatar: signupAvatar,
          xp: localXp,
          coins: localCoins,
          level: localLevel
        });
        setCompletedQuests(localCompleted);

        const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
        setProjects(guestProjects);
        setLoading(false);
        return;
      }

      // CLERK MODE: Sync with Express + Mongoose Backend
      const token = await getToken();
      if (!token) {
        throw new Error('TOKEN_EXPIRED');
      }

      // Read temporary signup custom choices
      const signupRole = localStorage.getItem('aiquest_user_role') || 'student';
      const signupAvatar = localStorage.getItem('aiquest_user_avatar') || 'BOT-X11';
      const signupParentEmail = localStorage.getItem('aiquest_user_parent_email') || '';
      const localCompleted = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');

      const email = user?.emailAddresses[0]?.emailAddress || '';
      const username = email.split('@')[0].toUpperCase();

      // Sync profile details with backend database `/api/auth/sync`
      const syncRes = await fetch('http://localhost:5001/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          clerkId: user?.id || '',
          email,
          username,
          role: signupRole,
          avatar: signupAvatar,
          parentEmail: signupParentEmail || undefined,
          completedQuests: localCompleted
        })
      });

      if (syncRes.ok) {
        const syncData = await syncRes.json();
        setProfile(syncData.user);
        setCompletedQuests(syncData.user.completedQuests || []);
        
        // Clear local storage items on successful synchronization
        localStorage.removeItem('aiquest_user_role');
        localStorage.removeItem('aiquest_user_avatar');
        localStorage.removeItem('aiquest_user_parent_email');
        localStorage.removeItem('aiquest_completed_quests');
      } else {
        throw new Error('FAILED TO SYNC PROFILE');
      }

      // Fetch Projects from backend /api/projects
      const projectsRes = await fetch('http://localhost:5001/api/projects', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (projectsRes.ok) {
        const projectsData = await projectsRes.json();
        setProjects(projectsData.projects);
      } else {
        throw new Error('FAILED TO FETCH PROJECTS');
      }

      setLoading(false);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'DATABASE CONNECTION EXCEPTION');
    }
  };

  useEffect(() => {
    if (user || isGuest) {
      loadData();
    }
  }, [user, isGuest]);

  // Handle creating a new visual flow canvas configuration
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    synthAudio.playClick();

    // Starter configuration template (Input, Prompt, LLM blocks)
    const initialConfig = JSON.stringify({
      nodes: [
        { id: '1', type: 'input', position: { x: 100, y: 150 }, data: { label: 'Write a space story.' } },
        { id: '2', type: 'prompt', position: { x: 350, y: 150 }, data: { label: 'PROMPT: Generate an imaginative sci-fi story.' } },
        { id: '3', type: 'llm', position: { x: 600, y: 150 }, data: { label: 'LLM: Gemini Flash' } }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2' },
        { id: 'e2-3', source: '2', target: '3' }
      ]
    });

    if (isGuest) {
      setCreating(true);
      const newProj: ProjectData = {
        id: Math.random().toString(36).substring(2, 9),
        title: newTitle,
        config: initialConfig,
        updatedAt: new Date().toISOString()
      };
      const list = [...projects, newProj];
      localStorage.setItem('aiquest_guest_projects', JSON.stringify(list));
      setProjects(list);
      setNewTitle('');
      setCreating(false);
      onSelectProject(newProj.id, newProj.title, newProj.config);
      return;
    }

    try {
      setCreating(true);
      setError('');
      const token = await getToken();

      const response = await fetch('http://localhost:5001/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: newTitle,
          config: initialConfig
        })
      });

      if (!response.ok) {
        throw new Error('FAILED TO CREATE PROJECT RECORD');
      }

      const data = await response.json();
      setNewTitle('');
      setCreating(false);
      onSelectProject(data.project.id, data.project.title, data.project.config);
    } catch (err: any) {
      setCreating(false);
      setError(err.message || 'TRANSACTION COMPILER EXCEPTION');
    }
  };

  // Launch or Create quest project workspace
  const handleStartQuest = async (quest: typeof quests[0]) => {
    synthAudio.playClick();
    const questTitle = `MISSION: ${quest.title}`;
    
    const existing = projects.find(p => p.title === questTitle);
    if (existing) {
      onSelectProject(existing.id, existing.title, existing.config, quest.id);
      return;
    }

    const initialConfig = JSON.stringify(quest.starterGraph);

    if (isGuest) {
      const newProj: ProjectData = {
        id: Math.random().toString(36).substring(2, 9),
        title: questTitle,
        config: initialConfig,
        updatedAt: new Date().toISOString()
      };
      const list = [...projects, newProj];
      localStorage.setItem('aiquest_guest_projects', JSON.stringify(list));
      setProjects(list);
      onSelectProject(newProj.id, newProj.title, newProj.config, quest.id);
      return;
    }

    try {
      setError('');
      const token = await getToken();

      const response = await fetch('http://localhost:5001/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: questTitle,
          config: initialConfig
        })
      });

      if (!response.ok) {
        throw new Error('FAILED TO INITIALIZE MISSION GRAPH');
      }

      const data = await response.json();
      onSelectProject(data.project.id, data.project.title, data.project.config, quest.id);
    } catch (err: any) {
      setError(err.message || 'QUEST INITIALIZATION FAILED');
    }
  };

  // Handle deleting a project
  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('ARE YOU SURE YOU WANT TO FORMAT THIS DATA DECK?')) return;
    synthAudio.playClick();

    if (isGuest) {
      const list = projects.filter(p => p.id !== projectId);
      localStorage.setItem('aiquest_guest_projects', JSON.stringify(list));
      setProjects(list);
      return;
    }

    try {
      setError('');
      const token = await getToken();
      const response = await fetch(`http://localhost:5001/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('FAILED TO DELETE PROJECT');
      }

      setProjects(projects.filter(p => p.id !== projectId));
    } catch (err: any) {
      setError(err.message || 'DELETE EXCEPTION');
    }
  };

  const companionMood = profile.avatar === 'NEURAL-SHIELD' ? 'neutral' : 'happy';
  const sandboxProjects = projects.filter(p => !p.title.startsWith('MISSION: '));

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body flex flex-col justify-between select-none relative overflow-hidden">
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      {/* Header */}
      <header className="border-b-5 border-black px-sp-4 py-sp-3 flex justify-between items-center bg-white dark:bg-dark-slate relative z-10">
        <div className="font-headline text-3xl uppercase tracking-tight text-black dark:text-white">
          AIQuest<span className="text-cyber-cyan">_</span>
        </div>
        <div className="flex items-center space-x-sp-3">
          <button 
            onClick={onToggleTheme}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
          <button 
            onClick={() => signOut()}
            className="border-3 border-hot-pink bg-white dark:bg-black text-hot-pink px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-hot-pink hover:text-black transition-colors"
          >
            DISCONNECT_SESSION
          </button>
        </div>
      </header>

      {/* Main Grid View */}
      <main className="flex-grow p-sp-4 relative z-10 grid grid-cols-1 lg:grid-cols-4 gap-sp-4">
        
        {/* Left HUD Panel: Student Stats */}
        <section className="lg:col-span-1 border-5 border-black p-sp-4 bg-white dark:bg-black flex flex-col space-y-sp-4 relative">
          <div className="absolute -top-3 left-6 border-3 border-black bg-cyber-cyan px-2 py-0.5 font-mono text-[9px] text-black uppercase font-bold">
            {isGuest ? 'GUEST_STUDENT_HUD_DIAGNOSTICS' : 'STUDENT_HUD_DIAGNOSTICS'}
          </div>

          {/* Welcome User details */}
          <div>
            <div className="font-mono text-[10px] text-gray-500 uppercase">ACCESS NODE IDENTIFIER:</div>
            <div className="font-headline text-lg uppercase truncate text-cyber-cyan">
              {isGuest ? user?.username : user?.emailAddresses[0]?.emailAddress.split('@')[0]}
            </div>
            <div className="inline-block border-2 border-black bg-neon-purple px-2 py-0.5 font-mono text-[9px] text-white uppercase mt-1">
              ROLE: {profile.role}
            </div>
          </div>

          {/* Avatar rendering */}
          <div className="border-3 border-black p-sp-3 bg-gray-100 dark:bg-dark-slate flex flex-col items-center justify-center relative">
            <RobotCompanion size={110} mood={companionMood} />
            <div className="font-mono text-[11px] font-bold text-cyber-cyan uppercase mt-sp-2">
              {profile.avatar}
            </div>
            <div className="absolute top-2 right-2 border border-black bg-white dark:bg-black px-1.5 py-0.5 font-mono text-[8px] uppercase">
              ONLINE
            </div>
          </div>

          {/* Companion bubble */}
          <div className="border-3 border-black p-2 bg-yellow-100 dark:bg-gray-800 text-black dark:text-yellow-100 font-mono text-[10px] uppercase leading-tight relative">
            "COMPILER PIPELINE CHANNELS ARE ONLINE, INITIATE QUEST COMPRESSION!"
          </div>

          {/* XP & Level Section */}
          <div className="space-y-sp-2 pt-2 border-t-2 border-gray-300 dark:border-gray-800">
            <div className="flex justify-between font-mono text-[10px] font-bold">
              <span>LEVEL:</span>
              <span className="text-hot-pink">{profile.level}</span>
            </div>
            <div className="flex justify-between font-mono text-[10px] font-bold">
              <span>XP SCORE:</span>
              <span>{profile.xp} XP</span>
            </div>
            
            {/* XP progress slider bar */}
            <div className="w-full bg-gray-200 dark:bg-dark-slate border-2 border-black h-4 overflow-hidden relative">
              <div 
                className="bg-lime-green h-full border-r-2 border-black transition-all duration-500"
                style={{ width: `${Math.min((profile.xp % 100), 100)}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-black font-bold">
                {profile.xp % 100} / 100 to NEXT LVL
              </span>
            </div>

            <div className="flex justify-between items-center font-mono text-[10px] font-bold pt-1">
              <span>CREDITS BAL:</span>
              <span className="text-yellow-500">{profile.coins} COINS</span>
            </div>
          </div>
        </section>

        {/* Right Section: Active Projects Desk */}
        <section className="lg:col-span-3 border-5 border-black p-sp-4 bg-white dark:bg-black relative flex flex-col justify-between">
          <div className="absolute -top-3 left-6 border-3 border-black bg-hot-pink px-2 py-0.5 font-mono text-[9px] text-white uppercase font-bold">
            PROJECTS_WORKSPACE_CONSOLE
          </div>

          {/* Tab selectors */}
          <div className="flex border-b-5 border-black mb-sp-3">
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('missions'); }}
              className={`px-sp-3 py-sp-1 font-headline text-xs uppercase tracking-wider border-r-3 border-black transition-colors ${activeTab === 'missions' ? 'bg-cyber-cyan text-black' : 'bg-white dark:bg-black text-black dark:text-white hover:bg-gray-100 dark:hover:bg-dark-slate'}`}
            >
              [ QUEST_ROADMAP_MODE ]
            </button>
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('sandbox'); }}
              className={`px-sp-3 py-sp-1 font-headline text-xs uppercase tracking-wider transition-colors ${activeTab === 'sandbox' ? 'bg-cyber-cyan text-black' : 'bg-white dark:bg-black text-black dark:text-white hover:bg-gray-100 dark:hover:bg-dark-slate'}`}
            >
              [ SANDBOX_DECK_PLAYGROUND ]
            </button>
          </div>

          {error && (
            <div className="border-3 border-hot-pink p-sp-2 bg-white dark:bg-black text-hot-pink font-mono text-xs uppercase font-bold mb-sp-3">
              {error}
            </div>
          )}

          {/* Tab 1: Curriculum Missions Roadmap */}
          {activeTab === 'missions' && (
            <div className="flex-grow flex flex-col justify-between overflow-y-auto">
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-sp-3 flex-grow">
                {/* Visual Map rendering (left 3 cols) */}
                <div className="xl:col-span-3 border-3 border-black p-2 bg-gray-50 dark:bg-black flex items-center justify-center min-h-[250px]">
                  <RetroWorldMap activeWorld={selectedWorld} isDark={isDark} onSelectWorld={(w) => { synthAudio.playClick(); setSelectedWorld(w); }} />
                </div>

                {/* Quests lists for Selected World (right 2 cols) */}
                <div className="xl:col-span-2 flex flex-col justify-between border-3 border-black p-sp-3 bg-gray-100 dark:bg-dark-slate h-full overflow-y-auto">
                  {selectedWorld === 1 ? (
                    <div className="space-y-sp-3">
                      <div>
                        <h4 className="font-headline text-sm uppercase text-cyber-cyan">WORLD 1: PROMPT VILLAGE</h4>
                        <p className="font-mono text-[9px] text-gray-500 uppercase">PROGRESS: {completedQuests.filter(q => q.startsWith('w1-')).length}/3 MISSIONS COMPLETED</p>
                      </div>

                      <div className="space-y-sp-2">
                        {quests.map((quest, index) => {
                          const isCompleted = completedQuests.includes(quest.id);
                          const isUnlocked = index === 0 || completedQuests.includes(quests[index - 1].id);

                          return (
                            <div 
                              key={quest.id} 
                              className={`border-2 border-black p-sp-2 flex flex-col justify-between ${isCompleted ? 'bg-green-50 dark:bg-green-950/20 border-success' : isUnlocked ? 'bg-white dark:bg-black' : 'opacity-40 bg-gray-200 dark:bg-gray-800'}`}
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <h5 className="font-headline text-xs uppercase flex items-center">
                                    {isCompleted && <span className="text-success mr-1">✓</span>}
                                    {quest.title}
                                  </h5>
                                  <p className="font-body text-[10px] text-gray-600 dark:text-gray-400 mt-0.5">{quest.description}</p>
                                </div>
                                <span className="font-mono text-[9px] font-bold text-yellow-500 bg-black px-1.5 shrink-0 ml-1">+{quest.rewardXp}XP</span>
                              </div>

                              <div className="mt-sp-2 flex justify-between items-center">
                                <span className="font-mono text-[9px] uppercase text-gray-500">
                                  {isCompleted ? '[ COMPLETED ]' : isUnlocked ? '[ IN PROGRESS ]' : '[ LOCKED ]'}
                                </span>
                                {isUnlocked ? (
                                  <button
                                    onClick={() => handleStartQuest(quest)}
                                    className={`font-headline text-[9px] uppercase px-sp-2 py-0.5 border border-black ${isCompleted ? 'bg-neon-purple text-white hover:bg-black' : 'bg-lime-green text-black hover:bg-black hover:text-white'}`}
                                  >
                                    {isCompleted ? 'REPLAY_QUEST' : 'LAUNCH_MISSION'}
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    className="font-headline text-[9px] uppercase px-sp-2 py-0.5 bg-gray-400 text-gray-600 border border-gray-500 cursor-not-allowed"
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
                    <div className="flex flex-col items-center justify-center text-center h-full py-sp-5">
                      <div className="font-headline text-sm uppercase text-hot-pink border-2 border-dashed border-hot-pink p-sp-3 max-w-[260px] animate-pulse">
                        [ RESTRICTED_SECTOR ]
                      </div>
                      <p className="font-mono text-[10px] text-gray-500 uppercase mt-sp-3 leading-tight">
                        MODULE SECTOR W{selectedWorld} IS OFFLINE.<br/>
                        COMPRESS CURRENT COGNITIVE CHANNELS IN WORLD 1 TO DECRYPT ACCESS KEYS.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Custom Sandbox Canvas (Original layout) */}
          {activeTab === 'sandbox' && (
            <div className="flex-grow flex flex-col justify-between overflow-y-auto">
              {/* New Project Creator Card */}
              <div className="border-3 border-black p-sp-3 bg-gray-100 dark:bg-dark-slate mb-sp-3 shrink-0">
                <h3 className="font-headline text-md uppercase mb-2">INITIALIZE NEW COGNITIVE PIPELINE</h3>
                <form onSubmit={handleCreateProject} className="flex flex-col md:flex-row gap-sp-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ENTER PIPELINE MODULE TITLE..."
                    required
                    className="flex-grow bg-white dark:bg-black border-3 border-black px-sp-3 py-sp-1 font-mono text-xs uppercase outline-none focus:border-cyber-cyan"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="bg-cyber-cyan text-black border-3 border-black px-sp-4 py-sp-2 font-headline text-xs uppercase tracking-wider hover:bg-black hover:text-white transition-all disabled:opacity-50"
                  >
                    {creating ? 'COMPILING...' : 'CREATE NEW CANVAS'}
                  </button>
                </form>
              </div>

              {/* Projects Deck */}
              <div className="flex-grow overflow-y-auto space-y-sp-3 pr-1 max-h-[300px]">
                <h3 className="font-headline text-md uppercase border-b-2 border-black dark:border-gray-800 pb-1 mb-sp-2">
                  ACTIVE SCHEMATIC DATA DECKS
                </h3>

                {loading ? (
                  <div className="font-mono text-xs uppercase animate-pulse py-sp-4 text-center">
                    DOWNLOADING COMPONENT INDEXES...
                  </div>
                ) : sandboxProjects.length === 0 ? (
                  <div className="border-3 border-dashed border-gray-400 p-sp-5 text-center font-mono text-xs text-gray-500 uppercase">
                    NO SCHEMATICS FOUND. CONFIGURE A NEW DATA DECK ABOVE.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-3">
                    {sandboxProjects.map((project) => (
                      <div 
                        key={project.id} 
                        className="border-3 border-black p-sp-3 bg-white dark:bg-dark-slate flex flex-col justify-between space-y-sp-3 hover:border-cyber-cyan transition-all"
                      >
                        <div>
                          <h4 className="font-headline text-sm uppercase tracking-wide truncate">
                            {project.title}
                          </h4>
                          <p className="font-mono text-[9px] text-gray-500 uppercase mt-1">
                            LAST COMPILED: {new Date(project.updatedAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex space-x-sp-2">
                          <button
                            onClick={() => onSelectProject(project.id, project.title, project.config)}
                            className="w-2/3 bg-lime-green text-black border-2 border-black font-headline text-[10px] uppercase py-1 hover:bg-black hover:text-white transition-all"
                          >
                            LAUNCH CANVAS
                          </button>
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className="w-1/3 bg-white dark:bg-black text-hot-pink border-2 border-hot-pink font-headline text-[10px] uppercase py-1 hover:bg-hot-pink hover:text-black transition-all"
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
      <footer className="border-t-5 border-black py-sp-3 text-center bg-black text-white font-mono text-[10px] relative z-10">
        RAWBLOCK SYSTEM COMPLIANT SECURITY PROTOCOL DECK ACTIVE
      </footer>
    </div>
  );
}
