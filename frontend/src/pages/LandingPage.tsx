import { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  ReactFlow, 
  Background, 
  useNodesState, 
  useEdgesState
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useNavigate } from 'react-router-dom';
import RetroWorldMap from '../components/RetroWorldMap';

interface LandingPageProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function LandingPage({ isDark = true, onToggleTheme }: LandingPageProps) {
  const navigate = useNavigate();
  const themedNodes = useMemo<Node[]>(() => {
    return [
      {
        id: '1',
        type: 'input',
        data: { label: 'USER_INPUT: "Write an outer space story."' },
        position: { x: 20, y: 120 },
        style: {
          background: isDark ? '#000000' : '#e0f2fe',
          color: isDark ? '#00f0ff' : '#0369a1',
          border: isDark ? '3px solid #00f0ff' : '3px solid #0284c7',
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          fontWeight: 'bold',
          padding: '10px',
          width: 250,
          textAlign: 'left' as const,
        },
      },
      {
        id: '2',
        data: { label: 'PROMPT_COMPILER\nRole: Creative Writer\nVariables: {input}' },
        position: { x: 300, y: 120 },
        style: {
          background: isDark ? '#000000' : '#f3e8ff',
          color: isDark ? '#ffffff' : '#6b21a8',
          border: isDark ? '3px solid #9d4edd' : '3px solid #a855f7',
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          padding: '10px',
          width: 200,
          textAlign: 'left' as const,
          whiteSpace: 'pre-wrap',
        },
      },
      {
        id: '3',
        data: { label: 'LLM_INFERENCE\nModel: Gemini Flash\nTemp: 0.7' },
        position: { x: 550, y: 120 },
        style: {
          background: isDark ? '#000000' : '#dcfce7',
          color: isDark ? '#39ff14' : '#166534',
          border: isDark ? '3px solid #39ff14' : '3px solid #22c55e',
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          padding: '10px',
          width: 180,
          textAlign: 'left' as const,
          whiteSpace: 'pre-wrap',
        },
      },
      {
        id: '4',
        type: 'output',
        data: { label: 'OUTPUT_NODE: Success!' },
        position: { x: 780, y: 120 },
        style: {
          background: isDark ? '#000000' : '#ffe4e6',
          color: isDark ? '#ff007f' : '#9f1239',
          border: isDark ? '3px solid #ff007f' : '3px solid #f43f5e',
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          fontWeight: 'bold',
          padding: '10px',
          width: 185,
          textAlign: 'left' as const,
        },
      },
    ];
  }, [isDark]);

  const themedEdges = useMemo<Edge[]>(() => {
    return [
      { 
        id: 'e1-2', 
        source: '1', 
        target: '2', 
        type: 'straight',
        style: { stroke: isDark ? '#00f0ff' : '#0284c7', strokeWidth: 3 },
      },
      { 
        id: 'e2-3', 
        source: '2', 
        target: '3', 
        type: 'straight',
        style: { stroke: isDark ? '#9d4edd' : '#a855f7', strokeWidth: 3 },
      },
      { 
        id: 'e3-4', 
        source: '3', 
        target: '4', 
        type: 'straight',
        style: { stroke: isDark ? '#39ff14' : '#22c55e', strokeWidth: 3 },
      },
    ];
  }, [isDark]);

