import { useState, useCallback } from 'react';
import { 
  ReactFlow, 
  Background, 
  useNodesState, 
  useEdgesState
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import RetroWorldMap from '../components/RetroWorldMap';

// Initial nodes styled for the Cyberpunk Arcade environment
const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'USER_INPUT: "Write an outer space story."' },
    position: { x: 20, y: 120 },
    style: {
      background: '#000000',
      color: '#00f0ff',
      border: '3px solid #00f0ff',
      fontFamily: 'Space Mono, monospace',
      fontSize: '13px',
      fontWeight: 'bold',
      padding: '10px',
      width: 250,
      textAlign: 'left',
    },
  },
  {
    id: '2',
    data: { label: 'PROMPT_COMPILER\nRole: Creative Writer\nVariables: {input}' },
    position: { x: 300, y: 120 },
    style: {
      background: '#000000',
      color: '#ffffff',
      border: '3px solid #9d4edd',
      fontFamily: 'Space Mono, monospace',
      fontSize: '13px',
      padding: '10px',
      width: 200,
      textAlign: 'left',
      whiteSpace: 'pre-wrap',
    },
  },
  {
    id: '3',
    data: { label: 'LLM_INFERENCE\nModel: Gemini Flash\nTemp: 0.7' },
    position: { x: 550, y: 120 },
    style: {
      background: '#000000',
      color: '#39ff14',
      border: '3px solid #39ff14',
      fontFamily: 'Space Mono, monospace',
      fontSize: '13px',
      padding: '10px',
      width: 180,
      textAlign: 'left',
      whiteSpace: 'pre-wrap',
    },
  },
  {
    id: '4',
    type: 'output',
    data: { label: 'OUTPUT_NODE: Success!' },
    position: { x: 780, y: 120 },
    style: {
      background: '#000000',
      color: '#ff007f',
      border: '3px solid #ff007f',
      fontFamily: 'Space Mono, monospace',
      fontSize: '13px',
      fontWeight: 'bold',
      padding: '10px',
      width: 185,
      textAlign: 'left',
    },
  },
];

const initialEdges: Edge[] = [
  { 
    id: 'e1-2', 
    source: '1', 
    target: '2', 
    type: 'straight',
    style: { stroke: '#00f0ff', strokeWidth: 3 },
  },
  { 
    id: 'e2-3', 
    source: '2', 
    target: '3', 
    type: 'straight',
    style: { stroke: '#9d4edd', strokeWidth: 3 },
  },
  { 
    id: 'e3-4', 
    source: '3', 
    target: '4', 
    type: 'straight',
    style: { stroke: '#39ff14', strokeWidth: 3 },
  },
];

