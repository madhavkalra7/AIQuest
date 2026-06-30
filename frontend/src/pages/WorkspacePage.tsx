import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
} from '@xyflow/react';
import type { Connection, Edge, Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface WorkspacePageProps {
  projectId: string;
  projectTitle: string;
  initialConfigJson: string;
  onNavigate: (page: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function WorkspacePage({
  projectId,
  projectTitle,
  initialConfigJson,
  onNavigate,
  isDark = true,
  onToggleTheme,
}: WorkspacePageProps) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { isGuest } = useAQuestAuth();
  
  // Load initial nodes/edges layout
  const parseConfig = () => {
    try {
      const parsed = JSON.parse(initialConfigJson);
      return {
        nodes: parsed.nodes || [],
        edges: parsed.edges || []
      };
    } catch {
      return { nodes: [], edges: [] };
    }
  };

  const config = parseConfig();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(config.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(config.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodeLabel, setNodeLabel] = useState('');
  
  const [isRunning, setIsRunning] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>(['READY TO LAUNCH COGNITIVE DECK CORE.']);
  const [tokenOutput, setTokenOutput] = useState('');
  const [metrics, setMetrics] = useState<{ latency: string; tokens: string; status: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState('');

  const socketRef = useRef<WebSocket | null>(null);

  // Sync state values when selecting a node
  const onNodeClick = (_e: any, node: Node) => {
    setSelectedNodeId(node.id);
    setNodeLabel(node.data?.label as string || '');
  };

  const handleUpdateNodeLabel = () => {
    if (!selectedNodeId) return;
    setNodes(nds =>
      nds.map(node => {
        if (node.id === selectedNodeId) {
          return {
            ...node,
            data: { ...node.data, label: nodeLabel }
          };
        }
        return node;
      })
    );
    setSaveStatus('UNSAVED CHANGES');
  };

  // Add node helper
  const handleAddNode = (type: 'input' | 'prompt' | 'llm') => {
    const id = (nodes.length + 1).toString();
    let label = '';
    let style = {};

    if (type === 'input') {
      label = 'INPUT: Enter query here';
      style = { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff' };
    } else if (type === 'prompt') {
      label = 'PROMPT: Create template instructions';
      style = { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd' };
    } else {
      label = 'LLM: Gemini Flash';
      style = { border: '3px solid #39ff14', background: '#000000', color: '#39ff14' };
    }

    const newNode: Node = {
      id,
      type,
      position: { x: 100 + nodes.length * 30, y: 100 + nodes.length * 30 },
      data: { label },
      style: {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        borderRadius: '0px',
        padding: '8px',
        width: 170,
        ...style
      }
    };

    setNodes(nds => [...nds, newNode]);
    setSaveStatus('UNSAVED CHANGES');
  };

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges(eds => addEdge({ ...params, type: 'straight', style: { strokeWidth: 3 } }, eds));
      setSaveStatus('UNSAVED CHANGES');
    },
    [setEdges]
  );

  // Save project config
  const handleSaveProject = async () => {
    setSaveStatus('SAVING...');
    
    // GUEST MODE LOCAL STORAGE SAVES
    if (isGuest) {
      setTimeout(() => {
        const guestProjects = JSON.parse(localStorage.getItem('aiquest_guest_projects') || '[]');
        const index = guestProjects.findIndex((p: any) => p.id === projectId);
        const updatedProj = {
          id: projectId,
          title: projectTitle,
          config: JSON.stringify({ nodes, edges }),
          updatedAt: new Date().toISOString()
        };

        if (index !== -1) {
          guestProjects[index] = updatedProj;
        } else {
          guestProjects.push(updatedProj);
        }
        localStorage.setItem('aiquest_guest_projects', JSON.stringify(guestProjects));
        setSaveStatus('SAVED LOCALLY');
        setTimeout(() => setSaveStatus(''), 2000);
      }, 400);
      return;
    }

    // CLERK BACKEND SAVES
    try {
      const token = await getToken();
      const configJson = JSON.stringify({ nodes, edges });
      const response = await fetch('http://localhost:5001/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id: projectId,
          title: projectTitle,
          config: configJson
        })
      });

      if (response.ok) {
        setSaveStatus('SAVED SUCCESSFULLY');
        setTimeout(() => setSaveStatus(''), 2000);
      } else {
        setSaveStatus('SAVE FAILED');
      }
    } catch {
      setSaveStatus('SAVE FAILED');
    }
  };

  // Run client-side simulation (Active in Guest Mode)
  const runClientSimulation = async () => {
    setIsRunning(true);
    setTokenOutput('');
    setMetrics(null);
    setTerminalLogs(['GUEST EMULATOR ACTIVE. DISPATCHING COMPILER PIPELINE CHANNELS...']);

    await new Promise(resolve => setTimeout(resolve, 800));
    setTerminalLogs(prev => [...prev, '> COMILING COMPONENT TEMPLATES... OK.']);
    await new Promise(resolve => setTimeout(resolve, 600));
    setTerminalLogs(prev => [...prev, '> EXECUTING LLM COGNITIVE INFERENCE LAYER...']);
    
    const startTime = Date.now();
    const chunks = [
      "Once ", "upon ", "a ", "cosmic ", "grid, ", "a ", "young ", "AI ",
      "agent ", "named ", "Agent-X11 ", "embarked ", "on ", "a ", "quest. ",
      "Surrounded ", "by ", "monospaced ", "stars, ", "they ", "connected ",
      "variables ", "and ", "compiled ", "dreams ", "into ", "reality."
    ];

    for (const chunk of chunks) {
      setTokenOutput(prev => prev + chunk);
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    const latency = Date.now() - startTime;
    setMetrics({
      latency: `${latency}ms`,
      tokens: '27 out',
      status: 'SUCCESS'
    });

    // Reward Guest XP in localStorage
    const localXp = Number(localStorage.getItem('aiquest_user_xp') || '35') + 10;
    const localCoins = Number(localStorage.getItem('aiquest_user_coins') || '120') + 5;
    
    let newLevel = localStorage.getItem('aiquest_user_level') || 'AI Explorer';
    if (localXp >= 300) {
      newLevel = 'AI Architect';
    } else if (localXp >= 150) {
      newLevel = 'Agent Builder';
    } else if (localXp >= 50) {
      newLevel = 'Prompt Wizard';
    }

    localStorage.setItem('aiquest_user_xp', localXp.toString());
    localStorage.setItem('aiquest_user_coins', localCoins.toString());
    localStorage.setItem('aiquest_user_level', newLevel);

    setTerminalLogs(prev => [...prev, '>> SUCCESS: PIPELINE RUN COMPLETED. (+10 XP)']);
    setIsRunning(false);
  };

  // Execute flow pipeline compiler run
  const handleRunPipeline = () => {
    if (isRunning) return;

    // GUEST MODE EMULATION
    if (isGuest) {
      runClientSimulation();
      return;
    }

    // CLERK MODE SOCKET CALL
    setIsRunning(true);
    setTokenOutput('');
    setMetrics(null);
    setTerminalLogs(['ESTABLISHING WEBSOCKET COMPILER COGNITIVE LINK...']);

    const ws = new WebSocket('ws://localhost:5001/ws/execute');
    socketRef.current = ws;

    ws.onopen = () => {
      setTerminalLogs(prev => [...prev, 'LINK SECURED. DISPATCHING SCHEMATIC CANVASES...']);
      ws.send(JSON.stringify({
        clerkId: user?.id || '',
        nodes,
        edges
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'log') {
        setTerminalLogs(prev => [...prev, data.content]);
      } else if (data.type === 'token') {
        setTokenOutput(prev => prev + data.content);
      } else if (data.type === 'xray') {
        setMetrics(data.stats);
      } else if (data.type === 'success') {
        setTerminalLogs(prev => [...prev, `>> SUCCESS: ${data.content}`]);
        ws.close();
      } else if (data.type === 'error') {
        setTerminalLogs(prev => [...prev, `>> EXCEPTION: ${data.content}`]);
        ws.close();
      }
    };

    ws.onclose = () => {
      setIsRunning(false);
    };

    ws.onerror = () => {
      setTerminalLogs(prev => [...prev, '>> ERROR: WEBSOCKET COMPILER INTERFACE OFFLINE.']);
      setIsRunning(false);
    };
  };

  // Close active sockets on component unmount
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-dark-slate text-black dark:text-white font-body flex flex-col justify-between select-none relative overflow-hidden">
      {/* Top Navigation Toolbar */}
      <header className="border-b-5 border-black px-sp-4 py-sp-2 flex justify-between items-center bg-white dark:bg-dark-slate relative z-10">
        <div className="flex items-center space-x-sp-4">
          <button
            onClick={() => onNavigate('dashboard')}
            className="font-mono font-bold text-xs uppercase underline hover:text-cyber-cyan text-black dark:text-white"
          >
            &lt;&lt; BACK_TO_DECK
          </button>
          <div className="font-headline text-lg uppercase tracking-wider text-black dark:text-cyber-cyan">
            {projectTitle}
          </div>
        </div>

        <div className="flex items-center space-x-sp-3">
          {saveStatus && (
            <span className="font-mono text-[10px] font-bold bg-hot-pink text-white px-2 py-0.5 animate-pulse uppercase">
              {saveStatus}
            </span>
          )}
          <button
            onClick={handleSaveProject}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-lime-green hover:text-black transition-colors"
          >
            SAVE_WORKSPACE
          </button>
          <button
            onClick={onToggleTheme}
            className="border-3 border-black bg-white dark:bg-black text-black dark:text-cyber-cyan px-sp-3 py-sp-1 font-mono font-bold text-xs uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-4 relative z-10 h-[calc(100vh-140px)]">
        
        {/* React Flow Visual Canvas */}
        <section className="lg:col-span-3 border-r-5 border-black relative h-full bg-gray-50 dark:bg-black">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
          >
            <Controls className="border-3 border-black rounded-none shadow-none text-black bg-white" />
            <MiniMap 
              className="border-3 border-black rounded-none"
              nodeColor={n => {
                if (n.type === 'input') return '#00f0ff';
                if (n.type === 'prompt') return '#9d4edd';
                return '#39ff14';
              }}
              maskColor="rgba(0,0,0,0.1)"
              bgColor={isDark ? '#000000' : '#ffffff'}
            />
            <Background color={isDark ? '#555555' : '#cccccc'} gap={16} />
          </ReactFlow>
        </section>

        {/* Sidebar Panel */}
        <section className="lg:col-span-1 p-sp-4 bg-white dark:bg-black flex flex-col justify-between h-full overflow-y-auto">
          
          {/* Node Operations */}
          <div className="space-y-sp-4">
            <h3 className="font-headline text-sm uppercase border-b-2 border-black pb-1">
              CANVAS NODE CONFIG
            </h3>

            {/* Selection details */}
            {selectedNodeId ? (
              <div className="space-y-sp-2">
                <div className="font-mono text-[10px] text-gray-500">SELECTED NODE ID: {selectedNodeId}</div>
                <label className="block font-headline text-xs uppercase tracking-wider">
                  NODE LABEL TEXT
                </label>
                <textarea
                  value={nodeLabel}
                  onChange={(e) => setNodeLabel(e.target.value)}
                  placeholder="Configure parameter content..."
                  className="w-full h-24 bg-gray-100 dark:bg-dark-slate border-3 border-black p-sp-2 font-mono text-xs outline-none focus:border-cyber-cyan"
                />
                <button
                  onClick={handleUpdateNodeLabel}
                  className="w-full bg-cyber-cyan text-black border-3 border-black py-sp-1.5 font-headline text-xs uppercase tracking-wider hover:bg-black hover:text-white transition-all"
                >
                  APPLY VARIABLES
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-400 p-sp-3 text-center font-mono text-[11px] text-gray-500 uppercase">
                CLICK A CANVAS NODE TO EDIT VARIABLES
              </div>
            )}

            {/* Toolbox components */}
            <div className="pt-2 border-t border-gray-300 dark:border-gray-800">
              <label className="block font-headline text-xs uppercase tracking-wider mb-2">
                BLOCK COMPONENT PALETTE
              </label>
              <div className="grid grid-cols-1 gap-sp-2">
                <button
                  onClick={() => handleAddNode('input')}
                  className="border-3 border-black bg-white dark:bg-black text-cyber-cyan font-mono text-xs uppercase py-1 text-left px-2 hover:bg-cyber-cyan hover:text-black transition-colors"
                >
                  [+] ADD INPUT NODE
                </button>
                <button
                  onClick={() => handleAddNode('prompt')}
                  className="border-3 border-black bg-white dark:bg-black text-neon-purple font-mono text-xs uppercase py-1 text-left px-2 hover:bg-neon-purple hover:text-white transition-colors"
                >
                  [+] ADD PROMPT NODE
                </button>
                <button
                  onClick={() => handleAddNode('llm')}
                  className="border-3 border-black bg-white dark:bg-black text-lime-green font-mono text-xs uppercase py-1 text-left px-2 hover:bg-lime-green hover:text-black transition-colors"
                >
                  [+] ADD LLM NODE
                </button>
              </div>
            </div>
          </div>

          {/* X-Ray Diagnostics Terminal */}
          <div className="border-4 border-black p-3 bg-black text-white font-mono text-[10px] space-y-sp-2 h-64 flex flex-col justify-between mt-sp-4 relative">
            <div className="absolute -top-3 left-4 border-2 border-black bg-hot-pink px-1.5 py-0.5 font-mono text-[8px] text-white uppercase font-bold">
              X-RAY_DIAGNOSTIC_COMPILER
            </div>

            {/* Logs stream container */}
            <div className="flex-grow overflow-y-auto space-y-1 max-h-[110px] border-b border-gray-800 pb-1 scrollbar-thin">
              {terminalLogs.map((log, index) => (
                <div key={index} className="text-gray-400 font-bold">
                  {log}
                </div>
              ))}
              {tokenOutput && (
                <div className="text-lime-green whitespace-pre-wrap leading-tight mt-2 border-t border-gray-900 pt-1">
                  &gt;&gt; OUTPUT: {tokenOutput}
                </div>
              )}
            </div>

            {/* Latency and telemetry metrics */}
            <div className="grid grid-cols-3 gap-2 text-[9px] uppercase border-b border-gray-800 pb-1">
              <div>
                <span className="text-gray-500">DELAY:</span>
                <span className="block text-cyber-cyan font-bold">{metrics?.latency || '--'}</span>
              </div>
              <div>
                <span className="text-gray-500">TOKENS:</span>
                <span className="block text-neon-purple font-bold">{metrics?.tokens || '--'}</span>
              </div>
              <div>
                <span className="text-gray-500">STATUS:</span>
                <span className={`block font-bold ${metrics?.status === 'SUCCESS' ? 'text-lime-green' : 'text-hot-pink'}`}>
                  {metrics?.status || 'IDLE'}
                </span>
              </div>
            </div>

            <button
              onClick={handleRunPipeline}
              disabled={isRunning}
              className="w-full bg-lime-green text-black border-2 border-black font-headline text-xs uppercase py-1.5 hover:bg-white hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRunning ? 'EXECUTING...' : 'RUN PIPELINE'}
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t-5 border-black py-sp-2 text-center bg-black text-white font-mono text-[10px] relative z-10">
        PIPELINE COMPILER CORE CHANNELS ACTIVE
      </footer>
    </div>
  );
}