  const [nodes, setNodes, onNodesChange] = useNodesState(themedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(themedEdges);

  useEffect(() => {
    setNodes(themedNodes);
    setEdges(themedEdges);
  }, [isDark, themedNodes, themedEdges, setNodes, setEdges]);

  const [isRunning, setIsRunning] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'ARCADE CORE READY. CLICK "RUN PIPELINE" TO EXECUTE COGNITIVE PATHWAYS.',
  ]);
  const [earnedXP, setEarnedXP] = useState(false);
  const [activeWorld, setActiveWorld] = useState(2);

  const runPipeline = useCallback(() => {
    setIsRunning(true);
    setEarnedXP(false);
    setTerminalLogs(['INITIALIZING COGNITIVE DATA LINK...', '> INJECTING VARIABLES: { theme: "outer space" }']);

    setTimeout(() => {
      setTerminalLogs(prev => [...prev, '> COMPILING PROMPT CHUNKS... OK.']);
    }, 600);

    setTimeout(() => {
      setTerminalLogs(prev => [...prev, '> CALLING GOOGLE GEMINI BACKBONE CORE...']);
    }, 1200);

    setTimeout(() => {
      setTerminalLogs(prev => [
        ...prev,
        '> RETRIEVED SYNTAX PAYLOAD (180ms).',
        '> TOKENS PROCESSED: 240 IN / 340 OUT.',
        '>> OUTPUT SUCCESS: "Once upon a cosmic grid..."',
        '>> SYSTEM STATE: STABLE (+10 XP REWARDED!)',
      ]);
      setIsRunning(false);
      setEarnedXP(true);
    }, 2000);
  }, []);

  const getWorldStyles = (id: string) => {
    const isW1or5 = id === 'WORLD 1' || id === 'WORLD 5';
    const isW2or6 = id === 'WORLD 2' || id === 'WORLD 6';
    const isW3or7 = id === 'WORLD 3' || id === 'WORLD 7';

    if (isW1or5) {
      return {
        card: isDark 
          ? 'border-lime-green text-lime-green hover:bg-lime-green hover:text-black' 
          : 'border-black hover:border-success/80 hover:bg-green-50 text-black',
        xp: 'text-success dark:text-lime-green'
      };
    } else if (isW2or6) {
      return {
        card: isDark 
          ? 'border-neon-purple text-neon-purple hover:bg-neon-purple hover:text-black' 
          : 'border-black hover:border-neon-purple hover:bg-purple-50 text-black',
        xp: 'text-purple-700 dark:text-neon-purple'
      };
    } else if (isW3or7) {
      return {
        card: isDark 
          ? 'border-cyber-cyan text-cyber-cyan hover:bg-cyber-cyan hover:text-black' 
          : 'border-black hover:border-blue hover:bg-sky-50 text-black',
        xp: 'text-blue dark:text-cyber-cyan'
      };
    } else {
      return {
        card: isDark 
          ? 'border-hot-pink text-hot-pink hover:bg-hot-pink hover:text-black' 
          : 'border-black hover:border-hot-pink hover:bg-pink-50 text-black',
        xp: 'text-rose-600 dark:text-hot-pink'
      };
    }
  };

  const worlds = [
    {
      id: 'WORLD 1',
      title: 'PROMPT VILLAGE',
      concepts: ['Prompts', 'Roles', 'Context', 'Variables'],
      projects: ['Story Bot', 'Joke Generator', 'Homework Helper'],
      xp: '+50 XP',
      level: 'AI Explorer',
      borderClass: 'border-lime-green text-lime-green hover:bg-lime-green hover:text-black',
    },
    {
      id: 'WORLD 2',
      title: 'CHATBOT FOREST',
      concepts: ['Conversations', 'System Prompts', 'History', 'Personality'],
      projects: ['AI Friend', 'Study Buddy', 'Interview Coach'],
      xp: '+100 XP',
      level: 'Prompt Wizard',
      borderClass: 'border-neon-purple text-neon-purple hover:bg-neon-purple hover:text-black',
    },
    {
      id: 'WORLD 3',
      title: 'MEMORY CASTLE',
      concepts: ['Embeddings', 'Vector Search', 'Chunking', 'First RAG App'],
      projects: ['PDF Chat', 'Notes Assistant', 'Book Assistant'],
      xp: '+200 XP',
      level: 'Memory Engineer',
      borderClass: 'border-cyber-cyan text-cyber-cyan hover:bg-cyber-cyan hover:text-black',
    },
    {
      id: 'WORLD 4',
      title: 'TOOL CITY',
      concepts: ['APIs', 'Tool Calling', 'Function Calling', 'MCP Protocol'],
      projects: ['Weather Bot', 'Calendar Sync', 'Calculator Bot'],
      xp: '+300 XP',
      level: 'Tool Wizard',
      borderClass: 'border-hot-pink text-hot-pink hover:bg-hot-pink hover:text-black',
    },
    {
      id: 'WORLD 5',
      title: 'AGENT ISLAND',
      concepts: ['Planning', 'Tasks', 'Goals', 'Reflection Loops'],
      projects: ['Travel Planner', 'Task Agent', 'Shopping Companion'],
      xp: '+400 XP',
      level: 'Agent Builder',
      borderClass: 'border-lime-green text-lime-green hover:bg-lime-green hover:text-black',
    },
    {
      id: 'WORLD 6',
      title: 'AI FACTORY',
      concepts: ['Multi-Agent Systems', 'Collaboration Dynamics', 'Routing'],
      projects: ['CEO-Dev-Tester Simulator', 'Interactive Chat Room'],
      xp: '+500 XP',
      level: 'AI Architect',
      borderClass: 'border-neon-purple text-neon-purple hover:bg-neon-purple hover:text-black',
    },
    {
      id: 'WORLD 7',
      title: 'AI STARTUP',
      concepts: ['Capstone Project Showcase', 'Production Architectures'],
      projects: ['AI Tutor Academy', 'Medical Assistant MVP'],
      xp: '+1000 XP',
      level: 'AI Master',
      borderClass: 'border-cyber-cyan text-cyber-cyan hover:bg-cyber-cyan hover:text-black',
    },
  ];

  const leaderboardPlayers = [
    { rank: '#1', username: 'PROMPT_WIZARD_99', level: 'AI Architect', xp: '12,450 XP', coins: '1,450 🪙', avatar: 'AGENT-BOSS', color: 'text-hot-pink' },
    { rank: '#2', username: 'MADHAV_NINJA', level: 'Memory Engineer', xp: '9,820 XP', coins: '890 🪙', avatar: 'BOT-X11', color: 'text-blue dark:text-cyber-cyan font-bold' },
    { rank: '#3', username: 'MCP_RUNNER', level: 'Tool Wizard', xp: '8,150 XP', coins: '620 🪙', avatar: 'PROMPT-COMPILER', color: 'text-success dark:text-lime-green' },
    { rank: '#4', username: 'KID_COGNITIVE', level: 'Prompt Wizard', xp: '6,400 XP', coins: '510 🪙', avatar: 'NEURAL-SHIELD', color: 'text-black dark:text-white' },
    { rank: '#5', username: 'ALGO_EXPLORER', level: 'AI Explorer', xp: '4,200 XP', coins: '300 🪙', avatar: 'BOT-X11', color: 'text-black dark:text-white' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body select-none">
      {/* Navigation Header */}
      <header className="border-b-5 border-black sticky top-0 bg-white dark:bg-dark-slate z-50 px-sp-4 py-sp-3 flex justify-between items-center">
        <div className="font-headline text-3xl uppercase tracking-tight select-none text-black dark:text-white">
          AIQuest<span className="text-blue dark:text-cyber-cyan">_</span>
        </div>
        <nav className="hidden md:flex space-x-sp-4 font-mono text-sm font-bold">
          <a href="#curriculum" className="hover:text-blue dark:hover:text-cyber-cyan transition-colors text-black dark:text-white">THE_MAP</a>
          <a href="#workspace" className="hover:text-blue dark:hover:text-cyber-cyan transition-colors text-black dark:text-white">VISUAL_BUILDER</a>
          <a href="#dashboards" className="hover:text-blue dark:hover:text-cyber-cyan transition-colors text-black dark:text-white">PORTALS</a>
          <a href="#leaderboard" className="hover:text-blue dark:hover:text-cyber-cyan transition-colors text-black dark:text-white">LEADERBOARD</a>
        </nav>
        <div className="flex items-center space-x-sp-2">
          {/* Theme Toggle Button */}
          <button 
            onClick={onToggleTheme}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
          <button 
            onClick={() => navigate('/login')}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-sm uppercase tracking-wider hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            LOGIN
          </button>
          <button 
            onClick={() => navigate('/signup')}
            className="border-3 border-black bg-hot-pink text-white px-sp-3 py-sp-1 font-mono font-bold text-sm uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
          >
            SIGN_UP
          </button>
          <a
            href={import.meta.env.VITE_WAITLIST_URL || 'http://localhost:5174'}
            target="_blank"
            rel="noopener noreferrer"
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-sm uppercase tracking-wider hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            JOIN WAITLIST
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b-5 border-black py-sp-6 px-sp-4 md:px-sp-6 bg-white dark:bg-dark-slate relative overflow-hidden">
        {/* Background neon grid lines */}
        <div className="absolute inset-0 opacity-10 dark:opacity-20 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-sp-5 items-center relative z-10">
          <div className="flex flex-col items-start space-y-sp-4">
            <span className="border-3 border-blue dark:border-cyber-cyan text-blue dark:text-cyber-cyan px-sp-2 py-sp-1 font-mono font-bold text-xs uppercase bg-white dark:bg-black">
              👾 RETRO ARCADE LEARNING CONSOLE
            </span>
            <h1 className="text-5xl md:text-7xl font-headline tracking-tighter uppercase leading-none text-black dark:text-white">
              Learn AI by <br />
              <span className="bg-hot-pink text-white px-2 py-1 inline-block mt-sp-1">Building Real AI</span>
            </h1>
            <p className="max-w-md font-mono text-base text-gray-700 dark:text-gray-300 leading-relaxed">
              STOP WATCHING LECTURES. START CONNECTING COGNITIVE NODES. 
              VISUALLY ASSEMBLE PRODUCTION-GRADE LLM PIPELINES AND AGENTS. AGES 10–17.
            </p>
            <div className="flex flex-col sm:flex-row gap-sp-3 w-full sm:w-auto pt-sp-2">
              <button 
                onClick={() => navigate('/signup')}
                className="border-5 border-black bg-hot-pink text-white font-headline text-lg uppercase tracking-widest px-sp-5 py-sp-3 text-center hover:bg-white hover:text-black transition-all"
              >
                START QUEST
              </button>
              <a 
                href="#curriculum"
                className="border-5 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan font-headline text-lg uppercase tracking-widest px-sp-5 py-sp-3 text-center hover:bg-black hover:text-white dark:hover:bg-cyber-cyan dark:hover:text-black transition-all block"
              >
                VIEW MAP
              </a>
            </div>
          </div>

          {/* Retro World Map component wrapper representing 16-bit console screen */}
          <div className="border-5 border-black bg-white dark:bg-black p-sp-2 relative">
            <div className="absolute -top-3 left-6 border-3 border-black bg-hot-pink px-2 py-0.5 font-mono text-[9px] text-white uppercase font-bold">
              SCREEN_01: ROADMAP_GRID
            </div>
            <RetroWorldMap activeWorld={activeWorld} isDark={isDark} onSelectWorld={setActiveWorld} />
          </div>
        </div>
      </section>

      {/* Gamification Stats Strip - Neon Marquee */}
      <section className="border-b-5 border-black bg-yellow-300 dark:bg-black text-black dark:text-white py-sp-2 overflow-hidden select-none">
        <div className="flex animate-marquee whitespace-nowrap font-mono text-sm uppercase tracking-widest text-black dark:text-lime-green font-bold">
          {/* First loop */}
          <div className="flex space-x-sp-5 items-center pr-sp-5">
            <span className="text-rose-600 dark:text-hot-pink">📈 QUEST LOG ACTIVATED</span>
            <span>•</span>
            <span>Story Bot: +50 XP</span>
            <span>•</span>
            <span>Joke Gen: +50 XP</span>
            <span>•</span>
            <span>Next Target: World 3 - Memory Castle</span>
            <span>•</span>
            <span className="text-blue dark:text-cyber-cyan">Coins Marketplace: Robot Upgrades Enabled</span>
            <span>•</span>
          </div>
          {/* Second loop */}
          <div className="flex space-x-sp-5 items-center pr-sp-5">
            <span className="text-rose-600 dark:text-hot-pink">📈 QUEST LOG ACTIVATED</span>
            <span>•</span>
            <span>Story Bot: +50 XP</span>
            <span>•</span>
            <span>Joke Gen: +50 XP</span>
            <span>•</span>
            <span>Next Target: World 3 - Memory Castle</span>
            <span>•</span>
            <span className="text-blue dark:text-cyber-cyan">Coins Marketplace: Robot Upgrades Enabled</span>
            <span>•</span>
          </div>
        </div>
      </section>

      {/* Interactive Builder Canvas Preview */}
      <section id="workspace" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-3 border-black pb-sp-2 gap-sp-2">
            <div>
              <h2 className="text-3xl font-headline uppercase leading-none">Canvas compiler</h2>
              <p className="font-mono text-sm uppercase text-blue dark:text-cyber-cyan mt-1">NODE-BASED FLOW COMPILER SIMULATOR</p>
            </div>
            <button
              onClick={runPipeline}
              disabled={isRunning}
              className={`border-3 border-black px-sp-4 py-sp-2 font-headline uppercase text-sm tracking-wider transition-colors ${
                isRunning 
                  ? 'bg-gray-200 dark:bg-gray-800 text-gray-500 cursor-not-allowed border-gray-400 dark:border-gray-700' 
                  : 'bg-lime-green text-black hover:bg-black hover:text-lime-green'
              }`}
            >
              {isRunning ? 'EXECUTING...' : 'RUN PIPELINE'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-sp-4">
            {/* React Flow Container */}
            <div className="lg:col-span-2 border-5 border-black h-[350px] relative bg-white dark:bg-black">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                nodesDraggable={false}
                zoomOnScroll={false}
                zoomOnPinch={false}
                zoomOnDoubleClick={false}
                panOnDrag={false}
                panOnScroll={false}
                fitView
              >
                <Background color={isDark ? '#1a2236' : '#e2e8f0'} gap={16} size={1.5} />
              </ReactFlow>

              {earnedXP && (
                <div className="absolute top-sp-3 right-sp-3 border-3 border-lime-green bg-black text-lime-green font-headline uppercase px-sp-3 py-sp-1 text-sm animate-bounce">
                  +10 XP STABLE
                </div>
              )}
            </div>

            {/* X-Ray Mode Simulator */}
            <div className="border-5 border-black bg-gray-50 dark:bg-black text-black dark:text-white p-sp-4 flex flex-col justify-between h-[350px]">
              <div>
                <div className="flex justify-between items-center border-b border-gray-300 dark:border-gray-800 pb-sp-1 mb-sp-2">
                  <span className="font-headline text-xs uppercase text-rose-600 dark:text-hot-pink">X-RAY DIAGNOSTICS</span>
                  <span className="bg-lime-green text-black font-mono text-[10px] uppercase font-bold px-1.5 py-0.5">ACTIVE</span>
                </div>
                <div className="space-y-sp-2 font-mono text-xs overflow-y-auto max-h-[220px]">
                  {terminalLogs.map((log, idx) => (
                    <div 
                      key={idx} 
                      className={
                        log.startsWith('>> OUTPUT SUCCESS') 
                          ? 'text-success dark:text-lime-green font-bold' 
                          : log.startsWith('ARCADE CORE') 
                          ? 'text-blue dark:text-cyber-cyan font-bold' 
                          : 'text-gray-700 dark:text-gray-300'
                      }
                    >
                      {log}
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-gray-300 dark:border-gray-800 pt-sp-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 flex justify-between">
                <span>SYSTEM: OK</span>
                <span>DATA: 494 BYTES</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum Checkpoints (Worlds Roadmap) */}
      <section id="curriculum" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="border-b-3 border-black pb-sp-2">
            <h2 className="text-3xl font-headline uppercase leading-none">Map checkpoints</h2>
            <p className="font-mono text-sm uppercase text-purple-700 dark:text-neon-purple mt-1">7 STAGES FROM LOGIC PROMPTS TO FULL AI CONSOLE APPS</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-sp-4 pt-sp-2">
            {worlds.map((world, idx) => {
              const styles = getWorldStyles(world.id);
              const isActiveCard = world.id === 'WORLD ' + activeWorld;
              return (
                <div 
                  key={idx} 
                  onClick={() => setActiveWorld(idx + 1)}
                  className={`border-5 p-sp-4 hover:-translate-y-1 hover:translate-x-1 active:translate-y-0 active:translate-x-0 transition-all duration-100 cursor-pointer ${
                    isActiveCard 
                      ? 'border-hot-pink dark:border-cyber-cyan bg-pink-50/10 dark:bg-sky-950/10 scale-[1.03] ring-3 ring-black/10 dark:ring-white/10' 
                      : `bg-white dark:bg-black ${styles.card}`
                  }`}
                >
                  <div className="flex justify-between items-start border-b-2 border-black pb-sp-2 mb-sp-3">
                    <div className="font-mono font-bold text-xs uppercase text-black dark:text-white flex items-center gap-2">
                      <span>{world.id}</span>
                      {isActiveCard && <span className="bg-hot-pink text-white text-[9px] px-1.5 py-0.5 animate-pulse font-bold">ACTIVE</span>}
                    </div>
                    <span className="border-1 border-black dark:border-white px-2 py-0.5 font-mono text-[10px] uppercase font-bold bg-black dark:bg-white text-cyber-cyan dark:text-black">
                      {world.level}
                    </span>
                  </div>
                  <h3 className="text-xl font-headline mb-sp-2 uppercase text-black dark:text-white">
                    {world.title}
                  </h3>
                  
                  <div className="space-y-sp-3 font-mono text-xs text-black dark:text-white">
                    <div>
                      <div className="font-bold text-blue dark:text-cyber-cyan mb-0.5">CONCEPTS:</div>
                      <ul className="list-inside list-disc space-y-0.5 text-gray-600 dark:text-gray-300">
                        {world.concepts.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div className="font-bold text-hot-pink mb-0.5">PROJECTS TO BUILD:</div>
                      <div className="text-gray-600 dark:text-gray-300">
                        {world.projects.join(', ')}
                      </div>
                    </div>
                    <div className="border-t border-black dark:border-gray-800 pt-sp-2 flex justify-between font-bold">
                      <span>BOUNTY:</span>
                      <span className={styles.xp}>{world.xp}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Parent and Teacher Portals Preview */}
      <section id="dashboards" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="border-b-3 border-black pb-sp-2">
            <h2 className="text-3xl font-headline uppercase leading-none">Supervisor deck</h2>
            <p className="font-mono text-sm uppercase text-rose-600 dark:text-hot-pink mt-1">SAFETY MONITORING & CLASSROOM COMPILERS</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-5 pt-sp-2">
            {/* Parent Portal */}
            <div className="border-5 border-black p-sp-4 bg-white dark:bg-black flex flex-col justify-between">
              <div>
                <span className="border-3 border-neon-purple px-sp-2 py-0.5 font-mono text-xs font-bold uppercase bg-gray-100 dark:bg-dark-slate text-purple-700 dark:text-neon-purple inline-block mb-sp-2">
                  🔒 PARENT PORTAL
                </span>
                <h4 className="text-2xl font-headline uppercase mb-sp-2 mt-sp-1 text-black dark:text-white">Track Quest Velocity</h4>
                <p className="font-mono text-sm text-gray-600 dark:text-gray-300 mb-sp-3 leading-relaxed">
                  Real-time diagnostics displaying weekly cognitive concepts mastered, time-on-platform, and safety reports tracking inputs/outputs filtering.
                </p>
              </div>
              <ul className="border-t border-black dark:border-gray-800 pt-sp-3 font-mono text-xs space-y-sp-2 text-black dark:text-white">
                <li className="flex justify-between"><span>Diagnostic Feed:</span> <span className="font-bold text-success dark:text-lime-green">SECURE</span></li>
                <li className="flex justify-between"><span>Filters State:</span> <span className="font-bold text-blue dark:text-cyber-cyan">100% PASS</span></li>
                <li className="flex justify-between"><span>XP Mastered Level:</span> <span className="font-bold text-purple-700 dark:text-neon-purple">84% AVERAGE</span></li>
              </ul>
            </div>

            {/* Teacher Dashboard */}
            <div className="border-5 border-black p-sp-4 bg-white dark:bg-black flex flex-col justify-between">
              <div>
                <span className="border-3 border-cyber-cyan px-sp-2 py-0.5 font-mono text-xs font-bold uppercase bg-gray-100 dark:bg-dark-slate text-blue dark:text-cyber-cyan inline-block mb-sp-2">
                  🎓 INSTRUCTOR DECK
                </span>
                <h4 className="text-2xl font-headline uppercase mb-sp-2 mt-sp-1 text-black dark:text-white">Classroom compiler</h4>
                <p className="font-mono text-sm text-gray-600 dark:text-gray-300 mb-sp-3 leading-relaxed">
                  Provision sandboxed workspaces, push team hackathon parameters, and review visual pipeline files created by student accounts.
                </p>
              </div>
              <ul className="border-t border-black dark:border-gray-800 pt-sp-3 font-mono text-xs space-y-sp-2 text-black dark:text-white">
                <li className="flex justify-between"><span>Active Terminals:</span> <span className="font-bold text-success dark:text-lime-green">4 RUNNING</span></li>
                <li className="flex justify-between"><span>Sandbox States:</span> <span className="font-bold text-blue dark:text-cyber-cyan">ISOLATED</span></li>
                <li className="flex justify-between"><span>Quest Competition:</span> <span className="font-bold text-rose-600 dark:text-hot-pink">HACKATHON ACTIVE</span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Leaderboard Section */}
      <section id="leaderboard" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="border-b-3 border-black pb-sp-2">
            <h2 className="text-3xl font-headline uppercase leading-none">Leaderboard</h2>
            <p className="font-mono text-sm uppercase text-blue dark:text-cyber-cyan mt-1">TOP COGNITIVE PIPELINE BUILDERS IN THE REALM</p>
          </div>

          <div className="border-5 border-black bg-white dark:bg-black overflow-x-auto">
            <table className="w-full font-mono text-xs text-left text-black dark:text-white border-collapse">
              <thead>
                <tr className="border-b-5 border-black bg-gray-100 dark:bg-dark-slate text-[11px] font-bold uppercase">
                  <th className="p-sp-3 border-r-3 border-black">RANK</th>
                  <th className="p-sp-3 border-r-3 border-black">PLAYER</th>
                  <th className="p-sp-3 border-r-3 border-black">TIER LEVEL</th>
                  <th className="p-sp-3 border-r-3 border-black">TOTAL SCORE</th>
                  <th className="p-sp-3">BOUNTY COINS</th>
                </tr>
              </thead>
              <tbody>
                {leaderboardPlayers.map((player, idx) => (
                  <tr 
                    key={idx} 
                    className="border-b-3 border-black hover:bg-slate-50 dark:hover:bg-dark-slate transition-colors"
                  >
                    <td className={`p-sp-3 border-r-3 border-black font-headline text-sm ${player.color}`}>
                      {player.rank}
                    </td>
                    <td className="p-sp-3 border-r-3 border-black font-bold flex items-center gap-sp-2">
                      <span className="text-[10px] text-gray-400 bg-gray-200 dark:bg-gray-800 px-1">{player.avatar}</span>
                      <span>{player.username}</span>
                    </td>
                    <td className="p-sp-3 border-r-3 border-black">
                      {player.level.toUpperCase()}
                    </td>
                    <td className="p-sp-3 border-r-3 border-black font-bold text-success dark:text-lime-green">
                      {player.xp}
                    </td>
                    <td className="p-sp-3 font-bold text-warning">
                      {player.coins}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Safety Guardrails Banner */}
      <section className="border-b-5 border-black bg-white dark:bg-dark-slate py-sp-5 px-sp-4">
        <div className="max-w-6xl mx-auto border-5 border-hot-pink bg-white dark:bg-black p-sp-4 flex flex-col md:flex-row items-center justify-between space-y-sp-3 md:space-y-0">
          <div className="flex items-center space-x-sp-3">
            <span className="font-headline text-4xl text-hot-pink animate-pulse">⚠️</span>
            <div>
              <h4 className="font-headline text-lg uppercase leading-tight text-black dark:text-white">AI Safety Guardrails</h4>
              <p className="font-mono text-xs text-rose-600 dark:text-hot-pink mt-0.5">MODERATION & ETHICS SHIELD INSTRUCTIONS ACTIVE</p>
            </div>
          </div>
          <div className="font-mono text-xs text-gray-600 dark:text-gray-300 max-w-md text-right md:text-left">
            Safety filters analyze every execution payload. Ethics lessons covering model hallucination, privacy, and copyright constraints are integrated directly into the levels.
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black text-white py-sp-5 px-sp-4 border-t-5 border-black">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center space-y-sp-4 md:space-y-0">
          <div className="font-headline text-2xl uppercase text-white">
            AIQUEST<span className="text-blue dark:text-cyber-cyan">_</span>
          </div>
          <div className="font-mono text-[11px] text-gray-400">
            © 2026 AIQUEST RETRO ENGINE. ALL SYSTEM SHIELDS COMPLIANT WITH RAWBLOCK.
          </div>
          <div className="flex space-x-sp-3 font-mono text-xs">
            <a href="#curriculum" className="text-white underline hover:text-blue dark:hover:text-cyber-cyan">MAP</a>
            <a href="#workspace" className="text-white underline hover:text-blue dark:hover:text-cyber-cyan">VISUAL_COMPILER</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
