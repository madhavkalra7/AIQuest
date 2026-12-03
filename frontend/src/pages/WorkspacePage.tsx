import { API_URL, WS_URL } from '../utils/api';
import { GameGuide } from '../components/GuideCharacter';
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
  Handle,
  Position,
  BackgroundVariant,
} from '@xyflow/react';
import type { Connection, Edge, Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// Custom Visual Node Components to conform strictly to Purple Stream (Design.md)
// Custom Visual Node Components to conform strictly to Purple Stream (Design.md)
const InputNode = ({ data, selected }: any) => (
  <div className="border border-gray-300 dark:border-border-color bg-gray-100 dark:bg-dark-surface text-black dark:text-text-primary font-body text-xs p-sp-2 text-left relative min-w-[170px] select-text rounded-[6px] hover:shadow-[0_0_0_2px_#9146FF] transition-shadow duration-100">
    <div className="text-[10px] font-semibold text-primary dark:text-secondary uppercase tracking-wider mb-1">Input Node</div>
    <div className="leading-snug text-black dark:text-text-primary">{data.label}</div>
    <Handle type="source" position={Position.Right} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
    {selected && (
      <button
        onClick={(e) => { e.stopPropagation(); if (data.onDelete) data.onDelete(); }}
        className="absolute -top-3.5 -right-3.5 bg-transparent text-text-secondary hover:text-red-500 p-1 outline-none cursor-pointer transition-colors z-50 flex items-center justify-center"
        title="Delete Node"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          className="w-4 h-4"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    )}
  </div>
);

const PromptNode = ({ data, selected }: any) => (
  <div className="border border-gray-300 dark:border-border-color bg-gray-100 dark:bg-dark-surface text-black dark:text-text-primary font-body text-xs p-sp-2 text-left relative min-w-[220px] select-text rounded-[6px] hover:shadow-[0_0_0_2px_#9146FF] transition-shadow duration-100">
    <div className="text-[10px] font-semibold text-primary dark:text-secondary uppercase tracking-wider mb-1">Prompt Template</div>
    <div className="leading-snug break-words whitespace-pre-wrap text-black dark:text-text-primary">{data.label}</div>
    <Handle type="target" position={Position.Left} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
    <Handle type="source" position={Position.Right} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
    {selected && (
      <button
        onClick={(e) => { e.stopPropagation(); if (data.onDelete) data.onDelete(); }}
        className="absolute -top-3.5 -right-3.5 bg-transparent text-text-secondary hover:text-red-500 p-1 outline-none cursor-pointer transition-colors z-50 flex items-center justify-center"
        title="Delete Node"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          className="w-4 h-4"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    )}
  </div>
);

const ContextNode = ({ data, selected }: any) => (
  <div className="border border-gray-300 dark:border-border-color bg-gray-100 dark:bg-dark-surface text-black dark:text-text-primary font-body text-xs p-sp-2 text-left relative min-w-[200px] select-text rounded-[6px] hover:shadow-[0_0_0_2px_#9146FF] transition-shadow duration-100">
    <div className="text-[10px] font-semibold text-primary dark:text-secondary uppercase tracking-wider mb-1">Context Reference</div>
    <div className="leading-snug break-words whitespace-pre-wrap text-black dark:text-text-primary">{data.label}</div>
    <Handle type="source" position={Position.Right} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
    {selected && (
      <button
        onClick={(e) => { e.stopPropagation(); if (data.onDelete) data.onDelete(); }}
        className="absolute -top-3.5 -right-3.5 bg-transparent text-text-secondary hover:text-red-500 p-1 outline-none cursor-pointer transition-colors z-50 flex items-center justify-center"
        title="Delete Node"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          className="w-4 h-4"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    )}
  </div>
);

const LlmNode = ({ data, selected }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const provider = data.provider || 'openai';
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as any)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options = [
    { value: 'openai', label: 'OpenAI (gpt-5.4-mini)' },
    { value: 'openai-luna', label: 'OpenAI (gpt-6-luna)' },
    { value: 'gemini', label: 'Gemini (gemini-3.5-flash-lite)' },
    { value: 'gemini-flash', label: 'Gemini (gemini-2.5-flash)' },
    { value: 'groq', label: 'Groq (qwen3.8-27b)' }
  ];

  const currentOption = options.find(opt => opt.value === provider) || options[0];

  return (
    <div 
      ref={containerRef}
      className="border border-gray-300 dark:border-border-color bg-gray-100 dark:bg-dark-surface text-black dark:text-text-primary font-body text-xs p-sp-2 text-left relative min-w-[210px] select-text rounded-[6px] hover:shadow-[0_0_0_2px_#9146FF] transition-shadow duration-100"
    >
      <div className="text-[10px] font-semibold text-primary dark:text-secondary uppercase tracking-wider mb-2">LLM Processor</div>
      
      {/* Custom Premium Dropdown Container */}
      <div className="relative mb-1" onPointerDown={e => e.stopPropagation()}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full bg-white dark:bg-[#1E222B] text-black dark:text-text-primary text-[10px] py-1.5 px-2.5 rounded-[4px] border border-[#cbd5e1] dark:border-[#3f3f46] outline-none focus:border-primary flex justify-between items-center cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-[#272b35] font-medium"
        >
          <span>{currentOption.label}</span>
          <svg 
            className={`w-3.5 h-3.5 fill-current opacity-80 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
            viewBox="0 0 20 20"
          >
            <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
          </svg>
        </button>

        {/* Floating Dropdown Panel */}
        {isOpen && (
          <div className="absolute left-0 right-0 mt-1 bg-white dark:bg-[#1E222B] border border-[#cbd5e1] dark:border-[#3f3f46] rounded-[4px] shadow-xl z-55 overflow-hidden py-1 animate-in fade-in slide-in-from-top-1 duration-150">
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  if (data.onProviderChange) data.onProviderChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 text-[10px] font-medium transition-colors hover:bg-primary hover:text-white flex items-center justify-between ${
                  provider === opt.value 
                    ? 'bg-primary/10 text-primary dark:text-[#9146FF]' 
                    : 'text-black dark:text-text-primary'
                }`}
              >
                <span>{opt.label}</span>
                {provider === opt.value && <span className="text-[8px]">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      
      <Handle type="target" position={Position.Left} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
      <Handle type="source" position={Position.Right} style={{ top: '50%', background: '#9146FF', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
      
      {selected && (
        <button
          onClick={(e) => { e.stopPropagation(); if (data.onDelete) data.onDelete(); }}
          className="absolute -top-3.5 -right-3.5 bg-transparent text-text-secondary hover:text-red-500 p-1 outline-none cursor-pointer transition-colors z-50 flex items-center justify-center"
          title="Delete Node"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className="w-4 h-4"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
        </button>
      )}
    </div>
  );
};

const OutputNode = ({ data, selected }: any) => {
  const isError = data.status === 'ERROR';
  return (
    <div className={`border bg-gray-100 dark:bg-dark-surface text-black dark:text-text-primary font-body text-xs p-sp-2 text-left relative min-w-[200px] select-text rounded-[6px] transition-all duration-150 ${isError ? 'border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'border-[#00C853] shadow-[0_0_8px_rgba(0,200,83,0.5)]'} hover:shadow-[0_0_0_2px_#9146FF]`}>
      <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${isError ? 'text-red-500' : 'text-[#00C853]'}`}>
        {isError ? '⚠️ OUTPUT ERROR' : '✨ PIPELINE OUTPUT'}
      </div>
      <div className="leading-snug text-black dark:text-text-primary truncate max-w-[220px]">
        {data.label || 'Running inference...'}
      </div>
      <div className="text-[9px] text-text-secondary mt-1 font-mono uppercase">
        {isError ? 'Click to inspect error' : 'Click to read full story'}
      </div>
      <Handle type="target" position={Position.Top} style={{ left: '50%', transform: 'translateX(-50%)', background: '#00C853', border: '2px solid #0E0E10', width: '10px', height: '10px' }} />
      {selected && (
        <button
          onClick={(e) => { e.stopPropagation(); if (data.onDelete) data.onDelete(); }}
          className="absolute -top-3.5 -right-3.5 bg-transparent text-text-secondary hover:text-red-500 p-1 outline-none cursor-pointer transition-colors z-50 flex items-center justify-center"
          title="Delete Node"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className="w-4 h-4"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
        </button>
      )}
    </div>
  );
};

const nodeTypes = {
  input: InputNode,
  prompt: PromptNode,
  context: ContextNode,
  llm: LlmNode,
  output: OutputNode,
};

// Import curriculum configs and synth sfx
import { quests, conceptCards } from '../data/curriculum';
import { synthAudio } from '../utils/synthAudio';
import RobotCompanion from '../components/RobotCompanion';
import LibrarianGame from '../components/games/LibrarianGame';
import AgentCityGame from '../components/games/AgentCityGame';
import RagStationGame from '../components/games/RagStationGame';
import PromptCoachPanel from '../components/PromptCoachPanel';
import { completeQuest } from '../utils/progress';

import { useParams, useNavigate, useLocation } from 'react-router-dom';

interface WorkspacePageProps {
  projectId?: string;
  projectTitle?: string;
  initialConfigJson?: string;
  questId?: string;
  onNavigate?: (page: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export default function WorkspacePage({
  projectId: propProjectId,
  projectTitle: propProjectTitle,
  initialConfigJson: propInitialConfigJson,
  questId: propQuestId,
  onNavigate,
  isDark = true,
  onToggleTheme,
}: WorkspacePageProps) {
  const { projectId: routeProjectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const projectId = propProjectId || routeProjectId || '';

  // Extract from state if passed via navigate
  const routerState = location.state as {
    projectId?: string;
    projectTitle?: string;
    initialConfigJson?: string;
    questId?: string;
  } | null;

  const [projectTitle, setProjectTitle] = useState(
    propProjectTitle || routerState?.projectTitle || 'Loading Project...'
  );
  const [initialConfigJson, setInitialConfigJson] = useState(
    propInitialConfigJson || routerState?.initialConfigJson || '{}'
  );
  const questId = propQuestId || routerState?.questId;
  const [loading, setLoading] = useState(
    !propInitialConfigJson && !routerState?.initialConfigJson
  );

  const { getToken, user, isGuest } = useAQuestAuth();
  
  // Find current quest configs if loaded in Guided Mission Mode
  const activeQuest = quests.find(q => q.id === questId);

  // Load project config dynamically if loaded without state
  useEffect(() => {
    if (!loading) return;

    const fetchProjectData = async () => {
      if (isGuest) {
        const cached = localStorage.getItem('aiquest_guest_projects');
        if (cached) {
          const list = JSON.parse(cached);
          const found = list.find((p: any) => p.id === projectId);
          if (found) {
            setProjectTitle(found.title);
            setInitialConfigJson(found.config);
          } else {
            setProjectTitle('Sandbox: Creative Story Desk');
            setInitialConfigJson(JSON.stringify({ nodes: [], edges: [] }));
          }
        }
        setLoading(false);
        return;
      }

      try {
        const token = await getToken();
        const response = await fetch(`${API_URL}/api/projects/${projectId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setProjectTitle(data.project.title);
          setInitialConfigJson(data.project.config);
        } else {
          setProjectTitle('Project Not Found');
        }
      } catch (err) {
        console.error('Failed to load project:', err);
        setProjectTitle('Error Connection Refused');
      } finally {
        setLoading(false);
      }
    };

    fetchProjectData();
  }, [loading, projectId, isGuest, getToken]);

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

  const cleanNodes = (nds: Node[]) => nds.map(n => {
    const isLlm = n.type === 'llm';
    return {
      ...n,
      data: {
        ...n.data,
        provider: isLlm ? (n.data?.provider || 'openai') : n.data?.provider,
        label: isLlm ? (n.data?.provider ? n.data.label : 'LLM: OpenAI (gpt-5.4-mini)') : n.data?.label
      },
      style: {
        ...n.style,
        background: 'transparent',
        border: 'none',
        padding: 0,
        boxShadow: 'none',
      }
    };
  });

  const config = parseConfig();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(cleanNodes(config.nodes));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(config.edges);

  // Update state when initialConfigJson is fetched/populated
  useEffect(() => {
    if (loading) return;
    try {
      const parsed = JSON.parse(initialConfigJson);
      const nds = cleanNodes(parsed.nodes || []);
      const eds = parsed.edges || [];
      setNodes(nds);
      setEdges(eds);
    } catch (e) {
      console.error("Failed to parse loaded config JSON:", e);
    }
  }, [initialConfigJson, loading]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodeLabel, setNodeLabel] = useState('');
  
  const [isRunning, setIsRunning] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>(['READY TO LAUNCH COGNITIVE DECK CORE.']);
  const [tokenOutput, setTokenOutput] = useState('');
  const [metrics, setMetrics] = useState<{ latency: string; tokens: string; status: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true); // Open by default for guided tasks

  // Quest UI States
  const [activeSidebarTab, setActiveSidebarTab] = useState<'mentor' | 'properties' | 'concepts' | 'output' | 'coach'>(questId ? 'mentor' : 'properties');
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
    setNodeLabel((node.data as any)?.label as string || '');
    
    if (node.type === 'output') {
      setActiveSidebarTab('output');
    } else if (questId) {
      setActiveSidebarTab('properties');
    }
    setSidebarOpen(true); // Automatically open tools panel when editing a node
  };

  // Deselect on canvas click to return to Mentor Guide
  const onPaneClick = () => {
    setSelectedNodeId(null);
    if (questId) {
      setActiveSidebarTab('mentor');
    }
  };

  // Delete node handler (triggered by selection trash can icon click)
  const deleteNode = useCallback((id: string) => {
    synthAudio.playClick();
    setNodes(nds => nds.filter(n => n.id !== id));
    setEdges(eds => eds.filter(e => e.source !== id && e.target !== id));
    if (selectedNodeId === id) {
      setSelectedNodeId(null);
    }
    setSaveStatus('UNSAVED CHANGES');
  }, [selectedNodeId, setNodes, setEdges]);

  // Delete edge on double click
  const onEdgeDoubleClick = useCallback((_e: any, edge: Edge) => {
    synthAudio.playClick();
    setEdges(eds => eds.filter(e => e.id !== edge.id));
    setSaveStatus('UNSAVED CHANGES');
  }, [setEdges]);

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

    if (type === 'input') {
      label = 'INPUT: Enter query here';
    } else if (type === 'prompt') {
      label = 'PROMPT: Create template instructions';
    } else if (type === 'context') {
      label = 'CONTEXT: Reference data facts';
    } else {
      label = 'LLM: OpenAI (gpt-5.4-mini)';
    }

    const newNode: Node = {
      id,
      type,
      position: { x: 100 + nodes.length * 30, y: 100 + nodes.length * 30 },
      data: { 
        label,
        provider: type === 'llm' ? 'openai' : undefined
      },
      style: {
        background: 'transparent',
        border: 'none',
        padding: 0,
        boxShadow: 'none',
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
      const response = await fetch(`${API_URL}/api/projects`, {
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

  // Execute flow pipeline compiler run
  const handleRunPipeline = () => {
    if (isRunning) return;
    synthAudio.playClick();

    setIsRunning(true);
    setTokenOutput('');
    setMetrics(null);
    setTerminalLogs(['ESTABLISHING WEBSOCKET COMPILER COGNITIVE LINK...']);
    setMascotMood('thinking');

    // Auto-open sidebar and focus Output tab
    setSidebarOpen(true);
    setActiveSidebarTab('output');

    // Find or create output node
    const promptNode = nodes.find(n => n.type === 'prompt' || (n.data as any)?.label?.includes('PROMPT'));
    const llmNode = nodes.find(n => n.type === 'llm');
    const existingOutput = nodes.find(n => n.type === 'output');
    
    const outputNodeId = existingOutput?.id || `output_${Date.now()}`;
    const outputNodePosition = {
      x: promptNode ? promptNode.position.x + 80 : 360,
      y: promptNode ? promptNode.position.y + 190 : 340
    };

    if (!existingOutput) {
      // Create new output node
      const newOutputNode: Node = {
        id: outputNodeId,
        type: 'output',
        position: outputNodePosition,
        data: { label: 'Running inference...', status: 'RUNNING' },
        style: {
          background: 'transparent',
          border: 'none',
          padding: 0,
          boxShadow: 'none',
        }
      };

      setNodes(nds => [...nds, newOutputNode]);

      // Connect LLM node to output node
      if (llmNode) {
        const newEdge: Edge = {
          id: `edge_llm_output_${Date.now()}`,
          source: llmNode.id,
          target: outputNodeId,
          type: 'straight',
          style: { strokeWidth: 3, stroke: '#00C853' }
        };
        setEdges(eds => [...eds, newEdge]);
      }
    } else {
      // Reset existing output node status and force position & transparent styling
      setNodes(nds => nds.map(n => n.type === 'output' ? { 
        ...n, 
        position: outputNodePosition,
        style: {
          background: 'transparent',
          border: 'none',
          padding: 0,
          boxShadow: 'none',
        },
        data: { ...n.data, label: 'Running inference...', status: 'RUNNING' } 
      } : n));
    }

    const ws = new WebSocket(`${WS_URL}/ws/execute`);
    socketRef.current = ws;

    ws.onopen = () => {
      setTerminalLogs(prev => [...prev, 'LINK SECURED. DISPATCHING SCHEMATIC CANVASES...']);
      ws.send(JSON.stringify({
        clerkId: isGuest ? '' : (user?.id || ''),
        nodes: nodes.some(n => n.type === 'output') ? nodes : [...nodes, { 
          id: outputNodeId, 
          type: 'output', 
          position: outputNodePosition, 
          data: { label: 'Running inference...', status: 'RUNNING' },
          style: {
            background: 'transparent',
            border: 'none',
            padding: 0,
            boxShadow: 'none',
          }
        }],
        edges: edges.some(e => e.target === outputNodeId) ? edges : (llmNode ? [...edges, { id: `edge_llm_output_${Date.now()}`, source: llmNode.id, target: outputNodeId, type: 'straight', style: { strokeWidth: 3, stroke: '#00C853' } }] : edges),
        questId
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'log') {
        setTerminalLogs(prev => [...prev, data.content]);
      } else if (data.type === 'token') {
        setTokenOutput(prev => {
          const next = prev + data.content;
          setNodes(nds => nds.map(n => n.type === 'output' ? { ...n, data: { ...n.data, label: next } } : n));
          return next;
        });
      } else if (data.type === 'xray') {
        setMetrics(data.stats);
      } else if (data.type === 'quest_complete') {
        synthAudio.playFanfare();
        setQuestCompleteModal(true);
        setMascotMood('celebrating');
      } else if (data.type === 'success') {
        setTerminalLogs(prev => [...prev, `>> SUCCESS: ${data.content}`]);
        synthAudio.playSuccess();
        
        // Mark output node as success
        setNodes(nds => nds.map(n => n.type === 'output' ? { ...n, data: { ...n.data, status: 'SUCCESS' } } : n));
        
        if (isGuest) {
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

            if (mascotMood !== 'celebrating') {
              setMascotMood('happy');
            }
          }
        } else {
          // Logged-in user: Update progress in database!
          const syncProgress = async () => {
            try {
              const token = await getToken();
              const response = await fetch(`${API_URL}/api/auth/progress`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                  xpToAdd: questId ? 50 : 10,
                  coinsToAdd: questId ? 20 : 5,
                  questId: questId || undefined
                })
              });
              if (response.ok) {
                if (questId) {
                  synthAudio.playFanfare();
                  setQuestCompleteModal(true);
                  setMascotMood('celebrating');
                } else {
                  if (mascotMood !== 'celebrating') {
                    setMascotMood('happy');
                  }
                }
              }
            } catch (err) {
              console.error('Failed to sync progress to database:', err);
            }
          };
          syncProgress();
        }
        ws.close();
      } else if (data.type === 'error') {
        setTerminalLogs(prev => [...prev, `>> EXCEPTION: ${data.content}`]);
        synthAudio.playFailure();
        setMascotMood('error');
        // Mark output node as error
        setNodes(nds => nds.map(n => n.type === 'output' ? { ...n, data: { label: data.content, status: 'ERROR' } } : n));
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-[#00f0ff] flex items-center justify-center font-mono text-xs uppercase select-none animate-pulse">
        [+] LOADING DECK SCHEMATICS...
      </div>
    );
  }

  // ---- Mini-game worlds render their own bespoke engine, not the node builder ----
  if (activeQuest && activeQuest.kind === 'librarian') {
    return (
      <LibrarianGame
        quest={activeQuest}
        isDark={isDark}
        onExit={() => { if (onNavigate) onNavigate('dashboard'); else navigate('/dashboard'); }}
        onComplete={() =>
          completeQuest({
            questId: activeQuest.id,
            rewardXp: activeQuest.rewardXp,
            rewardCoins: activeQuest.rewardCoins,
            isGuest,
            getToken,
          }).then(() => undefined)
        }
      />
    );
  }

  if (activeQuest && activeQuest.kind === 'toolcity') {
    return (
      <AgentCityGame
        quest={activeQuest}
        isDark={isDark}
        onExit={() => { if (onNavigate) onNavigate('dashboard'); else navigate('/dashboard'); }}
        onComplete={() =>
          completeQuest({
            questId: activeQuest.id,
            rewardXp: activeQuest.rewardXp,
            rewardCoins: activeQuest.rewardCoins,
            isGuest,
            getToken,
          }).then(() => undefined)
        }
      />
    );
  }

  if (activeQuest && activeQuest.kind === 'ragstation') {
    return (
      <RagStationGame
        quest={activeQuest}
        isDark={isDark}
        onExit={() => { if (onNavigate) onNavigate('dashboard'); else navigate('/dashboard'); }}
        onComplete={() =>
          completeQuest({
            questId: activeQuest.id,
            rewardXp: activeQuest.rewardXp,
            rewardCoins: activeQuest.rewardCoins,
            isGuest,
            getToken,
          }).then(() => undefined)
        }
      />
    );
  }

  return (
    <>
      <div className={`min-h-screen font-body flex flex-col justify-between select-none relative overflow-hidden transition-colors duration-150 ${isDark ? 'bg-dark-bg text-text-primary' : 'bg-white text-black'}`}>
        
        {/* Top Navigation Toolbar */}
      <header className={`border-b px-sp-4 py-3 flex justify-between items-center relative z-10 transition-colors ${isDark ? 'border-border-color bg-dark-surface text-text-primary' : 'border-gray-200 bg-gray-50 text-black'}`}>
        <div className="flex items-center space-x-sp-4">
          <button
            onClick={() => { synthAudio.playClick(); if (onNavigate) onNavigate('dashboard'); else navigate('/dashboard'); }}
            className={`font-headline font-semibold text-xs uppercase hover:text-primary transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}
          >
            &lt;&lt; BACK_TO_DECK
          </button>
          <div className={`font-headline text-lg font-bold uppercase tracking-wider transition-colors ${isDark ? 'text-text-primary' : 'text-black'}`}>
            {projectTitle}
          </div>
        </div>

        <div className="flex items-center space-x-sp-3">
          {activeQuest && /^w[1-5]-/.test(activeQuest.id) && <GameGuide key={activeQuest.id} questId={activeQuest.id} script={activeQuest.mentorScript} />}

          {saveStatus && (
            <span className="font-mono text-[10px] font-bold bg-[#ff007f] text-white px-2 py-0.5 animate-pulse uppercase rounded-[2px]">
              {saveStatus}
            </span>
          )}
          <button
            onClick={handleSaveProject}
            className="bg-primary hover:bg-primary-hover text-white px-sp-3 py-1.5 font-headline font-semibold text-xs uppercase rounded transition-colors border border-transparent"
          >
            SAVE_WORKSPACE
          </button>
          <button
            onClick={onToggleTheme}
            className={`px-sp-3 py-1.5 font-headline font-semibold text-xs uppercase rounded transition-colors border ${isDark ? 'bg-dark-bg hover:bg-border-color text-text-primary border-border-color' : 'bg-white hover:bg-gray-100 text-black border-gray-300'}`}
          >
            {isDark ? '[THEME: DARK]' : '[THEME: LIGHT]'}
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-grow flex relative z-10 h-[calc(100vh-140px)] overflow-hidden">
        
        {/* React Flow Visual Canvas */}
        <section className={`flex-grow relative h-full min-h-[400px] transition-colors ${isDark ? 'bg-[#1e222b]' : 'bg-white'}`}>
          <div className="w-full h-full min-h-[400px] relative">
            {/* Floating button when sidebar panel is hidden */}
            {!sidebarOpen && (
              <button
                onClick={() => { synthAudio.playClick(); setSidebarOpen(true); }}
                className="absolute top-4 right-4 z-20 bg-primary hover:bg-primary-hover text-white border-2 border-border-color px-4 py-2 font-headline font-bold text-[10px] uppercase rounded-[4px] shadow-lg animate-pulse"
              >
                🤖 SHOW AI MENTOR & TOOLS
              </button>
            )}

            <ReactFlow
              nodes={nodes.map(n => ({
                ...n,
                data: {
                  ...n.data,
                  onDelete: () => deleteNode(n.id),
                  onProviderChange: (provider: string) => {
                    let label = 'LLM: OpenAI (gpt-5.4-mini)';
                    if (provider === 'openai-luna') {
                      label = 'LLM: OpenAI (gpt-6-luna)';
                    } else if (provider === 'gemini') {
                      label = 'LLM: Gemini (gemini-3.5-flash-lite)';
                    } else if (provider === 'gemini-flash') {
                      label = 'LLM: Gemini (gemini-2.5-flash)';
                    } else if (provider === 'groq') {
                      label = 'LLM: Groq (qwen3.8-27b)';
                    }
                    
                    setNodes(nds => nds.map(node => {
                      if (node.id === n.id) {
                        return {
                          ...node,
                          data: { ...node.data, provider, label }
                        };
                      }
                      return node;
                    }));
                    
                    if (selectedNodeId === n.id) {
                      setNodeLabel(label);
                    }
                    setSaveStatus('UNSAVED CHANGES');
                  }
                }
              }))}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              onEdgeDoubleClick={onEdgeDoubleClick}
              fitView
            >
              <Controls className={`border rounded-[4px] shadow-lg transition-colors ${isDark ? 'border-border-color text-text-primary bg-dark-surface' : 'border-gray-300 text-black bg-white'}`} />
              <MiniMap 
                className={`border rounded-[6px] transition-colors ${isDark ? 'border-border-color' : 'border-gray-300'}`}
                nodeColor={n => {
                  if (n.type === 'input') return '#9146FF';
                  if (n.type === 'prompt') return '#9146FF';
                  if (n.type === 'context') return '#9146FF';
                  return '#9146FF';
                }}
                maskColor="rgba(0,0,0,0.5)"
                bgColor={isDark ? "#18181B" : "#ffffff"}
              />
              <Background 
                color={isDark ? "rgba(255, 255, 255, 0.22)" : "#cbd5e1"} 
                gap={20} 
                size={1.5} 
                variant={BackgroundVariant.Dots}
              />
            </ReactFlow>
          </div>
        </section>

        {/* Sidebar Panel - Rendered as absolute overlay slide drawer */}
        {sidebarOpen && (
          <section className={`absolute top-0 right-0 h-full w-[360px] md:w-[400px] p-sp-4 flex flex-col justify-between overflow-y-auto border-l z-30 shadow-2xl transition-all duration-300 ${isDark ? 'bg-dark-surface border-border-color text-text-primary' : 'bg-white border-gray-200 text-black'}`}>
            {/* Header with Close action button */}
            <div className="flex justify-between items-center border-b border-border-color pb-3 mb-3 shrink-0">
              <span className="font-headline text-[10px] font-bold text-secondary uppercase tracking-widest">
                ⚙️ WORKSPACE PANEL
              </span>
              <button
                onClick={() => { synthAudio.playClick(); setSidebarOpen(false); }}
                className="border border-error hover:bg-error hover:text-white text-error px-2 py-0.5 font-mono text-[9px] uppercase rounded-[4px] transition-colors"
              >
                [❌ COLLAPSE]
              </button>
            </div>
          
          <div className="space-y-sp-4 flex-grow flex flex-col justify-between">
            {/* Sidebar Tabs */}
            {questId && activeQuest ? (
              <div className={`flex space-x-2 border-b pb-3 shrink-0 ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('mentor'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'mentor' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  AI_MENTOR
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('properties'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'properties' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  PROPERTIES
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('concepts'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'concepts' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  CONCEPTS
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('output'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'output' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  OUTPUT
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('coach'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'coach' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  COACH
                </button>
              </div>
            ) : (
              <div className={`flex space-x-2 border-b pb-3 shrink-0 ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('properties'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'properties' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  PROPERTIES
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('output'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'output' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  OUTPUT
                </button>
                <button
                  onClick={() => { synthAudio.playClick(); setActiveSidebarTab('coach'); }}
                  className={`flex-grow py-1.5 font-headline text-[9px] uppercase tracking-wider rounded-[4px] border text-center transition-colors ${activeSidebarTab === 'coach' ? 'bg-primary border-transparent text-white font-bold' : (isDark ? 'bg-dark-bg border-border-color text-text-secondary hover:text-text-primary' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-black')}`}
                >
                  COACH
                </button>
              </div>
            )}

            {/* Tab Contents */}
            <div className="flex-grow overflow-y-auto min-h-[220px]">

              {/* AI Prompt Coach: LLM-as-judge feedback on the learner's prompt */}
              {activeSidebarTab === 'coach' && (
                <PromptCoachPanel isDark={isDark} questId={activeQuest?.id} nodes={nodes} />
              )}

              {/* Tab 1: AI Mentor Guide */}
              {activeSidebarTab === 'mentor' && activeQuest && (
                <div className="space-y-sp-3 flex flex-col h-full justify-between">
                  {/* Mascot Dialogue Header */}
                  <div className={`border p-3 rounded-[6px] flex items-start space-x-3 shrink-0 transition-colors ${isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50'}`}>
                    <RobotCompanion size={54} mood={mascotMood} skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} />
                    <div className="flex-grow min-w-0">
                      <span className="font-headline text-[10px] font-bold text-secondary block uppercase tracking-wider mb-1">AI COMPANION:</span>
                      <p className={`font-body text-xs leading-normal truncate-2-lines transition-colors ${isDark ? 'text-text-primary' : 'text-black'}`}>
                        {activeQuest.mentorScript[currentStep]?.text}
                      </p>
                    </div>
                  </div>

                  {/* Step Slider Navigation */}
                  <div className={`flex justify-between items-center shrink-0 border-t border-b py-2 transition-colors ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
                    <button
                      disabled={currentStep === 0}
                      onClick={() => { synthAudio.playClick(); setCurrentStep(prev => prev - 1); }}
                      className={`font-headline text-[10px] font-semibold uppercase tracking-wider border px-sp-2 py-0.5 rounded transition-colors disabled:opacity-30 ${isDark ? 'bg-dark-bg border-border-color text-text-primary hover:bg-primary hover:text-white hover:border-transparent' : 'bg-white border-gray-200 text-black hover:bg-primary hover:text-white'}`}
                    >
                      &lt;&lt; PREV
                    </button>
                    <span className={`font-mono text-[10px] uppercase transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>
                      STEP {currentStep + 1} / {activeQuest.mentorScript.length}
                    </span>
                    <button
                      disabled={currentStep === activeQuest.mentorScript.length - 1}
                      onClick={() => { synthAudio.playClick(); setCurrentStep(prev => prev + 1); }}
                      className={`font-headline text-[10px] font-semibold uppercase tracking-wider border px-sp-2 py-0.5 rounded transition-colors disabled:opacity-30 ${isDark ? 'bg-dark-bg border-border-color text-text-primary hover:bg-primary hover:text-white hover:border-transparent' : 'bg-white border-gray-200 text-black hover:bg-primary hover:text-white'}`}
                    >
                      NEXT &gt;&gt;
                    </button>
                  </div>

                  {/* Mission success checklist */}
                  <div className={`border p-3 rounded-[6px] flex-grow overflow-y-auto transition-colors ${isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50'}`}>
                    <span className="font-headline text-[10px] text-secondary font-bold block mb-3 uppercase tracking-wider">MISSION OBJECTIVES:</span>
                    <ul className="space-y-sp-2">
                      {activeQuest.objectives.map(obj => {
                        const done = getObjectiveStatus(obj.id);
                        return (
                          <li key={obj.id} className="flex items-center space-x-2 text-xs font-body leading-tight">
                            <span className={`shrink-0 w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors ${done ? 'bg-primary border-transparent text-white' : (isDark ? 'border-border-color bg-dark-surface text-text-secondary' : 'border-gray-300 bg-white text-gray-400')}`}>
                              {done ? '✓' : ''}
                            </span>
                            <span className={done ? 'line-through opacity-55 text-[#00C853] font-medium' : (isDark ? 'text-text-primary' : 'text-black')}>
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
                      <div className={`font-mono text-[9px] uppercase transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>SELECTED NODE ID: {selectedNodeId}</div>
                      <label className="block font-headline text-xs font-semibold uppercase tracking-wider mb-1">
                        NODE PARAMETER CONTENT
                      </label>
                      <textarea
                        value={nodeLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNodeLabel(val);
                          setNodes(nds =>
                            nds.map(node => {
                              if (node.id === selectedNodeId) {
                                  return {
                                    ...node,
                                    data: { ...node.data, label: val }
                                  };
                              }
                              return node;
                            })
                          );
                          setSaveStatus('UNSAVED CHANGES');
                        }}
                        placeholder="Configure parameter content..."
                        className={`w-full h-24 border p-3 font-body text-xs outline-none rounded-[4px] focus:border-primary transition-colors ${isDark ? 'bg-dark-bg border-border-color text-text-primary' : 'bg-white border-gray-300 text-black'}`}
                      />
                      <button
                        onClick={handleUpdateNodeLabel}
                        className="w-full bg-primary hover:bg-primary-hover text-white py-2 font-headline font-semibold text-xs uppercase tracking-wider rounded-[4px] transition-colors border border-transparent"
                      >
                        APPLY VARIABLES
                      </button>
                    </div>
                  ) : (
                    <div className="border border-dashed border-border-color p-3 text-center font-mono text-[11px] text-text-secondary uppercase rounded-[4px]">
                      CLICK A CANVAS NODE TO EDIT VARIABLES
                    </div>
                  )}

                  {/* Component palette selector */}
                  <div className={`pt-3 border-t ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
                    <label className="block font-headline text-xs font-semibold uppercase tracking-wider mb-2">
                      BLOCK PALETTE
                    </label>
                    <div className="grid grid-cols-1 gap-sp-2">
                      <button
                        onClick={() => handleAddNode('input')}
                        className={`border font-body text-xs uppercase py-2 text-left px-3 rounded-[4px] hover:bg-primary hover:border-transparent hover:text-white transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-300 bg-white text-black'}`}
                      >
                        [+] ADD INPUT NODE
                      </button>
                      <button
                        onClick={() => handleAddNode('prompt')}
                        className={`border font-body text-xs uppercase py-2 text-left px-3 rounded-[4px] hover:bg-primary hover:border-transparent hover:text-white transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-300 bg-white text-black'}`}
                      >
                        [+] ADD PROMPT NODE
                      </button>
                      {/* Orange context nodes added for RAG quests */}
                      {(questId === 'w1-m3' || !questId) && (
                        <button
                          onClick={() => handleAddNode('context')}
                          className={`border font-body text-xs uppercase py-2 text-left px-3 rounded-[4px] hover:bg-primary hover:border-transparent hover:text-white transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-300 bg-white text-black'}`}
                        >
                          [+] ADD CONTEXT NODE
                        </button>
                      )}
                      <button
                        onClick={() => handleAddNode('llm')}
                        className={`border font-body text-xs uppercase py-2 text-left px-3 rounded-[4px] hover:bg-primary hover:border-transparent hover:text-white transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-300 bg-white text-black'}`}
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
                      <div key={card.id} className={`border p-3 rounded-[6px] relative flex flex-col justify-between transition-colors ${isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50'}`}>
                        <div>
                          <div className="absolute top-1 right-2 font-mono text-[7px] text-secondary">
                            CONCEPT_CARD
                          </div>
                          <h4 className="font-headline text-xs text-secondary font-bold uppercase tracking-wider mb-1">
                            {card.title}
                          </h4>
                          <p className={`font-body text-[11px] leading-normal transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-600'}`}>
                            {card.definition}
                          </p>
                        </div>
                        <div className={`border border-dashed p-2 mt-2 font-mono text-[9px] text-[#00C853] rounded-[4px] transition-colors ${isDark ? 'border-border-color bg-dark-surface' : 'border-gray-300 bg-white'}`}>
                          <span className={`block text-[8px] uppercase transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-400'}`}>SYNTAX / EXAMPLE:</span>
                          "{card.example}"
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Tab 4: Live Compiler Output Viewer */}
              {activeSidebarTab === 'output' && (
                <div className="space-y-sp-3 flex flex-col h-full justify-between">
                  <div className={`border p-sp-3 rounded-[6px] flex-grow overflow-y-auto max-h-[500px] scrollbar-thin transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-200 bg-gray-50 text-black'}`}>
                    <div className="flex justify-between items-center border-b border-border-color pb-2 mb-3 shrink-0">
                      <span className="font-headline text-[9px] font-bold text-primary uppercase tracking-wider">
                        ✨ Generated Output
                      </span>
                      {tokenOutput && (
                        <button
                          onClick={() => {
                            synthAudio.playClick();
                            navigator.clipboard.writeText(tokenOutput);
                            alert("Copied to clipboard!");
                          }}
                          className={`px-2 py-0.5 font-mono text-[8px] uppercase rounded-[2px] border ${isDark ? 'border-border-color hover:bg-dark-surface' : 'border-gray-300 hover:bg-gray-100'}`}
                        >
                          📋 Copy
                        </button>
                      )}
                    </div>

                    {tokenOutput ? (
                      <div className="whitespace-pre-wrap font-body text-xs leading-relaxed select-text text-black dark:text-text-primary">
                        {tokenOutput}
                      </div>
                    ) : (
                      <div className="h-full flex items-center justify-center text-center font-mono text-[10px] text-text-secondary uppercase">
                        {isRunning ? (
                          <span className="animate-pulse">🔄 Streaming from {String(nodes.find(n => n.type === 'llm')?.data?.label || 'LLM').replace(/^LLM:\s*/, '')}...</span>
                        ) : (
                          "No output generated yet. Click Run Pipeline to compile."
                        )}
                      </div>
                    )}
                  </div>

                  {metrics && (
                    <div className={`border p-3 rounded-[6px] grid grid-cols-2 gap-2 text-center text-[10px] uppercase shrink-0 transition-colors ${isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50'}`}>
                      <div>
                        <span className={`block font-mono text-[8px] transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>Latency</span>
                        <span className="font-headline font-bold text-primary">{metrics.latency}</span>
                      </div>
                      <div>
                        <span className={`block font-mono text-[8px] transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>Tokens Out</span>
                        <span className="font-headline font-bold text-secondary">{metrics.tokens}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* X-Ray Diagnostics Terminal */}
          <div className={`border p-4 rounded-[6px] font-mono text-[10px] flex flex-col justify-between mt-sp-4 relative shrink-0 transition-colors ${isDark ? 'border-border-color bg-dark-bg text-text-primary' : 'border-gray-200 bg-gray-50 text-black'}`}>
            <div className="absolute -top-3 left-4 border border-border-color bg-[#EB0400] px-2 py-0.5 font-mono text-[8px] text-white uppercase font-bold rounded-[2px] animate-pulse">
              LIVE_DIAGNOSTICS_COMPILER
            </div>

            {/* Logs stream container */}
            <div className={`flex-grow overflow-y-auto space-y-1 max-h-[110px] border-b pb-2 scrollbar-thin mt-2 transition-colors ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
              {terminalLogs.map((log, index) => (
                <div key={index} className={`font-medium transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-600'}`}>
                  {log}
                </div>
              ))}
              {tokenOutput && (
                <div className="text-[#00C853] whitespace-pre-wrap leading-tight mt-2 border-t border-border-color pt-2">
                  &gt;&gt; OUTPUT: {tokenOutput}
                </div>
              )}
            </div>

            {/* Latency and telemetry metrics */}
            <div className={`grid grid-cols-3 gap-2 text-[9px] uppercase border-b py-2 transition-colors ${isDark ? 'border-border-color' : 'border-gray-200'}`}>
              <div>
                <span className={`transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>DELAY:</span>
                <span className="block text-primary font-bold">{metrics?.latency || '--'}</span>
              </div>
              <div>
                <span className={`transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>TOKENS:</span>
                <span className="block text-secondary font-bold">{metrics?.tokens || '--'}</span>
              </div>
              <div>
                <span className={`transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>STATUS:</span>
                <span className={`block font-bold ${metrics?.status === 'SUCCESS' ? 'text-[#00C853]' : 'text-error'}`}>
                  {metrics?.status || 'IDLE'}
                </span>
              </div>
            </div>

            <button
              onClick={handleRunPipeline}
              disabled={isRunning}
              className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent font-headline font-bold text-xs uppercase py-2 tracking-wider rounded-[4px] transition-colors disabled:opacity-40 mt-sp-2"
            >
              {isRunning ? 'EXECUTING...' : 'RUN PIPELINE'}
            </button>
          </div>
        </section>
      )}
      </main>

      {/* Footer */}
      <footer className={`border-t py-sp-2 text-center font-mono text-[9px] relative z-10 uppercase tracking-widest transition-colors ${isDark ? 'border-border-color bg-dark-surface text-text-secondary' : 'border-gray-200 bg-gray-50 text-gray-500'}`}>
        STREAM COMPILER channels online • system security active
      </footer>
    </div>

    {/* Success Fanfare Quest Complete Modal */}
    {questCompleteModal && activeQuest && (
      <div className="fixed inset-0 bg-black/45 z-55 flex items-center justify-center p-sp-4">
        <div className={`border p-sp-5 max-w-md w-full text-center space-y-sp-4 rounded-[6px] shadow-2xl relative crt-effect transition-colors ${isDark ? 'border-border-color bg-dark-surface text-text-primary' : 'border-gray-200 bg-white text-black'}`}>
          <div className="absolute top-2 right-2 font-mono text-[8px] text-primary animate-pulse">
            SYSTEM_QUEST_COMPLETE_DECRYPTION
          </div>
          
          <div className="flex justify-center">
            <RobotCompanion size={120} mood="celebrating" skin={localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT'} />
          </div>

          <h3 className="font-headline text-lg text-primary tracking-wider uppercase font-bold">
            MISSION ACCOMPLISHED!
          </h3>

          <p className={`font-mono text-xs uppercase leading-relaxed transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-600'}`}>
            Quest "{activeQuest.title}" has been successfully compiled and validated in the Purple Stream core.
          </p>

          <div className={`border p-sp-3 grid grid-cols-2 gap-2 text-center rounded-[4px] transition-colors ${isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50'}`}>
            <div>
              <span className={`block font-mono text-[10px] uppercase transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>CREDITS EARNED</span>
              <span className="font-headline text-lg text-yellow-500">+{activeQuest.rewardCoins} COINS</span>
            </div>
            <div>
              <span className={`block font-mono text-[10px] uppercase transition-colors ${isDark ? 'text-text-secondary' : 'text-gray-500'}`}>EXPERIENCE GAIN</span>
              <span className="font-headline text-lg text-primary">+{activeQuest.rewardXp} XP</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={() => { synthAudio.playClick(); if (onNavigate) onNavigate('dashboard'); else navigate('/dashboard'); }}
              className="w-full bg-primary hover:bg-primary-hover text-white border border-transparent py-sp-2 font-headline font-bold text-xs uppercase tracking-wider rounded-[4px] transition-colors"
            >
              [ RETURN TO MAP ROADMAP ]
            </button>
            <button
              onClick={() => { synthAudio.playClick(); setQuestCompleteModal(false); }}
              className={`w-full border py-sp-2 font-headline font-bold text-xs uppercase tracking-wider rounded-[4px] transition-colors ${isDark ? 'border-border-color bg-dark-bg hover:bg-border-color text-text-primary' : 'border-gray-300 bg-white hover:bg-gray-100 text-black'}`}
            >
              [ STAY & INSPECT CANVAS ]
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
}
