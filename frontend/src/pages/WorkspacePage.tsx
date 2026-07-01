import { useState, useCallback, useEffect, useRef } from 'react';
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

// Import curriculum configs and synth sfx
import { quests, conceptCards } from '../data/curriculum';
import { synthAudio } from '../utils/synthAudio';
import RobotCompanion from '../components/RobotCompanion';

interface WorkspacePageProps {
  projectId: string;
  projectTitle: string;
  initialConfigJson: string;
  questId?: string;
  onNavigate: (page: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function WorkspacePage({
  projectId,
  projectTitle,
  initialConfigJson,
  questId,
  onNavigate,
  isDark = true,
  onToggleTheme,
}: WorkspacePageProps) {
  const { getToken, user, isGuest } = useAQuestAuth();
  
  // Find current quest configs if loaded in Guided Mission Mode
  const activeQuest = quests.find(q => q.id === questId);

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

  // Quest UI States
  const [activeSidebarTab, setActiveSidebarTab] = useState<'mentor' | 'properties' | 'concepts'>(questId ? 'mentor' : 'properties');
  const [currentStep, setCurrentStep] = useState(0);
  const [mascotMood, setMascotMood] = useState<'neutral' | 'happy' | 'active' | 'thinking' | 'celebrating' | 'error' | 'explaining'>('neutral');
  const [questCompleteModal, setQuestCompleteModal] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);

  // Mascot mood synced with dialogue step
  useEffect(() => {
    if (questId && activeQuest) {
      const currentStepObj = activeQuest.mentorScript[currentStep];
      if (currentStepObj) {
        setMascotMood(currentStepObj.mood);
      }
    }
  }, [questId, currentStep]);

  // Sync state values when selecting a node
  const onNodeClick = (_e: any, node: Node) => {
    synthAudio.playClick();
    setSelectedNodeId(node.id);
    setNodeLabel(node.data?.label as string || '');
    if (questId) {
      setActiveSidebarTab('properties');
    }
  };

  // Deselect on canvas click to return to Mentor Guide
  const onPaneClick = () => {
    setSelectedNodeId(null);
    if (questId) {
      setActiveSidebarTab('mentor');
    }
  };

  const handleUpdateNodeLabel = () => {
    if (!selectedNodeId) return;
    synthAudio.playClick();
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

  // Add node helper including orange context blocks
  const handleAddNode = (type: 'input' | 'prompt' | 'llm' | 'context') => {
    synthAudio.playClick();
    const id = (nodes.length + 1).toString();
    let label = '';
    let style = {};

    if (type === 'input') {
      label = 'INPUT: Enter query here';
      style = { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff' };
    } else if (type === 'prompt') {
      label = 'PROMPT: Create template instructions';
      style = { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd' };
    } else if (type === 'context') {
      label = 'CONTEXT: Reference data facts';
      style = { border: '3px solid #ffa500', background: '#000000', color: '#ffa500' };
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
      synthAudio.playClick();
      setEdges(eds => addEdge({ ...params, type: 'straight', style: { strokeWidth: 3 } }, eds));
      setSaveStatus('UNSAVED CHANGES');
    },
    [setEdges]
  );

  // Save project config
  const handleSaveProject = async () => {
    synthAudio.playClick();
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
    setMascotMood('thinking');

    await new Promise(resolve => setTimeout(resolve, 800));
    setTerminalLogs(prev => [...prev, '> COMPILING COMPONENT TEMPLATES... OK.']);
    
    // If quest, run compile validation checks
    if (questId) {
      setTerminalLogs(prev => [...prev, '> RUNNING PEDAGOGICAL COMPILE CHECKS...']);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const inputNode = nodes.find(n => n.type === 'input');
      const promptNode = nodes.find(n => n.type === 'prompt' || (n.data as any)?.label?.includes('PROMPT'));
      const llmNode = nodes.find(n => n.type === 'llm' || (n.data as any)?.label?.includes('LLM'));
      const contextNode = nodes.find(n => n.type === 'context' || (n.type === 'input' && n.id !== inputNode?.id));
      const promptText = (((promptNode?.data as any)?.label || '') as string);

      if (!inputNode || !promptNode || !llmNode) {
        setTerminalLogs(prev => [...prev, '>> ERROR: MISSING REQUIRED NODES.']);
        synthAudio.playFailure();
        setMascotMood('error');
        setIsRunning(false);
        return;
      }

      if (questId === 'w1-m1') {
        const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
        const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
        if (!hasInputToPrompt || !hasPromptToLlm) {
          setTerminalLogs(prev => [...prev, '>> ERROR: PIPELINE CONNECTION BREAK DETECTED.']);
          synthAudio.playFailure();
          setMascotMood('error');
          setIsRunning(false);
          return;
        }
        const hasRole = /writer|story\s*teller|author|creator|narrator|poet/i.test(promptText);
        if (!hasRole) {
          setTerminalLogs(prev => [...prev, '>> ERROR: ROLE REQUIREMENT FAILED.']);
          synthAudio.playFailure();
          setMascotMood('error');
          setIsRunning(false);
          return;
        }
      }

      if (questId === 'w1-m2') {
        const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
        const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
        if (!hasInputToPrompt || !hasPromptToLlm) {
          setTerminalLogs(prev => [...prev, '>> ERROR: PIPELINE CONNECTION BREAK DETECTED.']);
          synthAudio.playFailure();
          setMascotMood('error');
          setIsRunning(false);
          return;
        }
        const hasVar = /\{topic\}|\{subject\}/i.test(promptText);
        const hasInstruction = /joke|funny|laugh|comedy/i.test(promptText);
        if (!hasVar || !hasInstruction) {
          setTerminalLogs(prev => [...prev, '>> ERROR: VARIABLE OR INSTRUCTION CRITERIA FAILED.']);
          synthAudio.playFailure();
          setMascotMood('error');
          setIsRunning(false);
          return;
        }
      }

      if (questId === 'w1-m3') {
        const hasTwoInputs = edges.some(e => e.source === inputNode.id && e.target === promptNode.id) &&
          edges.some(e => e.source === contextNode?.id && e.target === promptNode.id) &&
          edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
        const hasVars = /\{context\}/i.test(promptText) && /\{question\}|\{input\}/i.test(promptText);
        const hasRole = /tutor|teacher|instructor|helper|assistant/i.test(promptText);
        if (!hasTwoInputs || !hasVars || !hasRole) {
          setTerminalLogs(prev => [...prev, '>> ERROR: GUEST PIPELINE CRITERIA FAILED.']);
          synthAudio.playFailure();
          setMascotMood('error');
          setIsRunning(false);
          return;
        }
      }
      setTerminalLogs(prev => [...prev, '> COMPILE CHECKS PASSED. RUNNING INFERENCE...']);
    }

    await new Promise(resolve => setTimeout(resolve, 600));
    setTerminalLogs(prev => [...prev, '> EXECUTING LLM COGNITIVE INFERENCE LAYER...']);
    
    const startTime = Date.now();
    const chunks = questId === 'w1-m2' ? 
      ["Here ", "is ", "a ", "joke: ", "Why ", "do ", "we ", "tell ", "actors ", "to ", "break ", "a ", "leg? ", "Because ", "every ", "play ", "has ", "a ", "cast!"] :
      questId === 'w1-m3' ?
      ["Colder ", "at ", "the ", "poles ", "because ", "sunlight ", "hits ", "at ", "a ", "shallow ", "angle, ", "spreading ", "heat ", "over ", "larger ", "area, ", "and ", "travels ", "through ", "more ", "atmosphere."] :
      [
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
      tokens: `${chunks.length} out`,
      status: 'SUCCESS'
    });

    if (questId) {
      const localCompleted = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');
      if (!localCompleted.includes(questId)) {
        localCompleted.push(questId);
        localStorage.setItem('aiquest_completed_quests', JSON.stringify(localCompleted));

        const localXp = Number(localStorage.getItem('aiquest_user_xp') || '35') + 50;
        const localCoins = Number(localStorage.getItem('aiquest_user_coins') || '120') + 20;

        let newLevel = localStorage.getItem('aiquest_user_level') || 'AI Explorer';
        if (localXp >= 300) newLevel = 'AI Architect';
        else if (localXp >= 150) newLevel = 'Agent Builder';
        else if (localXp >= 50) newLevel = 'Prompt Wizard';

        localStorage.setItem('aiquest_user_xp', localXp.toString());
        localStorage.setItem('aiquest_user_coins', localCoins.toString());
        localStorage.setItem('aiquest_user_level', newLevel);
      }

      setTerminalLogs(prev => [...prev, `>> QUEST ${questId.toUpperCase()} ACCOMPLISHED! (+50 XP, +20 COINS)`]);
      synthAudio.playFanfare();
      setQuestCompleteModal(true);
      setMascotMood('celebrating');
    } else {
      const localXp = Number(localStorage.getItem('aiquest_user_xp') || '35') + 10;
      const localCoins = Number(localStorage.getItem('aiquest_user_coins') || '120') + 5;
      
      let newLevel = localStorage.getItem('aiquest_user_level') || 'AI Explorer';
      if (localXp >= 300) newLevel = 'AI Architect';
      else if (localXp >= 150) newLevel = 'Agent Builder';
      else if (localXp >= 50) newLevel = 'Prompt Wizard';

      localStorage.setItem('aiquest_user_xp', localXp.toString());
      localStorage.setItem('aiquest_user_coins', localCoins.toString());
      localStorage.setItem('aiquest_user_level', newLevel);

      setTerminalLogs(prev => [...prev, '>> SUCCESS: PIPELINE RUN COMPLETED. (+10 XP)']);
      synthAudio.playSuccess();
      setMascotMood('happy');
    }
    
    setIsRunning(false);
  };

  // Execute flow pipeline compiler run
  const handleRunPipeline = () => {
    if (isRunning) return;
    synthAudio.playClick();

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
    setMascotMood('thinking');

    const ws = new WebSocket('ws://localhost:5001/ws/execute');
    socketRef.current = ws;

    ws.onopen = () => {
      setTerminalLogs(prev => [...prev, 'LINK SECURED. DISPATCHING SCHEMATIC CANVASES...']);
      ws.send(JSON.stringify({
        clerkId: user?.id || '',
        nodes,
        edges,
        questId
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
      } else if (data.type === 'quest_complete') {
        synthAudio.playFanfare();
        setQuestCompleteModal(true);
        setMascotMood('celebrating');
      } else if (data.type === 'success') {
        setTerminalLogs(prev => [...prev, `>> SUCCESS: ${data.content}`]);
        synthAudio.playSuccess();
        if (mascotMood !== 'celebrating') {
          setMascotMood('happy');
        }
        ws.close();
      } else if (data.type === 'error') {
        setTerminalLogs(prev => [...prev, `>> EXCEPTION: ${data.content}`]);
        synthAudio.playFailure();
        setMascotMood('error');
        ws.close();
      }
    };

    ws.onclose = () => {
      setIsRunning(false);
    };

    ws.onerror = () => {
      setTerminalLogs(prev => [...prev, '>> ERROR: WEBSOCKET COMPILER INTERFACE OFFLINE.']);
      synthAudio.playFailure();
      setMascotMood('error');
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

  // Check objective checklists states in real time
  const getObjectiveStatus = (objId: string) => {
    const inputNode = nodes.find(n => n.type === 'input');
    const promptNode = nodes.find(n => n.type === 'prompt' || (n.data as any)?.label?.includes('PROMPT'));
    const llmNode = nodes.find(n => n.type === 'llm' || (n.data as any)?.label?.includes('LLM'));
    const contextNode = nodes.find(n => n.type === 'context' || (n.type === 'input' && n.id !== inputNode?.id));
    const promptText = (((promptNode?.data as any)?.label || '') as string);

    if (objId === 'connected') {
      if (questId === 'w1-m3') {
        return !!inputNode && !!contextNode && !!promptNode && !!llmNode &&
          edges.some(e => e.source === inputNode.id && e.target === promptNode.id) &&
          edges.some(e => e.source === contextNode.id && e.target === promptNode.id) &&
          edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
      }
      return !!inputNode && !!promptNode && !!llmNode &&
        edges.some(e => e.source === inputNode.id && e.target === promptNode.id) &&
        edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    }

    if (objId === 'role') {
      if (questId === 'w1-m3') {
        return /tutor|teacher|instructor|helper|assistant/i.test(promptText);
      }
      return /writer|story\s*teller|author|creator|narrator|poet/i.test(promptText);
    }

    if (objId === 'variable') {
      return /\{topic\}|\{subject\}/i.test(promptText);
    }

    if (objId === 'variables') {
      return /\{context\}/i.test(promptText) && /\{question\}|\{input\}/i.test(promptText);
    }

    if (objId === 'instruction') {
      return /joke|funny|laugh|comedy/i.test(promptText);
    }

    if (objId === 'ran') {
      return metrics?.status === 'SUCCESS' && !isRunning;
    }

    return false;
  };

  return (
    <div className={`min-h-screen ${isDark ? 'dark bg-dark-slate text-white' : 'bg-white text-black'} font-body flex flex-col justify-between select-none relative overflow-hidden`}>
      
      {/* Success Fanfare Quest Complete Modal */}
      {questCompleteModal && activeQuest && (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-sp-4 crt-effect">
          <div className="border-5 border-success p-sp-5 bg-black max-w-md w-full text-center space-y-sp-4 text-white relative">
            <div className="absolute top-2 right-2 font-mono text-[8px] text-success animate-pulse">
              SYSTEM_COMPILE_DECRYPTION_SUCCESS
            </div>
            
            <div className="flex justify-center">
              <RobotCompanion size={120} mood="celebrating" />
            </div>

            <h3 className="font-headline text-lg text-lime-green tracking-wider uppercase">
              MISSION ACCOMPLISHED!
            </h3>

            <p className="font-mono text-xs uppercase leading-relaxed text-gray-300">
              Quest "{activeQuest.title}" has been successfully compiled and validated in the cognitive stream network core.
            </p>

            <div className="border-3 border-success p-sp-3 bg-green-950/20 grid grid-cols-2 gap-2 text-center">
              <div>
                <span className="block font-mono text-[10px] text-gray-400">CREDITS EARNED</span>
                <span className="font-headline text-lg text-yellow-500">+{activeQuest.rewardCoins} COINS</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] text-gray-400">EXPERIENCE GAIN</span>
                <span className="font-headline text-lg text-success">+{activeQuest.rewardXp} XP</span>
              </div>
            </div>

            <button
              onClick={() => { synthAudio.playClick(); onNavigate('dashboard'); }}
              className="w-full bg-success text-white border-3 border-black py-sp-2 font-headline text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-all"
            >
              [ RETURN TO MAP ROADMAP ]
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Toolbar */}
      <header className="border-b-5 border-black px-sp-4 py-sp-2 flex justify-between items-center bg-white dark:bg-dark-slate relative z-10">
        <div className="flex items-center space-x-sp-4">
          <button
            onClick={() => { synthAudio.playClick(); onNavigate('dashboard'); }}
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
            onPaneClick={onPaneClick}
            fitView
          >
            <Controls className="border-3 border-black rounded-none shadow-none text-black bg-white" />
            <MiniMap 
              className="border-3 border-black rounded-none"
              nodeColor={n => {
                if (n.type === 'input') return '#00f0ff';
                if (n.type === 'prompt') return '#9d4edd';
                if (n.type === 'context') return '#ffa500';
                return '#39ff14';
              }}
              maskColor="rgba(0,0,0,0.1)"
              bgColor={isDark ? '#000000' : '#ffffff'}
            />
            <Background color={isDark ? '#555555' : '#cccccc'} gap={16} />
          </ReactFlow>
        </section>

        {/* Sidebar Panel */}
        <section className="lg:col-span-1 p-sp-4 bg-white dark:bg-black flex flex-col justify-between h-full overflow-y-auto border-t-5 lg:border-t-0 border-black">
          
          <div className="space-y-sp-4 flex-grow flex flex-col justify-between">
            {/* Sidebar Tabs */}
            {questId && activeQuest ? (
              <div className="flex border-b-3 border-black mb-sp-3 shrink-0">
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('mentor'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-tight text-center border-r border-black transition-colors ${activeSidebarTab === 'mentor' ? 'bg-neon-purple text-white font-bold' : 'bg-white dark:bg-black text-black dark:text-white'}`}
                >
                  AI_MENTOR
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('properties'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-tight text-center border-r border-black transition-colors ${activeSidebarTab === 'properties' ? 'bg-neon-purple text-white font-bold' : 'bg-white dark:bg-black text-black dark:text-white'}`}
                >
                  PROPERTIES
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('concepts'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-tight text-center transition-colors ${activeSidebarTab === 'concepts' ? 'bg-neon-purple text-white font-bold' : 'bg-white dark:bg-black text-black dark:text-white'}`}
                >
                  CONCEPTS
                </button>
              </div>
            ) : (
              <h3 className="font-headline text-xs uppercase border-b-2 border-black pb-1 shrink-0">
                CANVAS NODE CONFIG
              </h3>
            )}

            {/* Tab Contents */}
            <div className="flex-grow overflow-y-auto min-h-[220px]">
              
              {/* Tab 1: AI Mentor Guide */}
              {activeSidebarTab === 'mentor' && activeQuest && (
                <div className="space-y-sp-3 flex flex-col h-full justify-between">
                  {/* Mascot Dialogue Header */}
                  <div className="border-3 border-black p-sp-2 bg-gray-100 dark:bg-dark-slate flex items-start space-x-sp-2 shrink-0">
                    <RobotCompanion size={54} mood={mascotMood} />
                    <div className="flex-grow min-w-0">
                      <span className="font-mono text-[9px] font-bold text-cyber-cyan block uppercase">COMPANION MENTOR:</span>
                      <p className="font-body text-[11px] leading-tight text-black dark:text-white truncate-2-lines">
                        {activeQuest.mentorScript[currentStep]?.text}
                      </p>
                    </div>
                  </div>

                  {/* Step Slider Navigation */}
                  <div className="flex justify-between items-center shrink-0 border-t border-b border-black py-1">
                    <button
                      disabled={currentStep === 0}
                      onClick={() => { synthAudio.playClick(); setCurrentStep(prev => prev - 1); }}
                      className="font-mono text-[9px] uppercase hover:text-cyber-cyan disabled:opacity-40"
                    >
                      &lt;&lt; PREV
                    </button>
                    <span className="font-mono text-[9px] uppercase">
                      STEP {currentStep + 1} / {activeQuest.mentorScript.length}
                    </span>
                    <button
                      disabled={currentStep === activeQuest.mentorScript.length - 1}
                      onClick={() => { synthAudio.playClick(); setCurrentStep(prev => prev + 1); }}
                      className="font-mono text-[9px] uppercase hover:text-cyber-cyan disabled:opacity-40"
                    >
                      NEXT &gt;&gt;
                    </button>
                  </div>

                  {/* Mission success checklist */}
                  <div className="border-3 border-black p-sp-2 bg-yellow-100/10 flex-grow overflow-y-auto">
                    <span className="font-headline text-[10px] text-cyber-cyan block mb-2 uppercase">MISSION OBJECTIVES:</span>
                    <ul className="space-y-sp-2">
                      {activeQuest.objectives.map(obj => {
                        const done = getObjectiveStatus(obj.id);
                        return (
                          <li key={obj.id} className="flex items-center space-x-2 text-[10px] font-mono leading-tight">
                            <span className={`shrink-0 w-3.5 h-3.5 flex items-center justify-center border border-black ${done ? 'bg-success text-white' : 'bg-white text-black'}`}>
                              {done ? '✓' : ''}
                            </span>
                            <span className={done ? 'line-through opacity-60 text-success' : 'text-black dark:text-white'}>
                              {obj.text}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}

              {/* Tab 2: Node Properties (Editable inputs) */}
              {activeSidebarTab === 'properties' && (
                <div className="space-y-sp-3">
                  {selectedNodeId ? (
                    <div className="space-y-sp-2">
                      <div className="font-mono text-[10px] text-gray-500 uppercase">SELECTED NODE ID: {selectedNodeId}</div>
                      <label className="block font-headline text-xs uppercase tracking-wider">
                        NODE LABEL CONTENT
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

                  {/* Component palette selector (Hide in mission if you want, but keep active for sandboxing) */}
                  <div className="pt-2 border-t border-gray-300 dark:border-gray-800">
                    <label className="block font-headline text-xs uppercase tracking-wider mb-2">
                      BLOCK PALETTE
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
                      {/* Orange context nodes added for RAG quests */}
                      {(questId === 'w1-m3' || !questId) && (
                        <button
                          onClick={() => handleAddNode('context')}
                          className="border-3 border-black bg-white dark:bg-black text-yellow-500 font-mono text-xs uppercase py-1 text-left px-2 hover:bg-yellow-500 hover:text-black transition-colors"
                        >
                          [+] ADD CONTEXT NODE
                        </button>
                      )}
                      <button
                        onClick={() => handleAddNode('llm')}
                        className="border-3 border-black bg-white dark:bg-black text-lime-green font-mono text-xs uppercase py-1 text-left px-2 hover:bg-lime-green hover:text-black transition-colors"
                      >
                        [+] ADD LLM NODE
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Concept Trading Cards */}
              {activeSidebarTab === 'concepts' && activeQuest && (
                <div className="space-y-sp-3 h-full overflow-y-auto">
                  {activeQuest.concepts.map(cid => {
                    const card = conceptCards[cid];
                    if (!card) return null;
                    return (
                      <div key={card.id} className="border-3 border-black p-sp-2 bg-black text-white relative flex flex-col justify-between">
                        <div>
                          <div className="absolute top-1 right-2 font-mono text-[7px] text-neon-purple">
                            CONCEPT_CARD
                          </div>
                          <h4 className="font-headline text-xs text-cyber-cyan uppercase tracking-wider mb-1">
                            {card.title}
                          </h4>
                          <p className="font-body text-[10px] leading-tight text-gray-400">
                            {card.definition}
                          </p>
                        </div>
                        <div className="border border-dashed border-gray-700 p-1 bg-gray-900 mt-2 font-mono text-[9px] text-lime-green">
                          <span className="block text-[8px] text-gray-500 uppercase">SYNTAX / EXAMPLE:</span>
                          "{card.example}"
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          </div>

          {/* X-Ray Diagnostics Terminal */}
          <div className="border-4 border-black p-3 bg-black text-white font-mono text-[10px] space-y-sp-2 h-64 flex flex-col justify-between mt-sp-4 relative shrink-0">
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
