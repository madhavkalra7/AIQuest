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
        const cached = localStorage.getItem('aiquest_guest_projects');
        if (cached) {
          setProjects(JSON.parse(cached));
        } else {
          // Add default sandbox starters
          const defaults = [
            {
              id: 'sandbox-1',
              title: 'Sandbox: Creative Story Desk',
              config: JSON.stringify({ nodes: [], edges: [] }),
              updatedAt: new Date().toISOString()
            }
          ];
          localStorage.setItem('aiquest_guest_projects', JSON.stringify(defaults));
          setProjects(defaults);
        }
        setLoading(false);
        return;
      }

      // Load Clerk Auth projects from MongoDB
      try {
        const token = await getToken();
        const response = await fetch('http://localhost:5001/api/projects', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const list = await response.json();
          setProjects(list);
        } else {
          setError('Failed to download project decks.');
        }
      } catch (err: any) {
        setError(err.message || 'Server connection offline.');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [isGuest, getToken]);

  // 3. Launch Quest Workspace (Initializes project layout in database matching quest)
  const handleStartQuest = async (quest: typeof quests[0]) => {
    synthAudio.playClick();
    const projectTitle = `MISSION: ${quest.title}`;
    const initialConfig = JSON.stringify(quest.starterGraph);

    // Guest Mode quest routing
    if (isGuest) {
      const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
      let existing = guestProjects.find((p: any) => p.title === projectTitle);
      
      if (!existing) {
        existing = {
          id: `quest_${quest.id}`,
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
    } catch {
      setError('Connection refused.');
    }
  };

  // 4. Create Custom Sandbox Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    synthAudio.playClick();
    setCreating(true);

    const baseConfig = JSON.stringify({ nodes: [], edges: [] });

    // Guest Mode local creation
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
    <div className="min-h-screen bg-dark-bg text-text-primary font-body flex flex-col justify-between select-none relative overflow-hidden">
      
      {/* Header */}
      <header className="border-b border-border-color px-sp-4 py-4 flex justify-between items-center bg-dark-surface relative z-10">
        <div className="font-headline text-2xl font-bold tracking-tight text-text-primary">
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
            onClick={() => signOut()}
            className="bg-dark-surface border border-error text-error hover:bg-error hover:text-white px-sp-3 py-1.5 font-headline font-semibold text-xs uppercase rounded transition-colors"
          >
            DISCONNECT_SESSION
          </button>
        </div>
      </header>

      {/* Main Grid View */}
      <main className="flex-grow p-sp-4 relative z-10 grid grid-cols-1 lg:grid-cols-4 gap-sp-4">
        
        {/* Left HUD Panel: Student Stats */}
        <section className="lg:col-span-1 border border-border-color p-sp-4 bg-dark-surface flex flex-col space-y-sp-4 relative rounded-[6px]">
          <div className="absolute -top-3 left-6 border border-border-color bg-primary px-2 py-0.5 font-mono text-[8px] text-white uppercase font-bold rounded-[2px] tracking-wider">
            {isGuest ? 'GUEST_STUDENT_HUD_DIAGNOSTICS' : 'STUDENT_HUD_DIAGNOSTICS'}
          </div>

          {/* Welcome User details */}
          <div className="pt-2">
            <div className="font-mono text-[9px] text-text-secondary uppercase">ACCESS NODE:</div>
            <div className="font-headline text-base font-bold uppercase truncate text-text-primary">
              {isGuest ? user?.username : user?.emailAddresses[0]?.emailAddress.split('@')[0]}
            </div>
            <div className="inline-block bg-primary/15 px-2 py-0.5 font-headline text-[9px] font-semibold text-secondary uppercase mt-2 rounded-[4px]">
              ROLE: {profile.role}
            </div>
          </div>

          {/* Avatar rendering */}
          <div className="border border-border-color p-sp-3 bg-dark-bg flex flex-col items-center justify-center relative rounded-[6px]">
            <RobotCompanion size={110} mood={companionMood} />
            <div className="font-mono text-[10px] font-bold text-secondary uppercase mt-sp-2">
              {profile.avatar}
            </div>
            <div className="absolute top-2 right-2 border border-border-color bg-dark-surface text-[#00C853] px-1.5 py-0.5 font-mono text-[7px] uppercase rounded-[2px] font-semibold">
              ONLINE
            </div>
          </div>

          {/* Companion bubble */}
          <div className="border border-border-color p-3 bg-dark-bg text-text-secondary font-mono text-[9.5px] uppercase leading-tight relative rounded-[6px]">
            "STREAM COMPILER CHANNELS ONLINE, WELCOME BACK AGENT."
          </div>

          {/* XP & Level Section */}
          <div className="space-y-sp-2 pt-3 border-t border-border-color">
            <div className="flex justify-between font-mono text-[10px] font-semibold">
              <span>LEVEL:</span>
              <span className="text-secondary">{profile.level}</span>
            </div>
            <div className="flex justify-between font-mono text-[10px] font-semibold">
              <span>XP SCORE:</span>
              <span>{profile.xp} XP</span>
            </div>
            
            {/* XP progress bar */}
            <div className="w-full bg-dark-bg border border-border-color h-4 overflow-hidden relative rounded-[4px]">
              <div 
                className="bg-primary h-full border-r border-border-color transition-all duration-500 rounded-[4px]"
                style={{ width: `${Math.min((profile.xp % 100), 100)}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] text-white font-bold">
                {profile.xp % 100} / 100 to NEXT LVL
              </span>
            </div>

            <div className="flex justify-between items-center font-mono text-[10px] font-semibold pt-1">
              <span>CREDITS BAL:</span>
              <span className="text-yellow-500">{profile.coins} COINS</span>
            </div>
          </div>
        </section>

        {/* Right Section: Active Projects Desk */}
        <section className="lg:col-span-3 border border-border-color p-sp-4 bg-dark-surface relative flex flex-col justify-between rounded-[6px]">
          <div className="absolute -top-3 left-6 border border-border-color bg-primary px-2 py-0.5 font-mono text-[8px] text-white uppercase font-bold rounded-[2px] tracking-wider">
            PROJECTS_WORKSPACE_CONSOLE
          </div>

          {/* Tab selectors */}
          <div className="flex space-x-2 border-b border-border-color pb-3 mb-sp-3 shrink-0 pt-2">
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('missions'); }}
              className={`px-3 py-1.5 font-headline text-[10px] font-semibold uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeTab === 'missions' ? 'bg-primary border-transparent text-white' : 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary'}`}
            >
              [ QUEST_ROADMAP_MODE ]
            </button>
            <button 
              onClick={() => { synthAudio.playClick(); setActiveTab('sandbox'); }}
              className={`px-3 py-1.5 font-headline text-[10px] font-semibold uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeTab === 'sandbox' ? 'bg-primary border-transparent text-white' : 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary'}`}
            >
              [ SANDBOX_DECK_PLAYGROUND ]
            </button>
          </div>

          {error && (
            <div className="border border-error p-sp-2 bg-dark-bg text-error font-mono text-xs uppercase font-bold mb-sp-3 rounded-[4px]">
              {error}
            </div>
          )}

          {/* Tab 1: Curriculum Missions Roadmap */}
          {activeTab === 'missions' && (
            <div className="flex-grow flex flex-col justify-between overflow-y-auto">
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-sp-3 flex-grow">
                {/* Visual Map rendering (left 3 cols) */}
                <div className="xl:col-span-3 border border-border-color p-2 bg-dark-bg flex items-center justify-center min-h-[250px] rounded-[6px]">
                  <RetroWorldMap activeWorld={selectedWorld} isDark={isDark} onSelectWorld={(w) => { synthAudio.playClick(); setSelectedWorld(w); }} />
                </div>

                {/* Quests lists for Selected World (right 2 cols) */}
                <div className="xl:col-span-2 flex flex-col justify-between border border-border-color p-sp-3 bg-dark-bg h-full overflow-y-auto rounded-[6px]">
                  {selectedWorld === 1 ? (
                    <div className="space-y-sp-3">
                      <div>
                        <h4 className="font-headline text-sm font-bold uppercase text-primary">WORLD 1: PROMPT VILLAGE</h4>
                        <p className="font-mono text-[9px] text-text-secondary uppercase">PROGRESS: {completedQuests.filter(q => q.startsWith('w1-')).length}/3 MISSIONS COMPLETED</p>
                      </div>

                      <div className="space-y-sp-2">
                        {quests.map((quest, index) => {
                          const isCompleted = completedQuests.includes(quest.id);
                          const isUnlocked = index === 0 || completedQuests.includes(quests[index - 1].id);

                          return (
                            <div 
                              key={quest.id} 
                              className={`border p-sp-2 flex flex-col justify-between rounded-[6px] transition-all duration-100 ${isCompleted ? 'bg-green-950/15 border-success text-text-primary' : isUnlocked ? 'bg-dark-surface border-border-color text-text-primary hover:shadow-[0_0_0_2px_#9146FF]' : 'opacity-40 bg-dark-bg border-border-color'}`}
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <h5 className="font-headline text-xs font-semibold uppercase flex items-center">
                                    {isCompleted && <span className="text-success mr-1">✓</span>}
                                    {quest.title}
                                  </h5>
                                  <p className="font-body text-[10px] text-text-secondary mt-0.5">{quest.description}</p>
                                </div>
                                <span className="font-mono text-[8px] font-bold text-yellow-500 bg-dark-bg px-1.5 shrink-0 ml-1 rounded">+{quest.rewardXp}XP</span>
                              </div>

                              <div className="mt-sp-2 flex justify-between items-center">
                                <span className="font-mono text-[9px] uppercase text-text-secondary">
                                  {isCompleted ? '[ COMPLETED ]' : isUnlocked ? '[ UNLOCKED ]' : '[ LOCKED ]'}
                                </span>
                                {isUnlocked ? (
                                  <button
                                    onClick={() => handleStartQuest(quest)}
                                    className={`font-headline text-[9px] uppercase px-sp-2 py-0.5 rounded transition-colors ${isCompleted ? 'bg-secondary text-white hover:bg-primary-hover' : 'bg-primary text-white hover:bg-primary-hover'}`}
                                  >
                                    {isCompleted ? 'REPLAY_QUEST' : 'LAUNCH_MISSION'}
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    className="font-headline text-[9px] uppercase px-sp-2 py-0.5 bg-border-color text-text-secondary rounded cursor-not-allowed"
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
                      <div className="font-headline text-xs font-bold uppercase text-error border border-error border-dashed p-sp-3 max-w-[260px] rounded-[4px]">
                        [ RESTRICTED_SECTOR ]
                      </div>
                      <p className="font-mono text-[9px] text-text-secondary uppercase mt-sp-3 leading-tight">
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
              <div className="border border-border-color p-sp-3 bg-dark-bg mb-sp-3 shrink-0 rounded-[6px]">
                <h3 className="font-headline text-xs font-semibold uppercase mb-2">INITIALIZE NEW COGNITIVE PIPELINE</h3>
                <form onSubmit={handleCreateProject} className="flex flex-col md:flex-row gap-sp-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ENTER PIPELINE MODULE TITLE..."
                    required
                    className="flex-grow bg-dark-surface border border-border-color px-sp-3 py-1.5 font-mono text-xs uppercase outline-none focus:border-primary rounded-[4px]"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="bg-primary text-white border border-transparent px-sp-4 py-2 font-headline text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover rounded transition-colors disabled:opacity-50"
                  >
                    {creating ? 'COMPILING...' : 'CREATE NEW CANVAS'}
                  </button>
                </form>
              </div>

              {/* Projects Deck */}
              <div className="flex-grow overflow-y-auto space-y-sp-3 pr-1 max-h-[300px]">
                <h3 className="font-headline text-xs font-semibold uppercase border-b border-border-color pb-1 mb-sp-2">
                  ACTIVE SCHEMATIC DATA DECKS
                </h3>

                {loading ? (
                  <div className="font-mono text-xs uppercase animate-pulse py-sp-4 text-center">
                    DOWNLOADING COMPONENT INDEXES...
                  </div>
                ) : sandboxProjects.length === 0 ? (
                  <div className="border border-dashed border-border-color p-sp-5 text-center font-mono text-xs text-text-secondary uppercase rounded-[6px]">
                    NO SCHEMATICS FOUND. CONFIGURE A NEW DATA DECK ABOVE.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-3">
                    {sandboxProjects.map((project) => (
                      <div 
                        key={project.id} 
                        className="border border-border-color p-sp-3 bg-dark-bg flex flex-col justify-between space-y-sp-3 hover:shadow-[0_0_0_2px_#9146FF] hover:border-transparent rounded-[6px] transition-all duration-100"
                      >
                        <div>
                          <h4 className="font-headline text-xs font-bold uppercase tracking-wide truncate">
                            {project.title}
                          </h4>
                          <p className="font-mono text-[8px] text-text-secondary uppercase mt-1">
                            LAST COMPILED: {new Date(project.updatedAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex space-x-sp-2">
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
                            className="w-2/3 bg-primary text-white font-headline text-[9px] uppercase py-1.5 rounded-[4px] hover:bg-primary-hover transition-colors font-bold"
                          >
                            LAUNCH CANVAS
                          </button>
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className="w-1/3 bg-dark-surface border border-error text-error font-headline text-[9px] uppercase py-1.5 rounded-[4px] hover:bg-error hover:text-white transition-colors font-bold"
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
      <footer className="border-t border-border-color py-sp-2 text-center bg-dark-surface text-text-secondary font-mono text-[9px] relative z-10 uppercase tracking-widest">
        STREAM COMPILER channels online • system security active
      </footer>
    </div>
  );
}