interface LandingPageProps {
  onNavigate: (page: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function LandingPage({ onNavigate, isDark = true, onToggleTheme }: LandingPageProps) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);
  const [isRunning, setIsRunning] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'ARCADE CORE READY. CLICK "RUN PIPELINE" TO EXECUTE COGNITIVE PATHWAYS.',
  ]);
  const [earnedXP, setEarnedXP] = useState(false);

  const runPipeline = useCallback(() => {
    setIsRunning(true);
    setEarnedXP(false);
    setTerminalLogs(['INITIALIZING COGNITIVE DATA LINK...', '> INJECTING VARIABLES: { theme: "outer space" }']);

    setTimeout(() => {
      setTerminalLogs(prev => [...prev, '> COMILING PROMPT CHUNKS... OK.']);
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

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body select-none">
      {/* Navigation Header */}
      <header className="border-b-5 border-black sticky top-0 bg-white dark:bg-dark-slate z-50 px-sp-4 py-sp-3 flex justify-between items-center">
        <div className="font-headline text-3xl uppercase tracking-tight select-none text-black dark:text-white">
          AIQuest<span className="text-cyber-cyan">_</span>
        </div>
        <nav className="hidden md:flex space-x-sp-4 font-mono text-sm font-bold">
          <a href="#curriculum" className="hover:text-cyber-cyan transition-colors text-black dark:text-white">THE_MAP</a>
          <a href="#workspace" className="hover:text-cyber-cyan transition-colors text-black dark:text-white">VISUAL_BUILDER</a>
          <a href="#dashboards" className="hover:text-cyber-cyan transition-colors text-black dark:text-white">PORTALS</a>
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
            onClick={() => onNavigate('login')}
            className="border-3 border-black bg-black dark:bg-dark-slate text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-sm uppercase tracking-wider hover:bg-cyber-cyan hover:text-black transition-colors"
          >
            LOGIN
          </button>
          <button 
            onClick={() => onNavigate('signup')}
            className="border-3 border-black bg-hot-pink text-white px-sp-3 py-sp-1 font-mono font-bold text-sm uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
          >
            SIGN_UP
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b-5 border-black py-sp-6 px-sp-4 md:px-sp-6 bg-white dark:bg-dark-slate relative overflow-hidden">
        {/* Background neon grid lines */}
        <div className="absolute inset-0 opacity-10 dark:opacity-20 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-sp-5 items-center relative z-10">
          <div className="flex flex-col items-start space-y-sp-4">
            <span className="border-3 border-cyber-cyan text-cyber-cyan px-sp-2 py-sp-1 font-mono font-bold text-xs uppercase bg-black">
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
                onClick={() => onNavigate('signup')}
                className="border-5 border-black bg-hot-pink text-white font-headline text-lg uppercase tracking-widest px-sp-5 py-sp-3 text-center hover:bg-white hover:text-black transition-all"
              >
                START QUEST
              </button>
              <a 
                href="#curriculum"
                className="border-5 border-black bg-black text-cyber-cyan font-headline text-lg uppercase tracking-widest px-sp-5 py-sp-3 text-center hover:bg-cyber-cyan hover:text-black transition-all block"
              >
                VIEW MAP
              </a>
            </div>
          </div>

          {/* Retro World Map component wrapper representing 16-bit console screen */}
          <div className="border-5 border-black bg-black p-sp-2 relative">
            <div className="absolute -top-3 left-6 border-3 border-black bg-hot-pink px-2 py-0.5 font-mono text-[9px] text-white uppercase font-bold">
              SCREEN_01: ROADMAP_GRID
            </div>
            <RetroWorldMap activeWorld={2} isDark={isDark} />
          </div>
        </div>
      </section>

      {/* Gamification Stats Strip - Neon Marquee */}
      <section className="border-b-5 border-black bg-black text-white py-sp-2 overflow-hidden select-none">
        <div className="flex animate-marquee whitespace-nowrap font-mono text-sm uppercase tracking-widest text-lime-green">
          {/* First loop */}
          <div className="flex space-x-sp-5 items-center pr-sp-5">
            <span className="text-hot-pink">📈 QUEST LOG ACTIVATED</span>
            <span>•</span>
            <span>Story Bot: +50 XP</span>
            <span>•</span>
            <span>Joke Gen: +50 XP</span>
            <span>•</span>
            <span>Next Target: World 3 - Memory Castle</span>
            <span>•</span>
            <span className="text-cyber-cyan">Coins Marketplace: Robot Upgrades Enabled</span>
            <span>•</span>
          </div>
          {/* Second loop */}
          <div className="flex space-x-sp-5 items-center pr-sp-5">
            <span className="text-hot-pink">📈 QUEST LOG ACTIVATED</span>
            <span>•</span>
            <span>Story Bot: +50 XP</span>
            <span>•</span>
            <span>Joke Gen: +50 XP</span>
            <span>•</span>
            <span>Next Target: World 3 - Memory Castle</span>
            <span>•</span>
            <span className="text-cyber-cyan">Coins Marketplace: Robot Upgrades Enabled</span>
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
              <p className="font-mono text-sm uppercase text-cyber-cyan mt-1">NODE-BASED FLOW COMPILER SIMULATOR</p>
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
            <div className="lg:col-span-2 border-5 border-black h-[350px] relative bg-black">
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
                <Background color="#1a2236" gap={16} size={1.5} />
              </ReactFlow>

              {earnedXP && (
                <div className="absolute top-sp-3 right-sp-3 border-3 border-lime-green bg-black text-lime-green font-headline uppercase px-sp-3 py-sp-1 text-sm animate-bounce">
                  +10 XP STABLE
                </div>
              )}
            </div>

            {/* X-Ray Mode Simulator */}
            <div className="border-5 border-black bg-black text-white p-sp-4 flex flex-col justify-between h-[350px]">
              <div>
                <div className="flex justify-between items-center border-b border-gray-800 pb-sp-1 mb-sp-2">
                  <span className="font-headline text-xs uppercase text-hot-pink">X-RAY DIAGNOSTICS</span>
                  <span className="bg-lime-green text-black font-mono text-[10px] uppercase font-bold px-1.5 py-0.5">ACTIVE</span>
                </div>
                <div className="space-y-sp-2 font-mono text-xs overflow-y-auto max-h-[220px]">
                  {terminalLogs.map((log, idx) => (
                    <div 
                      key={idx} 
                      className={
                        log.startsWith('>> OUTPUT SUCCESS') 
                          ? 'text-lime-green font-bold' 
                          : log.startsWith('ARCADE CORE') 
                          ? 'text-cyber-cyan' 
                          : 'text-gray-300'
                      }
                    >
                      {log}
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-gray-800 pt-sp-2 font-mono text-[11px] text-gray-400 flex justify-between">
                <span>SYSTEM: OK</span>
                <span>DATA: 494 BYTES</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum Levels (Worlds Roadmap) */}
      <section id="curriculum" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="border-b-3 border-black pb-sp-2">
            <h2 className="text-3xl font-headline uppercase leading-none">Map checkpoints</h2>
            <p className="font-mono text-sm uppercase text-neon-purple mt-1">7 STAGES FROM LOGIC PROMPTS TO FULL AI CONSOLE APPS</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-sp-4 pt-sp-2">
            {worlds.map((world, idx) => (
              <div 
                key={idx} 
                className={`border-5 bg-white dark:bg-black p-sp-4 transition-all duration-200 cursor-pointer ${world.borderClass}`}
              >
                <div className="flex justify-between items-start border-b-2 border-black pb-sp-2 mb-sp-3">
                  <div className="font-mono font-bold text-xs uppercase text-black dark:text-white">{world.id}</div>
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
                    <span className="text-lime-green">{world.xp}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Parent and Teacher Portals Preview */}
      <section id="dashboards" className="border-b-5 border-black py-sp-6 px-sp-4 bg-white dark:bg-dark-slate">
        <div className="max-w-6xl mx-auto space-y-sp-4">
          <div className="border-b-3 border-black pb-sp-2">
            <h2 className="text-3xl font-headline uppercase leading-none">Supervisor deck</h2>
            <p className="font-mono text-sm uppercase text-hot-pink mt-1">SAFETY MONITORING & CLASSROOM COMPILERS</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-5 pt-sp-2">
            {/* Parent Portal */}
            <div className="border-5 border-black p-sp-4 bg-white dark:bg-black flex flex-col justify-between">
              <div>
                <span className="border-3 border-neon-purple px-sp-2 py-0.5 font-mono text-xs font-bold uppercase bg-gray-100 dark:bg-dark-slate text-neon-purple inline-block mb-sp-2">
                  🔒 PARENT PORTAL
                </span>
                <h4 className="text-2xl font-headline uppercase mb-sp-2 mt-sp-1 text-black dark:text-white">Track Quest Velocity</h4>
                <p className="font-mono text-sm text-gray-600 dark:text-gray-300 mb-sp-3 leading-relaxed">
                  Real-time diagnostics displaying weekly cognitive concepts mastered, time-on-platform, and safety reports tracking inputs/outputs filtering.
                </p>
              </div>
              <ul className="border-t border-black dark:border-gray-800 pt-sp-3 font-mono text-xs space-y-sp-2 text-black dark:text-white">
                <li className="flex justify-between"><span>Diagnostic Feed:</span> <span className="font-bold text-lime-green">SECURE</span></li>
                <li className="flex justify-between"><span>Filters State:</span> <span className="font-bold text-blue dark:text-cyber-cyan">100% PASS</span></li>
                <li className="flex justify-between"><span>XP Mastered Level:</span> <span className="font-bold text-neon-purple">84% AVERAGE</span></li>
              </ul>
            </div>

            {/* Teacher Dashboard */}
            <div className="border-5 border-black p-sp-4 bg-white dark:bg-black flex flex-col justify-between">
              <div>
                <span className="border-3 border-cyber-cyan px-sp-2 py-0.5 font-mono text-xs font-bold uppercase bg-gray-100 dark:bg-dark-slate text-cyber-cyan inline-block mb-sp-2">
                  🎓 INSTRUCTOR DECK
                </span>
                <h4 className="text-2xl font-headline uppercase mb-sp-2 mt-sp-1 text-black dark:text-white">Classroom compiler</h4>
                <p className="font-mono text-sm text-gray-600 dark:text-gray-300 mb-sp-3 leading-relaxed">
                  Provision sandboxed workspaces, push team hackathon parameters, and review visual pipeline files created by student accounts.
                </p>
              </div>
              <ul className="border-t border-black dark:border-gray-800 pt-sp-3 font-mono text-xs space-y-sp-2 text-black dark:text-white">
                <li className="flex justify-between"><span>Active Terminals:</span> <span className="font-bold text-lime-green">4 RUNNING</span></li>
                <li className="flex justify-between"><span>Sandbox States:</span> <span className="font-bold text-blue dark:text-cyber-cyan">ISOLATED</span></li>
                <li className="flex justify-between"><span>Quest Competition:</span> <span className="font-bold text-hot-pink">HACKATHON ACTIVE</span></li>
              </ul>
            </div>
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
              <p className="font-mono text-xs text-hot-pink mt-0.5">MODERATION & ETHICS SHIELD INSTRUCTIONS ACTIVE</p>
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
            AIQUEST<span className="text-cyber-cyan">_</span>
          </div>
          <div className="font-mono text-[11px] text-gray-400">
            © 2026 AIQUEST RETRO ENGINE. ALL SYSTEM SHIELDS COMPLIANT WITH RAWBLOCK.
          </div>
          <div className="flex space-x-sp-3 font-mono text-xs">
            <a href="#curriculum" className="text-white underline hover:text-cyber-cyan">MAP</a>
            <a href="#workspace" className="text-white underline hover:text-cyber-cyan">VISUAL_COMPILER</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
