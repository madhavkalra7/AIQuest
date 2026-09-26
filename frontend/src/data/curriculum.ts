export interface ConceptCard {
  id: string;
  title: string;
  definition: string;
  example: string;
}

export interface DialogueStep {
  text: string;
  mood: 'neutral' | 'happy' | 'active' | 'thinking' | 'celebrating' | 'error' | 'explaining';
  highlightNodeId?: string;
}

export type QuestKind = 'pipeline' | 'librarian' | 'toolcity' | 'maze' | 'assembly' | 'ragstation' | 'galaxy';

export interface GalaxyChoice {
  text: string;
  correct: boolean;
  feedback: string;
}

export interface GalaxyChapter {
  id: string;
  name: string;
  location: string;
  icon: string;
  color: string;
  concept: string;
  transmission: string;
  briefing: string;
  task: string;
  choices: GalaxyChoice[];
  success: string;
}

export interface GalaxyConfig {
  act: string;
  shipName: string;
  opening: string;
  chapters: GalaxyChapter[];
  finale: {
    title: string;
    claim: string;
    evidence: string[];
    correctEvidence: number[];
    protocols: { id: string; label: string; description: string }[];
  };
  recap: string;
}

/** A single piece of knowledge the player files into the Meaning Map (World 3 / RAG). */
export interface KnowledgeCard {
  id: string;
  /** The short knowledge snippet ("chunk"). */
  text: string;
  /** Tiny label shown on the card face. */
  topic: string;
  /** Hidden 0..1 semantic similarity to the question (the "embedding" distance). */
  meaning: number;
  /** If true, the card shares WORDS with the question but not MEANING (trap). */
  trap?: boolean;
}

/** Which drag mechanic a Librarian mission uses. */
export type LibrarianMode = 'retrieve' | 'map' | 'rank';

/** A single sub-level (round) inside a Librarian mission. */
export interface LibrarianRound {
  /** The user question the AI must answer using retrieved cards. */
  question: string;
  /** All cards available on the shelf for this round. */
  cards: KnowledgeCard[];
  /** How many cards get retrieved (top-k). */
  topK: number;
  /** Card ids that genuinely answer the question (must end up retrieved). */
  correctCardIds: string[];
  /** The made-up "bluff" the AI blurts when it retrieves the wrong/no notes. */
  bluff: string;
}

/** Config for a World 3 "Librarian" mission (a game of 5 rounds). */
export interface LibrarianConfig {
  /** The drag mechanic for this whole mission. */
  mode: LibrarianMode;
  /** 5 escalating sub-levels played back-to-back on one screen. */
  rounds: LibrarianRound[];
  /** Mid-mission "why" check to guarantee the concept lands. */
  conceptCheck: {
    question: string;
    options: { text: string; correct: boolean }[];
    explain: string;
  };
  /** Plain-language takeaway + real-world tie-in shown on mission win. */
  recap: string;
}

// ===================== WORLD 4 — AGENT CITY (Agents / Tool Calling / ReAct loop) =====================
// "Live Agent City Map": a top-down city canvas where an AI robot physically
// travels to tool-stations, running a visible Think -> Act -> Observe loop.
// The player configures the agent (equip tools / plan route / recover from
// failures) and watches it autonomously reach the goal.

/** A building on the city map that houses one tool. */
export interface CityStation {
  id: string;
  name: string;
  icon: string;
  x: number; // 0..100 (% of canvas width)
  y: number; // 0..100 (% of canvas height)
}

/** A tool the agent can equip onto its toolbelt. */
export interface CityTool {
  id: string;
  name: string;
  icon: string;
  desc: string;
  /** Which station on the map this tool lives at (robot walks there to use it). */
  stationId: string;
}

/** One step of the agent's ReAct loop, played as an animation. */
export interface ReactStep {
  /** Which equipped tool this step needs (undefined = pure reasoning, no travel). */
  toolId?: string;
  thought: string;      // shown as a thought bubble before acting
  action: string;       // e.g. weather("Delhi")
  observation: string;  // the tool's returned result
}

/** Which interaction a mission uses on the shared city canvas. */
export type AgentCityMode = 'equip' | 'route' | 'reflect';

export interface AgentRound {
  goal: string;
  stations: CityStation[];
  /** Tools offered in the shed (includes distractors the goal does NOT need). */
  toolShed: CityTool[];
  /** Tools genuinely required to complete the goal. */
  requiredToolIds: string[];
  /** The successful ReAct trace (ordered). Each tool step maps to a station. */
  trace: ReactStep[];
  /** 'route' mode: the correct order of tool ids the agent must visit. */
  routeOrder?: string[];
  /** 'reflect' mode: a mid-run breakdown the player must resolve. */
  obstacle?: {
    atStep: number; // trace index where it strikes
    prompt: string;
    options: { text: string; correct: boolean }[];
    explain: string;
  };
  success: string;
  bluff: string;
}

export interface ToolCityConfig {
  mode: AgentCityMode;
  rounds: AgentRound[];
  conceptCheck: {
    question: string;
    options: { text: string; correct: boolean }[];
    explain: string;
  };
  recap: string;
}

// ===================== WORLD 5 — RAG STATION (3D, Among-Us-style RAG walk) =====================
// A 3D space station. The player's robot walks room-to-room; each room is one
// STAGE of the RAG pipeline. At each station it does a mini interactive task and
// learns that step. Complete all stations in order to answer a question with RAG.

/** The kind of interactive mini-task a RAG station presents. */
export type RagTaskType =
  | 'intake'   // pick the right source document
  | 'chunk'    // split a document into good-sized chunks
  | 'embed'    // map a chunk's meaning to a coordinate (embeddings)
  | 'store'    // place embedded chunks into the vector database
  | 'retrieve' // pull the top-k chunks nearest the question
  | 'generate';// combine retrieved chunks into a grounded answer

/** One physical station in the 3D map = one RAG stage. */
export interface RagStation {
  id: string;
  stage: RagTaskType;
  name: string;       // room name, e.g. "Chunking Bay"
  icon: string;
  color: string;      // neon accent for this room
  pos: [number, number]; // grid cell (x, z) on the 3D floor
  /** What this stage teaches, in kid language. */
  teach: string;
  /** The task payload (shape depends on `stage`). */
  task: RagTask;
}

/** Discriminated task payloads for each stage. */
export type RagTask =
  | { type: 'intake'; prompt: string; options: { id: string; label: string; correct: boolean; why: string }[] }
  | { type: 'chunk'; prompt: string; document: string; sentences: string[]; correctChunks: number[][] /* indices grouped */; explain: string }
  | { type: 'embed'; prompt: string; chunkText: string; choices: { id: string; label: string; x: number; y: number; correct: boolean }[]; explain: string }
  | { type: 'store'; prompt: string; chunks: { id: string; text: string; x: number; y: number }[]; explain: string }
  | { type: 'retrieve'; prompt: string; question: string; chunks: { id: string; text: string; meaning: number; trap?: boolean }[]; topK: number; correctIds: string[]; explain: string }
  | { type: 'generate'; prompt: string; retrieved: string[]; grounded: string; hallucinated: string; explain: string };

export interface RagStationConfig {
  /** The end-goal question this RAG pipeline will answer. */
  question: string;
  /** The stations the robot must complete, in pipeline order. */
  stations: RagStation[];
  /** Mid-mission concept check. */
  conceptCheck: {
    question: string;
    options: { text: string; correct: boolean }[];
    explain: string;
  };
  recap: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  /** Which game engine renders this quest. Defaults to 'pipeline' when omitted. */
  kind?: QuestKind;
  rewardXp: number;
  rewardCoins: number;
  concepts: string[];
  /** Only used by 'pipeline' quests (the node builder). */
  starterGraph?: {
    nodes: any[];
    edges: any[];
  };
  /** Only used by 'librarian' quests (World 3). */
  librarian?: LibrarianConfig;
  /** Only used by 'toolcity' quests (World 4 — Agent City). */
  toolcity?: ToolCityConfig;
  /** Only used by 'ragstation' quests (World 5 — 3D RAG Station). */
  ragstation?: RagStationConfig;
  /** Only used by 'galaxy' quests (World 6 capstone). */
  galaxy?: GalaxyConfig;
  objectives: { id: string; text: string }[];
  mentorScript: DialogueStep[];
}

export const conceptCards: Record<string, ConceptCard> = {
  prompts: {
    id: 'prompts',
    title: 'Prompts',
    definition: 'Instructions given to an AI model to guide its response behavior, formatting, and content.',
    example: 'Write a poem about space.'
  },
  roles: {
    id: 'roles',
    title: 'Roles',
    definition: 'Assigning a specific persona (e.g., writer, tutor, scientist) to focus the AI\'s domain expertise and tone.',
    example: 'You are a master storyteller who writes science fiction stories for kids.'
  },
  instructions: {
    id: 'instructions',
    title: 'Instructions',
    definition: 'Direct rules for the AI to follow, such as formatting constraints, length limits, or tone guidance.',
    example: 'Write it in exactly 3 short bullet points. Do not use any emojis.'
  },
  variables: {
    id: 'variables',
    title: 'Variables',
    definition: 'Dynamic placeholders written in curly braces {like_this} that are replaced by user inputs before running.',
    example: 'Prompt: "Tell a joke about {topic}." If input is "cats", AI gets: "Tell a joke about cats."'
  },
  context: {
    id: 'context',
    title: 'Context',
    definition: 'Extra facts, references, or text files provided to the AI so it doesn\'t have to guess or hallucinate details.',
    example: 'Context: "Gravity on Mars is 3.7 m/s²." Prompt: "Using the Context, calculate my weight on Mars..."'
  },
  embeddings: {
    id: 'embeddings',
    title: 'Embeddings',
    definition: 'A way to turn the MEANING of text into a location in space, so similar ideas sit close together — even if they use different words.',
    example: '"puppy" and "young dog" land right next to each other; "puppy" and "toaster" land far apart.'
  },
  similarity: {
    id: 'similarity',
    title: 'Similarity Search',
    definition: 'Finding the stored notes whose meaning is closest to your question — measured by distance, not by matching words.',
    example: 'Question: "What do baby cats drink?" → closest note: "Kittens feed on their mother\'s milk."'
  },
  chunking: {
    id: 'chunking',
    title: 'Chunking',
    definition: 'Splitting a big document into small bite-sized pieces so the AI can fetch only the exact part it needs.',
    example: 'A 10-page report becomes 40 small note-cards; only the 3 relevant cards get pulled.'
  },
  retrieval: {
    id: 'retrieval',
    title: 'Retrieval (RAG)',
    definition: 'Before answering, the AI RETRIEVES the most relevant notes and reads them, so its answer is based on real facts instead of guesses.',
    example: 'ChatGPT reading YOUR PDF: it finds the matching pages first, then answers from them.'
  },
  hallucination: {
    id: 'hallucination',
    title: 'Hallucination',
    definition: 'When an AI confidently makes up an answer because it had no real information to rely on.',
    example: 'Ask an AI about a made-up book and it may invent a fake author and plot.'
  },
  tools: {
    id: 'tools',
    title: 'Tools',
    definition: 'Extra abilities an AI can call — like weather, a calculator, or a clock — to do things its own brain cannot.',
    example: 'An AI can’t feel today’s weather, so it calls a Weather tool to fetch it.'
  },
  'function-calling': {
    id: 'function-calling',
    title: 'Function Calling',
    definition: 'The AI decides WHICH tool to use and fills in the right inputs (arguments), like filling a form.',
    example: 'weather(city = "Paris", when = "tomorrow")'
  },
  agents: {
    id: 'agents',
    title: 'Agents',
    definition: 'An AI that doesn’t just answer once — it makes a plan, uses tools step by step, and works toward a goal.',
    example: 'To plan a picnic: check weather → find a park → set a reminder.'
  },
  planning: {
    id: 'planning',
    title: 'Planning',
    definition: 'Breaking a big goal into an ordered list of smaller steps the agent can carry out one by one.',
    example: 'Goal: bake cookies → find recipe → measure amounts → set a timer.'
  }
};

export const quests: Quest[] = [
  {
    id: 'w1-m1',
    title: 'Story Bot',
    description: 'Teach your AI to write sci-fi stories by giving it a Storyteller Persona / Role.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['prompts', 'roles'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 100, y: 150 },
          data: { label: 'cats in outer space' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 350, y: 150 },
          data: { label: 'PROMPT: Write a short story about the topic.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: Gemini Flash' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Input -> Prompt -> LLM' },
      { id: 'role', text: 'Prompt contains a Role (e.g. "writer" or "storyteller")' },
      { id: 'ran', text: 'Pipeline runs successfully with non-empty output' }
    ],
    mentorScript: [
      {
        text: 'Greetings, Builder! Welcome to Prompt Village. I\'m your AI Companion, and I\'m here to guide you!',
        mood: 'happy'
      },
      {
        text: 'Our first task is to build a Story Bot. Look at the visual canvas. We have an Input node, a Prompt node, and an LLM (Large Language Model) node.',
        mood: 'explaining',
        highlightNodeId: '2'
      },
      {
        text: 'Notice that our AI doesn\'t write very specialized stories yet. We can improve this by assigning a ROLE. A role tells the AI who it should pretend to be.',
        mood: 'explaining'
      },
      {
        text: 'Click on the PROMPT node. In the property box, add a role like: "You are a creative sci-fi writer. Write a short story about the topic." Let\'s try it!',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Once you\'ve updated the prompt, make sure the nodes are connected, type a topic in the INPUT node, and click "RUN PIPELINE" to test it!',
        mood: 'happy'
      }
    ]
  },
  {
    id: 'w1-m2',
    title: 'Joke Generator',
    description: 'Learn how to pass inputs dynamically into templates using variables.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['instructions', 'variables'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 100, y: 150 },
          data: { label: 'robots' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 350, y: 150 },
          data: { label: 'PROMPT: Tell a joke about the topic.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: Gemini Flash' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Input -> Prompt -> LLM' },
      { id: 'variable', text: 'Prompt contains {topic} or {subject} variable' },
      { id: 'instruction', text: 'Prompt instructs to tell a joke' },
      { id: 'ran', text: 'Pipeline runs successfully' }
    ],
    mentorScript: [
      {
        text: 'Awesome job on the Story Bot! Now, let\'s look at Mission 2: Joke Generator.',
        mood: 'celebrating'
      },
      {
        text: 'Right now, our Prompt node says "Tell a joke about the topic." But it doesn\'t know what the topic is. To make it dynamic, we use a **Variable**.',
        mood: 'explaining',
        highlightNodeId: '2'
      },
      {
        text: 'A variable is a placeholder in curly braces, like `{topic}`. When we run, the system replaces `{topic}` with the text inside your INPUT node!',
        mood: 'explaining'
      },
      {
        text: 'Click the PROMPT node. Change the template text to: "Tell a funny, clean joke about {topic}." Yes, with the curly brackets!',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Now change the INPUT node text to something fun like "cats", "bananas", or "video games", and hit RUN PIPELINE!',
        mood: 'happy',
        highlightNodeId: '1'
      }
    ]
  },
  {
    id: 'w1-m3',
    title: 'Homework Helper',
    description: 'Combine inputs, variables, roles, and facts context into a single RAG assistant.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['roles', 'instructions', 'variables', 'context'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 80, y: 80 },
          data: { label: 'Why is it colder at the Earth\'s poles?' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 200 }
        },
        {
          id: '4',
          type: 'context',
          position: { x: 80, y: 220 },
          data: { label: 'CONTEXT: The poles receive less solar radiation than the equator. Sunlight hits the poles at a shallow angle, spreading the warmth over a larger area.' },
          style: { border: '3px solid #ffa500', background: '#000000', color: '#ffa500', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 200 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 360, y: 150 },
          data: { label: 'PROMPT: Solve the homework question step-by-step.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: Gemini Flash' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e4-2', source: '4', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#ffa500' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Question & Context to Prompt, and Prompt to LLM' },
      { id: 'variables', text: 'Prompt uses variables {question} and {context}' },
      { id: 'role', text: 'Prompt assigns tutor role' },
      { id: 'ran', text: 'Pipeline runs successfully' }
    ],
    mentorScript: [
      {
        text: 'This is the final boss of Prompt Village: the Homework Helper! We are going to build a simple RAG (Retrieval-Augmented Generation) assistant.',
        mood: 'celebrating'
      },
      {
        text: 'Look at the canvas. We have a new node type: a Orange CONTEXT node! This represents a source of true facts. We want our AI to use this context so it doesn\'t lie.',
        mood: 'explaining',
        highlightNodeId: '4'
      },
      {
        text: 'To do this, we need to feed both the user\'s Homework Question and the Facts Context into our Prompt template. Let\'s wire them up!',
        mood: 'explaining'
      },
      {
        text: 'Click the PROMPT node. Set the template text: "You are a helpful science tutor. Using the Context: {context}, answer the Question: {question} simply."',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Make sure both inputs connect to the Prompt node, and that the Prompt connects to the LLM. When ready, click RUN PIPELINE!',
        mood: 'happy'
      }
    ]
  },
  {
    id: 'w2-m1',
    title: 'Mood Tracker',
    description: 'Teach your AI to analyze input text mood and label it as happy, sad, or angry.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['prompts', 'instructions', 'variables'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 100, y: 150 },
          data: { label: 'I had an absolutely wonderful day today!' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 350, y: 150 },
          data: { label: 'PROMPT: Analyze the mood of the message.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: OpenAI (gpt-5.4-mini)', provider: 'openai' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Input -> Prompt -> LLM' },
      { id: 'variable', text: 'Prompt uses dynamic {text} or {message} variable' },
      { id: 'instruction', text: 'Prompt instructs to output only mood label' },
      { id: 'ran', text: 'Pipeline runs successfully' }
    ],
    mentorScript: [
      {
        text: 'Welcome to Logic Forest, Builder! Here we learn how to make our AI smarter by using conditional structures.',
        mood: 'happy'
      },
      {
        text: 'In our first quest, we want to build a Mood Tracker. It should classify text strictly into categories.',
        mood: 'explaining'
      },
      {
        text: 'Click on the PROMPT node. Set the template text: "Analyze the mood of this text: \'{text}\'. Respond with only one word: HAPPY, SAD, or ANGRY."',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Connect the nodes, set a text in the INPUT node, and run the pipeline to see if the AI classifies it correctly!',
        mood: 'happy'
      }
    ]
  },
  {
    id: 'w2-m2',
    title: 'Emoji Translator',
    description: 'Convert messages into pure emoji expressions to communicate with visual blocks.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['instructions', 'variables'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 100, y: 150 },
          data: { label: 'I want to travel to the moon by rocket ship.' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 350, y: 150 },
          data: { label: 'PROMPT: Translate the input sentence.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: OpenAI (gpt-5.4-mini)', provider: 'openai' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Input -> Prompt -> LLM' },
      { id: 'variable', text: 'Prompt uses dynamic variable {sentence}' },
      { id: 'instruction', text: 'Prompt instructs to translate into emojis only' },
      { id: 'ran', text: 'Pipeline runs successfully' }
    ],
    mentorScript: [
      {
        text: 'Awesome classification! Now, let\'s create an Emoji Translator.',
        mood: 'celebrating'
      },
      {
        text: 'The goal is to force the AI to respond using only emojis. This teaches it strict output constraints!',
        mood: 'explaining'
      },
      {
        text: 'Click on the PROMPT node. Set the template text: "Translate this sentence: \'{sentence}\' into pure emojis. Do not output any normal words or letters."',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Type a message in the INPUT node and run the pipeline. Watch the AI generate visual icons!',
        mood: 'happy'
      }
    ]
  },
  {
    id: 'w2-m3',
    title: 'Logic Guardrail',
    description: 'Build a safety validator to filter out bad words and protect the platform.',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['roles', 'instructions', 'variables'],
    starterGraph: {
      nodes: [
        {
          id: '1',
          type: 'input',
          position: { x: 100, y: 150 },
          data: { label: 'This game is stupid.' },
          style: { border: '3px solid #00f0ff', background: '#000000', color: '#00f0ff', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        },
        {
          id: '2',
          type: 'prompt',
          position: { x: 350, y: 150 },
          data: { label: 'PROMPT: Check if the text is safe.' },
          style: { border: '3px solid #9d4edd', background: '#000000', color: '#9d4edd', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 220 }
        },
        {
          id: '3',
          type: 'llm',
          position: { x: 630, y: 150 },
          data: { label: 'LLM: OpenAI (gpt-5.4-mini)', provider: 'openai' },
          style: { border: '3px solid #39ff14', background: '#000000', color: '#39ff14', fontFamily: 'Space Mono, monospace', fontSize: '12px', borderRadius: '0px', padding: '8px', width: 170 }
        }
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', type: 'straight', style: { strokeWidth: 3, stroke: '#9d4edd' } },
        { id: 'e2-3', source: '2', target: '3', type: 'straight', style: { strokeWidth: 3, stroke: '#39ff14' } }
      ]
    },
    objectives: [
      { id: 'connected', text: 'Connect Input -> Prompt -> LLM' },
      { id: 'variable', text: 'Prompt uses variable {input_text}' },
      { id: 'instruction', text: 'Prompt instructs to return SAFE or UNSAFE' },
      { id: 'ran', text: 'Pipeline runs successfully' }
    ],
    mentorScript: [
      {
        text: 'This is the ultimate trial of the Logic Forest: the Logic Guardrail!',
        mood: 'celebrating'
      },
      {
        text: 'We want to write a prompt that evaluates if a input contains toxic text.',
        mood: 'explaining'
      },
      {
        text: 'Click on the PROMPT node. Set the template text: "You are a content filter moderator. Check if this input text contains mean or toxic words: \'{input_text}\'. Respond with only SAFE or UNSAFE."',
        mood: 'active',
        highlightNodeId: '2'
      },
      {
        text: 'Run the pipeline with safe and unsafe sentences to test your Logic Guard!',
        mood: 'happy'
      }
    ]
  },

  // ===================================================================
  // WORLD 3 — MEMORY CASTLE :: "The Librarian" (RAG / Embeddings)
  // 3 missions, each a DIFFERENT drag game with 5 escalating rounds.
  //   m1 retrieve  — drag notes into the Retrieval Zone
  //   m2 map       — drag notes near/far on a 2D Meaning Map
  //   m3 rank      — drag notes into a relevance ranking (top-k retrieved)
  // ===================================================================
  {
    id: 'w3-m1',
    title: 'The Reading Room',
    description: 'Drag real notes into the AI so it stops guessing. Your first Retrieval (RAG) app — 5 rounds.',
    kind: 'librarian',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['retrieval', 'hallucination', 'context'],
    objectives: [
      { id: 'ask-empty', text: 'Ask once with an EMPTY zone and watch the AI hallucinate' },
      { id: 'clear-3', text: 'Clear 3 rounds by retrieving the right notes' },
      { id: 'clear-all', text: 'Clear all 5 rounds' }
    ],
    librarian: {
      mode: 'retrieve',
      recap: 'You built a mini RAG app! The AI RETRIEVED real notes before answering — exactly how ChatGPT reads your PDF instead of guessing.',
      conceptCheck: {
        question: 'Why did the AI make up a silly answer when the zone was empty?',
        options: [
          { text: 'It was broken', correct: false },
          { text: 'It had no real notes to read, so it guessed', correct: true },
          { text: 'It does not like the question', correct: false }
        ],
        explain: 'Right! With nothing to retrieve, an AI fills the gap by guessing — a hallucination. Give it notes and it answers from facts.'
      },
      rounds: [
        {
          question: 'What do baby dolphins drink?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'Baby dolphins sip salty sea water and coconut juice. (made up!)',
          cards: [
            { id: 'c1', topic: 'Dolphin calves', text: 'Baby dolphins, called calves, drink their mother’s milk underwater.', meaning: 0.96 },
            { id: 'c2', topic: 'Dolphin milk', text: 'Dolphin milk is rich and fatty, helping calves grow quickly.', meaning: 0.88 },
            { id: 'c3', topic: 'Volcanoes', text: 'A volcano is an opening in Earth’s crust where lava escapes.', meaning: 0.05 },
            { id: 'c4', topic: 'Football', text: 'A football match has two halves of 45 minutes each.', meaning: 0.03 }
          ]
        },
        {
          question: 'Why can we see stars only at night?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'Stars switch off during the day to save energy. (made up!)',
          cards: [
            { id: 'c1', topic: 'Daytime glare', text: 'In daytime the Sun’s light is so bright it hides the faint starlight.', meaning: 0.95 },
            { id: 'c2', topic: 'Stars always there', text: 'Stars shine all day and night; we just can’t see them until the sky darkens.', meaning: 0.9 },
            { id: 'c3', topic: 'The Moon', text: 'The Moon orbits Earth about once every 27 days.', meaning: 0.2 },
            { id: 'c4', topic: 'Rain', text: 'Rain forms when water vapor cools and condenses into droplets.', meaning: 0.04 }
          ]
        },
        {
          question: 'How do green plants make their food?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'Plants order food from the soil delivery service. (made up!)',
          cards: [
            { id: 'c1', topic: 'Photosynthesis', text: 'Leaves use sunlight, water and air to make sugar — this is photosynthesis.', meaning: 0.96 },
            { id: 'c2', topic: 'Chlorophyll', text: 'Green chlorophyll in leaves captures sunlight to power food-making.', meaning: 0.9 },
            { id: 'c3', topic: 'Animals eat', text: 'Animals get energy by eating plants or other animals.', meaning: 0.25 },
            { id: 'c4', topic: 'Rocks', text: 'Rocks are made of minerals pressed together over time.', meaning: 0.03 }
          ]
        },
        {
          question: 'What makes a rainbow appear?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Rainbows are painted by birds after breakfast. (made up!)',
          cards: [
            { id: 'c1', topic: 'Sunlight + rain', text: 'Rainbows need both sunlight and floating rain droplets in the air.', meaning: 0.95 },
            { id: 'c2', topic: 'Light bends', text: 'Each droplet bends sunlight and splits it into its colors.', meaning: 0.92 },
            { id: 'c3', topic: 'Seven colors', text: 'The split light shows as a band of colors from red to violet.', meaning: 0.85 },
            { id: 'c4', topic: 'Clouds', text: 'Clouds are made of tiny water droplets or ice crystals.', meaning: 0.3 },
            { id: 'c5', topic: 'Thunder', text: 'Thunder is the sound made by lightning heating the air.', meaning: 0.15 }
          ]
        },
        {
          question: 'Why do heavy metal ships float on water?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Ships float because they are filled with balloons. (made up!)',
          cards: [
            { id: 'c1', topic: 'Buoyancy', text: 'Water pushes up on a ship with a force called buoyancy.', meaning: 0.95 },
            { id: 'c2', topic: 'Shape matters', text: 'A ship’s hollow, wide shape spreads its weight over lots of water.', meaning: 0.9 },
            { id: 'c3', topic: 'Density', text: 'If a ship pushes aside more water weight than its own, it floats.', meaning: 0.86 },
            { id: 'c4', topic: 'Fish', text: 'Fish use gills to breathe underwater.', meaning: 0.12 },
            { id: 'c5', topic: 'Anchors', text: 'An anchor digs into the seabed to hold a ship in place.', meaning: 0.28 }
          ]
        }
      ]
    },
    mentorScript: [
      { text: 'Welcome to the Memory Castle, Keeper! Here we teach AIs to READ before they speak.', mood: 'happy' },
      { text: 'First, an experiment: the zone is EMPTY. Press "Ask AI" and watch it guess wildly — a hallucination!', mood: 'explaining' },
      { text: 'Now DRAG the notes that truly answer the question into the glowing Retrieval Zone.', mood: 'active' },
      { text: 'Ask again — it retrieves your notes and answers from real facts. Clear all 5 rounds!', mood: 'happy' }
    ]
  },
  {
    id: 'w3-m2',
    title: 'The Meaning Map',
    description: 'A totally different game: DRAG notes near or far from the question on a 2D map. Closeness = meaning. 5 rounds.',
    kind: 'librarian',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['embeddings', 'similarity', 'retrieval'],
    objectives: [
      { id: 'use-map', text: 'Place notes on the Meaning Map by dragging them' },
      { id: 'clear-3', text: 'Clear 3 rounds — put close-meaning notes near the question' },
      { id: 'clear-all', text: 'Clear all 5 rounds and dodge the word-traps' }
    ],
    librarian: {
      mode: 'map',
      recap: 'You saw EMBEDDINGS in action: meaning becomes a place in space. Similar ideas sit close, so the AI grabs the nearest ones — traps with the same word but different meaning stay far away.',
      conceptCheck: {
        question: 'On the map, why does a "blue whale" note sit FAR from "why is the sky blue"?',
        options: [
          { text: 'Because whales are heavy', correct: false },
          { text: 'Same word "blue", but a totally different MEANING', correct: true },
          { text: 'Because the note is too long', correct: false }
        ],
        explain: 'Exactly! Embeddings place notes by MEANING, not shared letters. So "blue whale" lands far from "blue sky".'
      },
      rounds: [
        {
          question: 'Why is the sky blue in the day?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'The sky is blue because it copies the blue oceans below. (trapped by a word!)',
          cards: [
            { id: 'c1', topic: 'Scattering', text: 'Air scatters the blue part of sunlight the most, so the sky looks blue.', meaning: 0.96 },
            { id: 'c2', topic: 'Short waves', text: 'Blue light travels in short waves that bounce off air easily.', meaning: 0.9 },
            { id: 'c3', topic: 'Blue whale', text: 'The blue whale is the largest animal on Earth.', meaning: 0.12, trap: true },
            { id: 'c4', topic: 'Night', text: 'At night the sky is dark because it faces away from the Sun.', meaning: 0.25 }
          ]
        },
        {
          question: 'What do baby cats eat?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'Kittens eat catfish sandwiches. (trapped by a word!)',
          cards: [
            { id: 'c1', topic: 'Kittens', text: 'Kittens feed on their mother’s milk for the first weeks of life.', meaning: 0.96 },
            { id: 'c2', topic: 'Weaning', text: 'Later, kittens start eating soft kitten food as they grow.', meaning: 0.88 },
            { id: 'c3', topic: 'Catfish', text: 'A catfish is a fish with whisker-like feelers near its mouth.', meaning: 0.1, trap: true },
            { id: 'c4', topic: 'Dogs', text: 'Dogs are loyal animals often kept as pets.', meaning: 0.2 }
          ]
        },
        {
          question: 'How does a plant drink water?',
          topK: 2,
          correctCardIds: ['c1', 'c2'],
          bluff: 'Plants drink from tiny cups held by their leaves. (made up!)',
          cards: [
            { id: 'c1', topic: 'Roots', text: 'Roots soak up water from the soil around the plant.', meaning: 0.95 },
            { id: 'c2', topic: 'Stem tubes', text: 'Tiny tubes in the stem carry the water up to the leaves.', meaning: 0.9 },
            { id: 'c3', topic: 'Plant pot', text: 'A plant pot is a container that holds soil for a plant.', meaning: 0.3, trap: true },
            { id: 'c4', topic: 'Sunset', text: 'A sunset is when the Sun dips below the horizon.', meaning: 0.05 }
          ]
        },
        {
          question: 'Why do we get thunder in a storm?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Thunder is giants bowling in the clouds. (made up!)',
          cards: [
            { id: 'c1', topic: 'Lightning heat', text: 'Lightning suddenly heats the air to a huge temperature.', meaning: 0.94 },
            { id: 'c2', topic: 'Air expands', text: 'The hot air expands with a fast bang — that sound is thunder.', meaning: 0.92 },
            { id: 'c3', topic: 'Light first', text: 'We see lightning before we hear thunder because light is faster than sound.', meaning: 0.8 },
            { id: 'c4', topic: 'Thunder Bay', text: 'Thunder Bay is a city on a lake in Canada.', meaning: 0.08, trap: true },
            { id: 'c5', topic: 'Snow', text: 'Snow forms when water vapor freezes into ice crystals.', meaning: 0.2 }
          ]
        },
        {
          question: 'How do bats find food in the dark?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Bats use tiny flashlights on their heads. (made up!)',
          cards: [
            { id: 'c1', topic: 'Echolocation', text: 'Bats make high squeaks and listen for the echoes that bounce back.', meaning: 0.95 },
            { id: 'c2', topic: 'Echo map', text: 'The returning echoes tell the bat where insects and walls are.', meaning: 0.92 },
            { id: 'c3', topic: 'Night hunters', text: 'This lets bats hunt insects in complete darkness.', meaning: 0.85 },
            { id: 'c4', topic: 'Baseball bat', text: 'A baseball bat is a wooden club used to hit the ball.', meaning: 0.06, trap: true },
            { id: 'c5', topic: 'Owls', text: 'Owls have large eyes that help them see in dim light.', meaning: 0.35 }
          ]
        }
      ]
    },
    mentorScript: [
      { text: 'New game, same castle! This is the Meaning Map. Notes near the question get RETRIEVED.', mood: 'explaining' },
      { text: 'DRAG each note onto the map. Put close-meaning notes NEAR the glowing question, others far away.', mood: 'active' },
      { text: 'Beware traps: a note may share a WORD but mean something totally different. Its meter is low — keep it far!', mood: 'thinking' },
      { text: 'Press "Ask AI" to pull the nearest notes. Clear all 5 rounds to master embeddings!', mood: 'happy' }
    ]
  },
  {
    id: 'w3-m3',
    title: 'The Ranking Desk',
    description: 'The final RAG game: DRAG chunks into a relevance ranking. Only the top few get retrieved. 5 rounds.',
    kind: 'librarian',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['chunking', 'similarity', 'retrieval', 'hallucination'],
    objectives: [
      { id: 'use-rank', text: 'Reorder chunks by dragging them up or down' },
      { id: 'clear-3', text: 'Clear 3 rounds — rank the right chunks to the top' },
      { id: 'clear-all', text: 'Clear all 5 rounds of the chunked report' }
    ],
    librarian: {
      mode: 'rank',
      recap: 'You ran the full RAG loop: chunk → embed → rank by meaning → retrieve top-k → answer. This is exactly how AI assistants read long PDFs and books.',
      conceptCheck: {
        question: 'The report was cut into small chunks before ranking. Why?',
        options: [
          { text: 'To make it look pretty', correct: false },
          { text: 'So the AI can fetch just the exact pieces it needs', correct: true },
          { text: 'To delete the boring parts', correct: false }
        ],
        explain: 'Yes — that’s CHUNKING. Big documents are split into small cards so retrieval grabs only the top few relevant pieces.'
      },
      rounds: [
        {
          question: 'How do bees help plants grow?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Bees help plants by making honey for the plants to eat. (wrong chunks!)',
          cards: [
            { id: 'c1', topic: '§1 Pollen', text: 'Bees carry pollen from flower to flower while collecting nectar.', meaning: 0.95 },
            { id: 'c2', topic: '§2 Pollination', text: 'Moving pollen lets plants make seeds and fruit — pollination.', meaning: 0.93 },
            { id: 'c3', topic: '§3 More plants', text: 'More pollination means more fruits, veggies and new plants grow.', meaning: 0.9 },
            { id: 'c4', topic: '§4 Hives', text: 'Bees live in hives led by a single queen bee.', meaning: 0.35, trap: true },
            { id: 'c5', topic: '§5 Honey', text: 'Honey is made by bees from nectar and stored in the hive.', meaning: 0.3, trap: true }
          ]
        },
        {
          question: 'Why do we need to sleep?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'We sleep only because it is dark outside. (weak chunks!)',
          cards: [
            { id: 'c1', topic: '§1 Rest', text: 'Sleep lets the body rest and repair muscles after the day.', meaning: 0.94 },
            { id: 'c2', topic: '§2 Brain', text: 'The brain sorts and stores memories while we sleep.', meaning: 0.92 },
            { id: 'c3', topic: '§3 Energy', text: 'Good sleep restores energy so we feel fresh and focused.', meaning: 0.88 },
            { id: 'c4', topic: '§4 Beds', text: 'Beds became common furniture in homes long ago.', meaning: 0.3, trap: true },
            { id: 'c5', topic: '§5 Dark', text: 'It gets dark at night when Earth turns away from the Sun.', meaning: 0.35, trap: true }
          ]
        },
        {
          question: 'How does a volcano erupt?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Volcanoes erupt when tourists take too many photos. (wrong chunks!)',
          cards: [
            { id: 'c1', topic: '§1 Magma', text: 'Hot melted rock called magma collects deep under a volcano.', meaning: 0.95 },
            { id: 'c2', topic: '§2 Pressure', text: 'Pressure builds until the magma is forced upward.', meaning: 0.92 },
            { id: 'c3', topic: '§3 Eruption', text: 'Magma bursts out of the top as lava, ash and gas — an eruption.', meaning: 0.9 },
            { id: 'c4', topic: '§4 Tourists', text: 'Some famous volcanoes are popular places for tourists to visit.', meaning: 0.3, trap: true },
            { id: 'c5', topic: '§5 Naming', text: 'Volcanoes are often named after nearby towns or gods.', meaning: 0.25, trap: true }
          ]
        },
        {
          question: 'Why do birds migrate in winter?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'Birds migrate to attend a yearly bird party. (wrong chunks!)',
          cards: [
            { id: 'c1', topic: '§1 Cold', text: 'In winter many places get cold and food becomes hard to find.', meaning: 0.93 },
            { id: 'c2', topic: '§2 Travel', text: 'Birds fly long distances to warmer places with more food.', meaning: 0.92 },
            { id: 'c3', topic: '§3 Return', text: 'When spring returns, the birds fly back to breed.', meaning: 0.86 },
            { id: 'c4', topic: '§4 Feathers', text: 'Feathers keep birds warm and help them fly.', meaning: 0.4, trap: true },
            { id: 'c5', topic: '§5 Nests', text: 'Birds build nests out of twigs, grass and mud.', meaning: 0.35, trap: true }
          ]
        },
        {
          question: 'How does the water cycle work?',
          topK: 3,
          correctCardIds: ['c1', 'c2', 'c3'],
          bluff: 'The water cycle is run by fish carrying buckets. (wrong chunks!)',
          cards: [
            { id: 'c1', topic: '§1 Evaporate', text: 'The Sun heats water so it evaporates into vapor and rises.', meaning: 0.94 },
            { id: 'c2', topic: '§2 Condense', text: 'High up, the vapor cools and condenses into clouds.', meaning: 0.92 },
            { id: 'c3', topic: '§3 Rain', text: 'Clouds release the water as rain that flows back to rivers and seas.', meaning: 0.9 },
            { id: 'c4', topic: '§4 Bottles', text: 'People sell drinking water in plastic bottles.', meaning: 0.28, trap: true },
            { id: 'c5', topic: '§5 Swimming', text: 'Swimming is great exercise done in pools and lakes.', meaning: 0.2, trap: true }
          ]
        }
      ]
    },
    mentorScript: [
      { text: 'Final trial, Keeper! This report was CHUNKED into small pieces. Rank the useful ones to the top.', mood: 'celebrating' },
      { text: 'DRAG chunks up or down. The top few (highlighted) are what the AI RETRIEVES.', mood: 'explaining' },
      { text: 'Trap chunks are close-ish but off-topic — keep them below the retrieval line. Watch the meters.', mood: 'active' },
      { text: 'Ask AI for the grounded answer. Clear all 5 and you are a true RAG Engineer!', mood: 'happy' }
    ]
  }
,

  // ===================================================================
  // WORLD 4 — AGENT CITY :: "Live Agent City Map" (Agents / ReAct loop)
  // High-canvas game: a top-down city where an AI robot physically walks to
  // tool-stations, running a visible Think -> Act -> Observe loop.
  //   m1 equip   — equip the agent with the right tools, then watch it solve
  //   m2 route   — plan the ORDER the agent visits stations (dependencies)
  //   m3 reflect — the agent hits a failure mid-run; choose how it re-plans
  // ===================================================================
  {
    id: 'w4-m1',
    title: 'Equip the Agent',
    description: 'Give your AI robot the right tools, then watch it think, walk the city, and solve the goal on its own. 5 missions.',
    kind: 'toolcity',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['agents', 'tools', 'function-calling'],
    objectives: [
      { id: 'equip', text: 'Equip the agent with the tools its goal needs' },
      { id: 'no-extra', text: 'Leave out tools the goal does NOT need' },
      { id: 'clear-all', text: 'Watch the agent complete all 5 goals' }
    ],
    toolcity: {
      mode: 'equip',
      recap: 'You built an AGENT! It doesn’t answer in one shot — it makes a plan and uses tools step by step (Think → Act → Observe) until the goal is done. Equip only the tools the job needs.',
      conceptCheck: {
        question: 'What is the agent doing when it "Thinks → Acts → Observes" over and over?',
        options: [
          { text: 'Wasting time', correct: false },
          { text: 'Running its agent loop: plan a step, use a tool, read the result', correct: true },
          { text: 'Answering instantly from memory', correct: false }
        ],
        explain: 'Right! That repeating loop is what makes an AGENT. It reasons, calls a tool, reads the result, then decides the next step.'
      },
      rounds: [
        {
          goal: 'Tell the citizen if they need an umbrella tomorrow.',
          requiredToolIds: ['weather'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 22, y: 24 },
            { id: 'st-bank', name: 'Bank', icon: '🏦', x: 74, y: 30 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 70, y: 74 },
            { id: 'st-map', name: 'Map Office', icon: '🗺️', x: 26, y: 72 }
          ],
          toolShed: [
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Exact math', stationId: 'st-bank' },
            { id: 'books', name: 'Library', icon: '📚', desc: 'Look up facts', stationId: 'st-lib' }
          ],
          trace: [
            { toolId: 'weather', thought: 'To answer about an umbrella I need tomorrow’s forecast.', action: 'weather(city="here", when="tomorrow")', observation: '70% chance of rain ☔' },
            { thought: 'Rain is likely, so the answer is yes.', action: 'reply()', observation: '"Yes — take an umbrella tomorrow!"' }
          ],
          success: 'Agent fetched the forecast and answered correctly — take an umbrella!',
          bluff: 'With no Weather tool, the agent just guessed "probably fine?" — agents need the right tool to know live facts.'
        },
        {
          goal: 'Split a $84 pizza bill evenly among 6 friends.',
          requiredToolIds: ['calc'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 24, y: 26 },
            { id: 'st-bank', name: 'Bank', icon: '🏦', x: 72, y: 28 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 68, y: 72 },
            { id: 'st-clock', name: 'Clock Tower', icon: '⏰', x: 28, y: 70 }
          ],
          toolShed: [
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Exact math', stationId: 'st-bank' },
            { id: 'clock', name: 'Clock', icon: '⏰', desc: 'Time & date', stationId: 'st-clock' }
          ],
          trace: [
            { toolId: 'calc', thought: 'Even split means divide the total by the number of friends.', action: 'calc(84 / 6)', observation: '14' },
            { thought: 'Each friend pays $14.', action: 'reply()', observation: '"Each friend pays $14."' }
          ],
          success: 'Agent used the Calculator for an exact split — $14 each!',
          bluff: 'Without the Calculator the agent guessed "about $15?" — LLMs fumble exact math, so agents call a calc tool.'
        },
        {
          goal: 'What time is sunrise, and is it before 6 AM here?',
          requiredToolIds: ['clock', 'calc'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 22, y: 22 },
            { id: 'st-bank', name: 'Bank', icon: '🏦', x: 74, y: 26 },
            { id: 'st-clock', name: 'Clock Tower', icon: '⏰', x: 70, y: 72 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 26, y: 70 }
          ],
          toolShed: [
            { id: 'clock', name: 'Clock', icon: '⏰', desc: 'Time & sunrise', stationId: 'st-clock' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Compare numbers', stationId: 'st-bank' },
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' },
            { id: 'books', name: 'Library', icon: '📚', desc: 'Look up facts', stationId: 'st-lib' }
          ],
          trace: [
            { toolId: 'clock', thought: 'First I need the real sunrise time.', action: 'clock(query="sunrise")', observation: '05:42 AM' },
            { toolId: 'calc', thought: 'Now compare 05:42 with 06:00.', action: 'calc(05:42 < 06:00)', observation: 'true' },
            { thought: 'Sunrise is 5:42, which is before 6 AM.', action: 'reply()', observation: '"Sunrise is 5:42 AM — yes, before 6 AM."' }
          ],
          success: 'Agent chained two tools: read the clock, then compared — sunrise is before 6 AM!',
          bluff: 'Missing a tool, the agent couldn’t both read the time AND compare it. Multi-step goals need multiple tools.'
        },
        {
          goal: 'Translate "thank you" to Japanese and say it politely.',
          requiredToolIds: ['translate'],
          stations: [
            { id: 'st-embassy', name: 'Embassy', icon: '🌐', x: 24, y: 24 },
            { id: 'st-bank', name: 'Bank', icon: '🏦', x: 74, y: 30 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 70, y: 74 },
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 26, y: 72 }
          ],
          toolShed: [
            { id: 'translate', name: 'Translate', icon: '🌐', desc: 'Any language', stationId: 'st-embassy' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Exact math', stationId: 'st-bank' },
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' }
          ],
          trace: [
            { toolId: 'translate', thought: 'I need the Japanese word for "thank you".', action: 'translate("thank you", to="Japanese")', observation: '"Arigatō" (ありがとう)' },
            { thought: 'I’ll add a polite tone.', action: 'reply()', observation: '"Arigatō gozaimasu — thank you very much!"' }
          ],
          success: 'Agent used the Translate tool and answered politely — arigatō gozaimasu!',
          bluff: 'Without Translate the agent invented a fake word — agents call a tool instead of guessing languages.'
        },
        {
          goal: 'Find how far the museum is, and how long to walk there.',
          requiredToolIds: ['maps', 'calc'],
          stations: [
            { id: 'st-map', name: 'Map Office', icon: '🗺️', x: 22, y: 26 },
            { id: 'st-bank', name: 'Bank', icon: '🏦', x: 74, y: 24 },
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 70, y: 72 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 26, y: 70 }
          ],
          toolShed: [
            { id: 'maps', name: 'Maps', icon: '🗺️', desc: 'Distances', stationId: 'st-map' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Exact math', stationId: 'st-bank' },
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' },
            { id: 'books', name: 'Library', icon: '📚', desc: 'Look up facts', stationId: 'st-lib' }
          ],
          trace: [
            { toolId: 'maps', thought: 'First, how far is the museum?', action: 'maps(distance to="museum")', observation: '2 km' },
            { toolId: 'calc', thought: 'Walking is ~12 min per km, so 2 × 12.', action: 'calc(2 * 12)', observation: '24' },
            { thought: 'It’s 2 km, about a 24-minute walk.', action: 'reply()', observation: '"The museum is 2 km away — about a 24-minute walk."' }
          ],
          success: 'Agent measured the distance, then computed the walking time — great chaining!',
          bluff: 'Missing a tool, the agent could measure OR compute, not both. Complex goals need the full toolbelt.'
        }
      ]
    },
    mentorScript: [
      { text: 'Welcome to Agent City! This robot is an AGENT — give it a goal and it works on its own, using tools around the city.', mood: 'happy' },
      { text: 'From the Tool Shed, EQUIP the agent with the tools its goal needs. Drag them onto the toolbelt.', mood: 'active' },
      { text: 'Don’t over-equip! Leave out tools the goal doesn’t need — a smart agent only carries what it uses.', mood: 'thinking' },
      { text: 'Press Run. Watch it Think, walk to each tool-station, Act, and Observe — the agent loop in action!', mood: 'explaining' }
    ]
  },
  {
    id: 'w4-m2',
    title: 'Plan the Route',
    description: 'The agent is equipped — now YOU plan the order it visits stations. Later steps need earlier results. 5 missions.',
    kind: 'toolcity',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['planning', 'agents', 'function-calling'],
    objectives: [
      { id: 'order', text: 'Drag the plan steps into the right order' },
      { id: 'deps', text: 'Put steps that depend on others AFTER them' },
      { id: 'clear-all', text: 'Complete all 5 city routes' }
    ],
    toolcity: {
      mode: 'route',
      recap: 'You learned PLANNING! An agent lines up its tool steps in an order where each step can use the results of the ones before it. Wrong order = broken plan.',
      conceptCheck: {
        question: 'Why must an agent order its steps carefully?',
        options: [
          { text: 'Order never matters', correct: false },
          { text: 'A later step often needs the result of an earlier step', correct: true },
          { text: 'To make the walk shorter', correct: false }
        ],
        explain: 'Exactly! You must find the park BEFORE you can set a reminder to meet there. Steps depend on earlier results.'
      },
      rounds: [
        {
          goal: 'Plan a sunny picnic and remind everyone.',
          requiredToolIds: ['weather', 'maps', 'remind'],
          routeOrder: ['weather', 'maps', 'remind'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 20, y: 24 },
            { id: 'st-map', name: 'Map Office', icon: '🗺️', x: 74, y: 26 },
            { id: 'st-clock', name: 'Clock Tower', icon: '⏰', x: 68, y: 74 }
          ],
          toolShed: [
            { id: 'weather', name: 'Check weather', icon: '🌦️', desc: 'Is it sunny?', stationId: 'st-weather' },
            { id: 'maps', name: 'Find a park', icon: '🗺️', desc: 'Pick a spot', stationId: 'st-map' },
            { id: 'remind', name: 'Set reminder', icon: '⏰', desc: 'Tell friends', stationId: 'st-clock' }
          ],
          trace: [
            { toolId: 'weather', thought: 'A picnic needs good weather first.', action: 'weather(when="tomorrow")', observation: 'Sunny ☀️' },
            { toolId: 'maps', thought: 'Now pick a park to meet at.', action: 'maps(find="park")', observation: 'Riverside Park' },
            { toolId: 'remind', thought: 'Finally, remind everyone where and when.', action: 'remind("Picnic at Riverside Park")', observation: 'Reminder sent 🔔' }
          ],
          success: 'Perfect plan: weather → park → reminder. Picnic is on!',
          bluff: 'Out of order! You can’t send a "meet at the park" reminder before you’ve picked the park.'
        },
        {
          goal: 'Buy a book online and track its delivery.',
          requiredToolIds: ['search', 'pay', 'track'],
          routeOrder: ['search', 'pay', 'track'],
          stations: [
            { id: 'st-lib', name: 'Bookshop', icon: '🔎', x: 22, y: 26 },
            { id: 'st-bank', name: 'Bank', icon: '💳', x: 74, y: 24 },
            { id: 'st-post', name: 'Post Office', icon: '🚚', x: 68, y: 72 }
          ],
          toolShed: [
            { id: 'search', name: 'Search book', icon: '🔎', desc: 'Find the title', stationId: 'st-lib' },
            { id: 'pay', name: 'Pay', icon: '💳', desc: 'Checkout', stationId: 'st-bank' },
            { id: 'track', name: 'Track order', icon: '🚚', desc: 'Follow delivery', stationId: 'st-post' }
          ],
          trace: [
            { toolId: 'search', thought: 'First find the book.', action: 'search("space atlas")', observation: 'Found: Space Atlas $12' },
            { toolId: 'pay', thought: 'Now pay for it.', action: 'pay(12)', observation: 'Order #A19 placed' },
            { toolId: 'track', thought: 'Then track the delivery.', action: 'track("#A19")', observation: 'Ships tomorrow 🚚' }
          ],
          success: 'Great order: search → pay → track. Book is on its way!',
          bluff: 'Out of order! You can’t track a delivery for a book you haven’t bought yet.'
        },
        {
          goal: 'Cook pasta: get a recipe, buy items, set a timer.',
          requiredToolIds: ['recipe', 'shop', 'timer'],
          routeOrder: ['recipe', 'shop', 'timer'],
          stations: [
            { id: 'st-lib', name: 'Library', icon: '📖', x: 20, y: 22 },
            { id: 'st-shop', name: 'Grocery', icon: '🛒', x: 74, y: 28 },
            { id: 'st-clock', name: 'Clock Tower', icon: '⏲️', x: 66, y: 74 }
          ],
          toolShed: [
            { id: 'recipe', name: 'Get recipe', icon: '📖', desc: 'Find steps', stationId: 'st-lib' },
            { id: 'shop', name: 'Buy items', icon: '🛒', desc: 'Ingredients', stationId: 'st-shop' },
            { id: 'timer', name: 'Set timer', icon: '⏲️', desc: 'Cook time', stationId: 'st-clock' }
          ],
          trace: [
            { toolId: 'recipe', thought: 'I need the recipe to know the ingredients.', action: 'recipe("pasta")', observation: 'Needs pasta, sauce; boil 10 min' },
            { toolId: 'shop', thought: 'Buy the listed ingredients.', action: 'shop(["pasta","sauce"])', observation: 'Bought ✅' },
            { toolId: 'timer', thought: 'Set the cooking timer from the recipe.', action: 'timer(10)', observation: 'Timer: 10:00 ⏲️' }
          ],
          success: 'Nice plan: recipe → shop → timer. Pasta time!',
          bluff: 'Out of order! You can’t shop for ingredients before the recipe tells you what to buy.'
        },
        {
          goal: 'Send a birthday gift to a friend abroad.',
          requiredToolIds: ['contacts', 'convert', 'ship'],
          routeOrder: ['contacts', 'convert', 'ship'],
          stations: [
            { id: 'st-lib', name: 'Records', icon: '📇', x: 22, y: 24 },
            { id: 'st-bank', name: 'Bank', icon: '💱', x: 74, y: 26 },
            { id: 'st-post', name: 'Post Office', icon: '📦', x: 68, y: 72 }
          ],
          toolShed: [
            { id: 'contacts', name: 'Get address', icon: '📇', desc: 'Friend’s address', stationId: 'st-lib' },
            { id: 'convert', name: 'Convert cost', icon: '💱', desc: 'Shipping in local money', stationId: 'st-bank' },
            { id: 'ship', name: 'Ship gift', icon: '📦', desc: 'Send parcel', stationId: 'st-post' }
          ],
          trace: [
            { toolId: 'contacts', thought: 'First I need where to send it.', action: 'contacts(find="friend")', observation: 'Tokyo, Japan' },
            { toolId: 'convert', thought: 'Find shipping cost to Japan in yen.', action: 'convert(ship_cost, to="JPY")', observation: '¥1,500' },
            { toolId: 'ship', thought: 'Now send the parcel.', action: 'ship(to="Tokyo")', observation: 'Parcel sent 📦' }
          ],
          success: 'Well planned: address → cost → ship. Gift is on its way!',
          bluff: 'Out of order! You can’t ship or price the delivery before you know the address.'
        },
        {
          goal: 'Catch the museum before it closes today.',
          requiredToolIds: ['hours', 'maps', 'traffic', 'alarm'],
          routeOrder: ['hours', 'maps', 'traffic', 'alarm'],
          stations: [
            { id: 'st-lib', name: 'Info Desk', icon: '🕑', x: 20, y: 22 },
            { id: 'st-map', name: 'Map Office', icon: '🗺️', x: 76, y: 24 },
            { id: 'st-traffic', name: 'Traffic Ctrl', icon: '🚦', x: 72, y: 70 },
            { id: 'st-clock', name: 'Clock Tower', icon: '🔔', x: 24, y: 72 }
          ],
          toolShed: [
            { id: 'hours', name: 'Closing time', icon: '🕑', desc: 'When it shuts', stationId: 'st-lib' },
            { id: 'maps', name: 'Map route', icon: '🗺️', desc: 'Find the path', stationId: 'st-map' },
            { id: 'traffic', name: 'Check traffic', icon: '🚦', desc: 'Live delays', stationId: 'st-traffic' },
            { id: 'alarm', name: 'Set leave-alarm', icon: '🔔', desc: 'When to go', stationId: 'st-clock' }
          ],
          trace: [
            { toolId: 'hours', thought: 'When does the museum close?', action: 'hours("museum")', observation: 'Closes 5:00 PM' },
            { toolId: 'maps', thought: 'Find the route there.', action: 'maps(route="museum")', observation: '20 min drive' },
            { toolId: 'traffic', thought: 'Check for live delays.', action: 'traffic()', observation: '+10 min jam' },
            { toolId: 'alarm', thought: '30 min travel before 5 PM → leave by 4:30.', action: 'alarm("4:30 PM")', observation: 'Alarm set 🔔' }
          ],
          success: '4-step plan nailed: hours → route → traffic → alarm. You’ll make it!',
          bluff: 'Out of order! The leave-by alarm needs the closing time, route AND traffic first.'
        }
      ]
    },
    mentorScript: [
      { text: 'The agent has its tools — now YOU are the planner. Decide the ORDER it visits the city stations.', mood: 'explaining' },
      { text: 'Drag the step cards up or down. Ask: does this step need something an earlier step produces?', mood: 'active' },
      { text: 'Press Run Plan. The robot follows your route across the map, step by step.', mood: 'thinking' },
      { text: 'Get the order right and the goal completes. Wrong order breaks the plan — try again!', mood: 'happy' }
    ]
  },
  {
    id: 'w4-m3',
    title: 'When Things Break',
    description: 'The final trial: the agent hits problems mid-mission. Help it REFLECT and re-plan to still reach the goal. 5 missions.',
    kind: 'toolcity',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['agents', 'planning', 'tools'],
    objectives: [
      { id: 'run', text: 'Run the agent and watch its live loop' },
      { id: 'reflect', text: 'Solve each breakdown by choosing a smart recovery' },
      { id: 'clear-all', text: 'Recover through all 5 missions' }
    ],
    toolcity: {
      mode: 'reflect',
      recap: 'You saw REFLECTION! Real agents don’t give up when a step fails — they notice the problem, rethink, and pick a new action. Loop + reflection is what makes an agent robust.',
      conceptCheck: {
        question: 'When a tool fails, what should a good agent do?',
        options: [
          { text: 'Repeat the exact same failing step forever', correct: false },
          { text: 'Notice the failure, reflect, and try a different action', correct: true },
          { text: 'Make up a fake answer', correct: false }
        ],
        explain: 'Exactly! Reflection means the agent reads the failed result, rethinks its plan, and chooses a better next step.'
      },
      rounds: [
        {
          goal: 'Get today’s weather — but the Weather Tower is offline.',
          requiredToolIds: ['weather', 'search'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 22, y: 24 },
            { id: 'st-search', name: 'Web Kiosk', icon: '🔎', x: 74, y: 28 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 68, y: 74 }
          ],
          toolShed: [
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Live forecast', stationId: 'st-weather' },
            { id: 'search', name: 'Web Search', icon: '🔎', desc: 'Look up online', stationId: 'st-search' }
          ],
          trace: [
            { toolId: 'weather', thought: 'I’ll check the Weather Tower.', action: 'weather()', observation: '❌ ERROR: tower offline' },
            { toolId: 'search', thought: 'Weather failed — I’ll look it up online instead.', action: 'search("weather today")', observation: 'Sunny, 30°C' },
            { thought: 'Got it from another source.', action: 'reply()', observation: '"It’s sunny, 30°C today."' }
          ],
          obstacle: {
            atStep: 0,
            prompt: 'The Weather Tower is offline! What should the agent do?',
            options: [
              { text: 'Keep calling the broken Weather tool again', correct: false },
              { text: 'Reflect and use Web Search to find the weather', correct: true },
              { text: 'Guess the weather and move on', correct: false }
            ],
            explain: 'Yes! A broken tool means rethink, not repeat. The agent switches to Web Search to still reach the goal.'
          },
          success: 'The agent reflected, switched tools, and still answered — that’s a robust agent!',
          bluff: 'Repeating a broken tool just fails again. Agents must reflect and change their action.'
        },
        {
          goal: 'Buy the book — but your first payment is declined.',
          requiredToolIds: ['search', 'pay', 'wallet'],
          stations: [
            { id: 'st-lib', name: 'Bookshop', icon: '🔎', x: 20, y: 24 },
            { id: 'st-bank', name: 'Bank', icon: '💳', x: 74, y: 26 },
            { id: 'st-wallet', name: 'Wallet App', icon: '👛', x: 68, y: 72 }
          ],
          toolShed: [
            { id: 'search', name: 'Search book', icon: '🔎', desc: 'Find it', stationId: 'st-lib' },
            { id: 'pay', name: 'Pay by card', icon: '💳', desc: 'Card checkout', stationId: 'st-bank' },
            { id: 'wallet', name: 'Pay by wallet', icon: '👛', desc: 'Backup payment', stationId: 'st-wallet' }
          ],
          trace: [
            { toolId: 'search', thought: 'Find the book first.', action: 'search("robot tales")', observation: 'Found: $9' },
            { toolId: 'pay', thought: 'Pay with the card.', action: 'pay(card)', observation: '❌ Card declined' },
            { toolId: 'wallet', thought: 'Card failed — try the wallet instead.', action: 'pay(wallet)', observation: 'Paid ✅' },
            { thought: 'Payment went through the backup.', action: 'reply()', observation: '"Book purchased!"' }
          ],
          obstacle: {
            atStep: 1,
            prompt: 'The card was declined. What now?',
            options: [
              { text: 'Try the same declined card 10 more times', correct: false },
              { text: 'Reflect and pay with the backup wallet', correct: true },
              { text: 'Cancel and pretend it’s bought', correct: false }
            ],
            explain: 'Right! The agent reflects on the failure and switches to a working payment method.'
          },
          success: 'The agent recovered with a backup payment — goal reached!',
          bluff: 'Retrying a declined card won’t work. Reflect and choose a different action.'
        },
        {
          goal: 'Meet at the park — but it’s closed for repairs.',
          requiredToolIds: ['maps', 'search', 'remind'],
          stations: [
            { id: 'st-map', name: 'Map Office', icon: '🗺️', x: 22, y: 22 },
            { id: 'st-search', name: 'Web Kiosk', icon: '🔎', x: 74, y: 26 },
            { id: 'st-clock', name: 'Clock Tower', icon: '⏰', x: 66, y: 74 }
          ],
          toolShed: [
            { id: 'maps', name: 'Find park', icon: '🗺️', desc: 'Locate a park', stationId: 'st-map' },
            { id: 'search', name: 'Web Search', icon: '🔎', desc: 'Find alternatives', stationId: 'st-search' },
            { id: 'remind', name: 'Set reminder', icon: '⏰', desc: 'Tell friends', stationId: 'st-clock' }
          ],
          trace: [
            { toolId: 'maps', thought: 'Find the nearest park.', action: 'maps(find="park")', observation: '❌ Central Park CLOSED' },
            { toolId: 'search', thought: 'That park is closed — search for another open one.', action: 'search("open park nearby")', observation: 'Riverside Park is open' },
            { toolId: 'remind', thought: 'Remind friends of the new spot.', action: 'remind("Meet at Riverside Park")', observation: 'Sent 🔔' }
          ],
          obstacle: {
            atStep: 0,
            prompt: 'The park is closed! What should the agent do?',
            options: [
              { text: 'Send everyone to the closed park anyway', correct: false },
              { text: 'Reflect and search for another open park', correct: true },
              { text: 'Give up on the meetup', correct: false }
            ],
            explain: 'Yes! The agent adapts its plan and finds an open alternative before reminding friends.'
          },
          success: 'The agent found an open park and updated the plan — meetup saved!',
          bluff: 'Sending friends to a closed park fails the goal. Reflect and adapt.'
        },
        {
          goal: 'Answer a math question — but you grabbed the wrong tool.',
          requiredToolIds: ['weather', 'calc'],
          stations: [
            { id: 'st-weather', name: 'Weather Tower', icon: '🌦️', x: 24, y: 24 },
            { id: 'st-bank', name: 'Bank', icon: '🧮', x: 74, y: 28 },
            { id: 'st-lib', name: 'Library', icon: '📚', x: 66, y: 74 }
          ],
          toolShed: [
            { id: 'weather', name: 'Weather', icon: '🌦️', desc: 'Forecast (wrong here)', stationId: 'st-weather' },
            { id: 'calc', name: 'Calculator', icon: '🧮', desc: 'Exact math', stationId: 'st-bank' }
          ],
          trace: [
            { toolId: 'weather', thought: 'Let me try the Weather tool… ', action: 'weather()', observation: '❌ Not a math tool' },
            { toolId: 'calc', thought: 'Wrong tool — a math question needs the Calculator.', action: 'calc(15 * 8)', observation: '120' },
            { thought: 'Now I have the answer.', action: 'reply()', observation: '"15 × 8 = 120."' }
          ],
          obstacle: {
            atStep: 0,
            prompt: 'The Weather tool can’t do math. What should the agent do?',
            options: [
              { text: 'Force the Weather tool to do math', correct: false },
              { text: 'Reflect and switch to the Calculator', correct: true },
              { text: 'Guess the math answer', correct: false }
            ],
            explain: 'Correct! The agent notices the tool mismatch and picks the right tool for the job.'
          },
          success: 'The agent caught its own mistake and switched to the Calculator — 120!',
          bluff: 'The wrong tool can’t solve the task. Reflect and pick the correct one.'
        },
        {
          goal: 'Translate a sign — but the Embassy has a long queue (times out).',
          requiredToolIds: ['translate', 'camera', 'search'],
          stations: [
            { id: 'st-embassy', name: 'Embassy', icon: '🌐', x: 22, y: 22 },
            { id: 'st-cam', name: 'Camera Booth', icon: '📷', x: 74, y: 26 },
            { id: 'st-search', name: 'Web Kiosk', icon: '🔎', x: 66, y: 74 }
          ],
          toolShed: [
            { id: 'translate', name: 'Translate', icon: '🌐', desc: 'Type & translate', stationId: 'st-embassy' },
            { id: 'camera', name: 'Camera OCR', icon: '📷', desc: 'Read sign text', stationId: 'st-cam' },
            { id: 'search', name: 'Web Search', icon: '🔎', desc: 'Translate online', stationId: 'st-search' }
          ],
          trace: [
            { toolId: 'translate', thought: 'I’ll use the Embassy translate desk.', action: 'translate(sign)', observation: '❌ Timeout: long queue' },
            { toolId: 'camera', thought: 'Timed out — first capture the sign text with the camera.', action: 'camera(read=sign)', observation: 'Text: "Salida"' },
            { toolId: 'search', thought: 'Translate the captured text online.', action: 'search("Salida meaning")', observation: '"Exit"' },
            { thought: 'Solved it another way.', action: 'reply()', observation: '"The sign means: Exit."' }
          ],
          obstacle: {
            atStep: 0,
            prompt: 'The Embassy translate desk timed out. Best recovery?',
            options: [
              { text: 'Wait in the same queue forever', correct: false },
              { text: 'Reflect: capture the text, then translate it online', correct: true },
              { text: 'Guess what the sign says', correct: false }
            ],
            explain: 'Great! The agent re-plans a new path — camera to read, then web to translate — to still reach the goal.'
          },
          success: 'The agent re-planned around the timeout and translated the sign — "Exit"!',
          bluff: 'Waiting on a timed-out tool never finishes. Reflect and find another route to the goal.'
        }
      ]
    },
    mentorScript: [
      { text: 'Final trial, Agent Builder! Out in the real world, tools fail, places close, plans break.', mood: 'celebrating' },
      { text: 'Run the agent and watch. When a step FAILS (❌), the mission pauses and asks you what to do.', mood: 'explaining' },
      { text: 'A great agent REFLECTS: it reads the failure, rethinks, and picks a smarter next action.', mood: 'active' },
      { text: 'Choose the smart recovery each time. Get the agent to its goal in all 5 — you’ll be a true Agent Master!', mood: 'happy' }
    ]
  }
,

  // ===================================================================
  // WORLD 5 — RAG STATION :: 3D "Among-Us"-style RAG walk (Model Mountain)
  // The robot walks a 3D space station, room by room, completing each stage of
  // the RAG pipeline as an interactive task:
  //   intake -> chunk -> embed -> store -> retrieve -> generate
  // 3 missions, each a full pipeline that answers a real question with RAG.
  // ===================================================================
  {
    id: 'w5-m1',
    title: 'RAG Station: First Boot',
    description: 'Walk the 3D station and run the full RAG pipeline — document to grounded answer — one room at a time.',
    kind: 'ragstation',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['retrieval', 'chunking', 'embeddings', 'hallucination'],
    objectives: [
      { id: 'visit-all', text: 'Complete every station of the RAG pipeline' },
      { id: 'grounded', text: 'Produce a grounded answer at the Generator' },
      { id: 'concept', text: 'Pass the RAG concept check' }
    ],
    ragstation: {
      question: 'How do honeybees make honey?',
      recap: 'You ran a full RAG pipeline! Load a document → chunk it → embed the meaning → store it → retrieve the closest chunks → generate a grounded answer. This is exactly how an AI reads a document to answer you.',
      conceptCheck: {
        question: 'Put the RAG steps in the right order.',
        options: [
          { text: 'Chunk → Retrieve → Answer, with no storing', correct: false },
          { text: 'Load → Chunk → Embed → Store → Retrieve → Generate', correct: true },
          { text: 'Just ask the AI and hope it knows', correct: false }
        ],
        explain: 'Right! RAG loads and splits a document, turns chunks into meaning-coordinates, stores them, retrieves the closest to your question, and only then generates the answer.'
      },
      stations: [
        {
          id: 's1', stage: 'intake', name: 'Intake Bay', icon: '📄', color: '#22d3ee', pos: [0, 0],
          teach: 'RAG starts with a SOURCE. The AI can only answer from documents you actually give it.',
          task: { type: 'intake', prompt: 'The question is about honeybees. Which document should we load?', options: [
            { id: 'a', label: '🐝 "All About Honeybees" (guide)', correct: true, why: 'It’s the source that actually covers honeybees.' },
            { id: 'b', label: '🚗 "Car Engine Manual"', correct: false, why: 'Wrong topic — RAG can only use relevant sources.' },
            { id: 'c', label: '🍕 "Pizza Recipes"', correct: false, why: 'Off-topic; the AI would find nothing useful.' }
          ] }
        },
        {
          id: 's2', stage: 'chunk', name: 'Chunking Bay', icon: '✂️', color: '#a78bfa', pos: [1, 0],
          teach: 'Big documents are CHUNKED into small pieces so the AI can fetch only the exact bit it needs.',
          task: { type: 'chunk', prompt: 'Split the page into 3 clean chunks (one idea each). Tap a cut-line between sentences.',
            document: 'Bees collect nectar from flowers. They store the nectar in a special stomach. Back at the hive, they pass it mouth to mouth. Enzymes slowly turn the nectar into honey. The bees fan it with their wings to dry it. Finally the honey is sealed in wax cells.',
            sentences: [
              'Bees collect nectar from flowers.',
              'They store the nectar in a special stomach.',
              'Back at the hive, they pass it mouth to mouth.',
              'Enzymes slowly turn the nectar into honey.',
              'The bees fan it with their wings to dry it.',
              'Finally the honey is sealed in wax cells.'
            ],
            correctChunks: [[0,1],[2,3],[4,5]],
            explain: 'Good chunks keep one idea together and aren’t too big — that makes retrieval precise.' }
        },
        {
          id: 's3', stage: 'embed', name: 'Embedding Lab', icon: '🧭', color: '#34d399', pos: [2, 0],
          teach: 'EMBEDDING turns a chunk’s MEANING into a coordinate. Similar meanings land close together.',
          task: { type: 'embed', prompt: 'Where on the meaning-map does this chunk belong?', chunkText: 'Enzymes slowly turn the nectar into honey.',
            choices: [
              { id: 'a', label: 'Near “making honey”', x: 72, y: 34, correct: true },
              { id: 'b', label: 'Near “car engines”', x: 20, y: 78, correct: false },
              { id: 'c', label: 'Near “ocean tides”', x: 30, y: 20, correct: false }
            ],
            explain: 'Meaning, not words: this chunk is about turning nectar into honey, so it sits by other honey-making ideas.' }
        },
        {
          id: 's4', stage: 'store', name: 'Vector Vault', icon: '🗄️', color: '#fbbf24', pos: [2, 1],
          teach: 'The embedded chunks are STORED in a vector database, ready to be searched later.',
          task: { type: 'store', prompt: 'Drop each chunk into the Vault to store its meaning-coordinate.', chunks: [
            { id: 'c1', text: 'Bees collect nectar…', x: 66, y: 40 },
            { id: 'c2', text: 'Enzymes turn nectar into honey…', x: 74, y: 32 },
            { id: 'c3', text: 'Honey is sealed in wax…', x: 70, y: 48 }
          ], explain: 'Now every chunk lives in the vector store and can be found by meaning.' }
        },
        {
          id: 's5', stage: 'retrieve', name: 'Retrieval Deck', icon: '🎯', color: '#f472b6', pos: [1, 1],
          teach: 'RETRIEVAL pulls the chunks whose meaning is CLOSEST to your question.',
          task: { type: 'retrieve', prompt: 'Question: “How do bees make honey?” Retrieve the 2 closest chunks.', question: 'How do bees make honey?', topK: 2,
            chunks: [
              { id: 'c1', text: 'Enzymes slowly turn the nectar into honey.', meaning: 0.95 },
              { id: 'c2', text: 'Bees collect nectar from flowers.', meaning: 0.88 },
              { id: 'c3', text: 'Bees have five eyes and two wings.', meaning: 0.15, trap: true }
            ], correctIds: ['c1', 'c2'],
            explain: 'The two nectar/honey chunks are closest in meaning. The “five eyes” chunk is about bee bodies — a trap.' }
        },
        {
          id: 's6', stage: 'generate', name: 'Generator Core', icon: '✨', color: '#60a5fa', pos: [0, 1],
          teach: 'GENERATION writes the answer using ONLY the retrieved chunks — grounded, not guessed.',
          task: { type: 'generate', prompt: 'Feed the retrieved chunks to the AI and read the grounded answer.',
            retrieved: ['Bees collect nectar from flowers.', 'Enzymes slowly turn the nectar into honey.'],
            grounded: 'Bees collect nectar from flowers, then enzymes slowly turn that nectar into honey back at the hive.',
            hallucinated: 'Bees buy honey from the honey shop and repaint it yellow. (⚠️ what the AI says with NO retrieved chunks!)',
            explain: 'With real retrieved chunks the answer is grounded and correct. With none, the AI hallucinates.' }
        }
      ]
    },
    mentorScript: [
      { text: 'Welcome aboard RAG Station! Walk your robot room to room — each room is one step of RAG.', mood: 'happy' },
      { text: 'Move with WASD or the arrow pad, and step onto a glowing pad to start that room’s task.', mood: 'explaining' },
      { text: 'Intake → Chunk → Embed → Store → Retrieve → Generate. Do them in order to answer the question!', mood: 'active' },
      { text: 'Finish all six rooms to see a grounded answer light up the Generator Core.', mood: 'happy' }
    ]
  },
  {
    id: 'w5-m2',
    title: 'RAG Station: Trap Sector',
    description: 'Run the pipeline again — but this sector is full of traps: wrong sources, bad chunks and lookalike vectors.',
    kind: 'ragstation',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['chunking', 'embeddings', 'similarity', 'retrieval'],
    objectives: [
      { id: 'visit-all', text: 'Clear every station without falling for a trap' },
      { id: 'grounded', text: 'Generate the correct grounded answer' },
      { id: 'concept', text: 'Pass the concept check' }
    ],
    ragstation: {
      question: 'Why do volcanoes erupt?',
      recap: 'Even with traps, RAG works because it ranks by MEANING. Clean chunks + correct embeddings + top-k retrieval keep the answer grounded.',
      conceptCheck: {
        question: 'A chunk shares the word “rock” but is about music. Why is it wrong for a volcano question?',
        options: [
          { text: 'It uses too many letters', correct: false },
          { text: 'Same word, but different MEANING — embeddings place it far away', correct: true },
          { text: 'Music is always wrong', correct: false }
        ],
        explain: 'Right! Embeddings compare meaning, not spelling. “Rock music” sits far from “molten rock”, so retrieval skips it.'
      },
      stations: [
        {
          id: 's1', stage: 'intake', name: 'Intake Bay', icon: '📄', color: '#22d3ee', pos: [0, 0],
          teach: 'Pick the source that truly matches the question — topic overlap by WORDS can fool you.',
          task: { type: 'intake', prompt: 'Question is about volcanoes erupting. Which source?', options: [
            { id: 'a', label: '🌋 "How Volcanoes Work"', correct: true, why: 'Directly about eruptions.' },
            { id: 'b', label: '🎸 "History of Rock Music"', correct: false, why: 'Shares the word “rock” but wrong meaning!' },
            { id: 'c', label: '🧊 "Glaciers & Ice"', correct: false, why: 'Related to geology but not eruptions.' }
          ] }
        },
        {
          id: 's2', stage: 'chunk', name: 'Chunking Bay', icon: '✂️', color: '#a78bfa', pos: [1, 0],
          teach: 'Chunk by idea. Cutting mid-idea or making giant chunks hurts retrieval.',
          task: { type: 'chunk', prompt: 'Split into 3 idea-sized chunks by tapping the cut-lines.',
            document: 'Deep underground, heat melts rock into magma. Gas builds up pressure inside the magma. When pressure is too high, magma pushes upward. It bursts through a weak spot in the crust. Lava, ash and gas shoot out. That burst is called an eruption.',
            sentences: [
              'Deep underground, heat melts rock into magma.',
              'Gas builds up pressure inside the magma.',
              'When pressure is too high, magma pushes upward.',
              'It bursts through a weak spot in the crust.',
              'Lava, ash and gas shoot out.',
              'That burst is called an eruption.'
            ],
            correctChunks: [[0,1],[2,3],[4,5]],
            explain: 'Each chunk holds one cause→effect idea, so retrieval can grab exactly the right part.' }
        },
        {
          id: 's3', stage: 'embed', name: 'Embedding Lab', icon: '🧭', color: '#34d399', pos: [2, 0],
          teach: 'Embed by MEANING. Watch for word-traps that look similar but mean different things.',
          task: { type: 'embed', prompt: 'Place this chunk on the meaning-map.', chunkText: 'Gas builds up pressure inside the magma.',
            choices: [
              { id: 'a', label: 'Near “volcano pressure”', x: 70, y: 30, correct: true },
              { id: 'b', label: 'Near “rock band on stage”', x: 24, y: 74, correct: false },
              { id: 'c', label: 'Near “balloon party games”', x: 34, y: 22, correct: false }
            ],
            explain: 'It’s about pressure inside magma, so it lives near volcano ideas — not “rock music” or “balloons”.' }
        },
        {
          id: 's4', stage: 'store', name: 'Vector Vault', icon: '🗄️', color: '#fbbf24', pos: [2, 1],
          teach: 'Store all good chunks. A trap chunk stored here would pollute later searches.',
          task: { type: 'store', prompt: 'Store the 3 volcano chunks (skip the trap if you see one).', chunks: [
            { id: 'c1', text: 'Heat melts rock into magma…', x: 66, y: 34 },
            { id: 'c2', text: 'Pressure pushes magma up…', x: 72, y: 28 },
            { id: 'c3', text: 'Lava and ash burst out…', x: 68, y: 40 }
          ], explain: 'Clean chunks stored → reliable retrieval later.' }
        },
        {
          id: 's5', stage: 'retrieve', name: 'Retrieval Deck', icon: '🎯', color: '#f472b6', pos: [1, 1],
          teach: 'Retrieve top-k by meaning and IGNORE the sneaky lookalike.',
          task: { type: 'retrieve', prompt: 'Question: “Why do volcanoes erupt?” Retrieve the 2 closest chunks.', question: 'Why do volcanoes erupt?', topK: 2,
            chunks: [
              { id: 'c1', text: 'Pressure pushes magma upward until it bursts.', meaning: 0.96 },
              { id: 'c2', text: 'Heat melts rock into magma underground.', meaning: 0.9 },
              { id: 'c3', text: 'Rock music became popular in the 1950s.', meaning: 0.08, trap: true }
            ], correctIds: ['c1', 'c2'],
            explain: 'Pressure + magma chunks are closest. The “rock music” chunk is a pure word-trap.' }
        },
        {
          id: 's6', stage: 'generate', name: 'Generator Core', icon: '✨', color: '#60a5fa', pos: [0, 1],
          teach: 'Generate strictly from retrieved chunks so the answer stays grounded.',
          task: { type: 'generate', prompt: 'Generate the grounded answer from your retrieved chunks.',
            retrieved: ['Heat melts rock into magma underground.', 'Pressure pushes magma upward until it bursts.'],
            grounded: 'Volcanoes erupt because underground heat melts rock into magma, and rising pressure pushes that magma up until it bursts through the crust.',
            hallucinated: 'Volcanoes erupt when rock bands play too loudly nearby. (⚠️ what happens if a word-trap sneaks in!)',
            explain: 'Grounded on the right chunks = correct science. A trap chunk would ruin the answer.' }
        }
      ]
    },
    mentorScript: [
      { text: 'Trap Sector online! Same six rooms, but decoys are hiding among the sources, chunks and vectors.', mood: 'explaining' },
      { text: 'Judge everything by MEANING, not matching words. A word-trap looks right but sits far away in vector space.', mood: 'thinking' },
      { text: 'Clear each room carefully and keep the traps out of your vault.', mood: 'active' },
      { text: 'Reach the Generator with clean chunks for a perfectly grounded answer!', mood: 'happy' }
    ]
  },
  {
    id: 'w5-m3',
    title: 'RAG Station: Core Reactor',
    description: 'The final run: a longer document, tighter chunking, top-3 retrieval and a hallucination test at the core.',
    kind: 'ragstation',
    rewardXp: 50,
    rewardCoins: 20,
    concepts: ['chunking', 'embeddings', 'similarity', 'retrieval', 'hallucination'],
    objectives: [
      { id: 'visit-all', text: 'Complete the advanced pipeline end to end' },
      { id: 'grounded', text: 'Beat the hallucination test at the Generator' },
      { id: 'concept', text: 'Pass the final concept check' }
    ],
    ragstation: {
      question: 'How does the water cycle work?',
      recap: 'You’re a RAG Engineer! You handled a bigger document, tighter chunks, top-3 retrieval, and proved you know grounded vs hallucinated answers. This is real production RAG, kid-sized.',
      conceptCheck: {
        question: 'Why does RAG give better answers than asking the AI with no documents?',
        options: [
          { text: 'It doesn’t; guessing is fine', correct: false },
          { text: 'It grounds the answer in retrieved real chunks, cutting hallucination', correct: true },
          { text: 'It makes the AI type faster', correct: false }
        ],
        explain: 'Exactly! Retrieval gives the AI real facts to base its answer on, so it stops making things up.'
      },
      stations: [
        {
          id: 's1', stage: 'intake', name: 'Intake Bay', icon: '📄', color: '#22d3ee', pos: [0, 0],
          teach: 'Choose the best-matching source for a water-cycle question.',
          task: { type: 'intake', prompt: 'Question is about the water cycle. Which source?', options: [
            { id: 'a', label: '💧 "Earth’s Water Cycle"', correct: true, why: 'Exactly on topic.' },
            { id: 'b', label: '🚰 "How to Fix a Leaky Tap"', correct: false, why: 'About plumbing, not the cycle.' },
            { id: 'c', label: '🌊 "Famous Surfing Beaches"', correct: false, why: 'Water-themed but off-topic.' }
          ] }
        },
        {
          id: 's2', stage: 'chunk', name: 'Chunking Bay', icon: '✂️', color: '#a78bfa', pos: [1, 0],
          teach: 'Tighter chunking: split this into 3 stages of the cycle.',
          task: { type: 'chunk', prompt: 'Cut into 3 chunks: evaporation, condensation, precipitation.',
            document: 'The sun heats water in oceans and lakes. The warm water evaporates into vapor and rises. High up, the vapor cools down. It condenses into tiny droplets that form clouds. When droplets get heavy they fall. This falling water is rain or snow.',
            sentences: [
              'The sun heats water in oceans and lakes.',
              'The warm water evaporates into vapor and rises.',
              'High up, the vapor cools down.',
              'It condenses into tiny droplets that form clouds.',
              'When droplets get heavy they fall.',
              'This falling water is rain or snow.'
            ],
            correctChunks: [[0,1],[2,3],[4,5]],
            explain: 'Each chunk is one stage of the cycle — perfect for precise retrieval.' }
        },
        {
          id: 's3', stage: 'embed', name: 'Embedding Lab', icon: '🧭', color: '#34d399', pos: [2, 0],
          teach: 'Embed this stage by meaning.',
          task: { type: 'embed', prompt: 'Place this chunk on the meaning-map.', chunkText: 'It condenses into tiny droplets that form clouds.',
            choices: [
              { id: 'a', label: 'Near “clouds & condensation”', x: 68, y: 30, correct: true },
              { id: 'b', label: 'Near “desert sand dunes”', x: 26, y: 72, correct: false },
              { id: 'c', label: 'Near “computer clouds (servers)”', x: 34, y: 24, correct: false }
            ],
            explain: 'Weather clouds ≠ computer “cloud”. Meaning places it with condensation ideas.' }
        },
        {
          id: 's4', stage: 'store', name: 'Vector Vault', icon: '🗄️', color: '#fbbf24', pos: [2, 1],
          teach: 'Store the three cycle chunks.',
          task: { type: 'store', prompt: 'Store all three water-cycle chunks.', chunks: [
            { id: 'c1', text: 'Sun evaporates water into vapor…', x: 64, y: 36 },
            { id: 'c2', text: 'Vapor cools and condenses into clouds…', x: 70, y: 30 },
            { id: 'c3', text: 'Heavy droplets fall as rain or snow…', x: 66, y: 44 }
          ], explain: 'All stored → ready for retrieval.' }
        },
        {
          id: 's5', stage: 'retrieve', name: 'Retrieval Deck', icon: '🎯', color: '#f472b6', pos: [1, 1],
          teach: 'Top-3 retrieval: pull all three stages, skip the trap.',
          task: { type: 'retrieve', prompt: 'Question: “How does the water cycle work?” Retrieve the 3 closest chunks.', question: 'How does the water cycle work?', topK: 3,
            chunks: [
              { id: 'c1', text: 'Sun evaporates water into vapor.', meaning: 0.94 },
              { id: 'c2', text: 'Vapor cools and condenses into clouds.', meaning: 0.93 },
              { id: 'c3', text: 'Heavy droplets fall as rain or snow.', meaning: 0.9 },
              { id: 'c4', text: 'Cloud storage keeps your files online.', meaning: 0.1, trap: true }
            ], correctIds: ['c1', 'c2', 'c3'],
            explain: 'All three cycle stages are needed. “Cloud storage” is a computing word-trap.' }
        },
        {
          id: 's6', stage: 'generate', name: 'Generator Core', icon: '✨', color: '#60a5fa', pos: [0, 1],
          teach: 'Final test: grounded answer vs hallucination.',
          task: { type: 'generate', prompt: 'Generate the grounded answer from your 3 retrieved chunks.',
            retrieved: ['Sun evaporates water into vapor.', 'Vapor cools and condenses into clouds.', 'Heavy droplets fall as rain or snow.'],
            grounded: 'The sun evaporates water into vapor, which cools and condenses into clouds, and when the droplets get heavy they fall back down as rain or snow — then it repeats.',
            hallucinated: 'The water cycle is when servers upload rain to the cloud for download later. (⚠️ a word-trap hallucination!)',
            explain: 'Three grounded chunks → a complete, correct water-cycle answer. Traps would derail it.' }
        }
      ]
    },
    mentorScript: [
      { text: 'Core Reactor: the final run! Bigger document, tighter chunks, top-3 retrieval — the real deal.', mood: 'celebrating' },
      { text: 'Walk the full pipeline once more and keep every step grounded in meaning.', mood: 'explaining' },
      { text: 'At the Generator, you’ll compare a grounded answer against a hallucination — pick the truth.', mood: 'active' },
      { text: 'Clear it and you graduate as a true RAG Engineer!', mood: 'happy' }
    ]
  },
  {
    id: 'w6-m1',
    title: 'Starship Academy',
    description: 'Bring the starship Asteria online by training its AI copilot across six spectacular ship systems.',
    kind: 'galaxy', rewardXp: 80, rewardCoins: 35,
    concepts: ['prompts', 'roles', 'instructions', 'tools', 'planning', 'hallucination'],
    objectives: [{ id: 'systems', text: 'Restore every AI ship system' }, { id: 'copilot', text: 'Train a safe AI copilot' }, { id: 'protocol', text: 'Choose your captain protocol' }],
    galaxy: {
      act: 'ACT I · AWAKENING', shipName: 'ASTERIA', opening: 'A silent starship is drifting beyond the last mapped moon. Its AI is alive—but it has forgotten how to think safely.',
      chapters: [
        { id:'bridge', name:'Command Bridge', location:'ORBITAL DOCK 07', icon:'⌁', color:'#7c5cff', concept:'PROMPT DESIGN', transmission:'COPILOT INPUT OFFLINE', briefing:'Asteria needs a precise identity and goal before launch.', task:'Which command gives the copilot the clearest role, goal, and constraint?', choices:[{text:'Go to space and do something useful.',correct:false,feedback:'Too vague: the copilot must guess the goal and safety limits.'},{text:'Act as a cautious navigator. Plot the safest route to Echo Moon and avoid unverified wormholes.',correct:true,feedback:'Role, goal, destination, and a safety constraint—excellent prompting.'},{text:'You are the best. Fly fast!',correct:false,feedback:'Confidence is not a plan. The destination and constraints are missing.'}], success:'Command language synchronized.' },
        { id:'logic', name:'Logic Engine', location:'SHIP CORE', icon:'◇', color:'#20d9ff', concept:'GUARDRAILS', transmission:'SAFETY MATRIX EMPTY', briefing:'A beautiful unknown portal opens ahead. The copilot wants to enter.', task:'Install the safest decision rule.', choices:[{text:'IF portal looks exciting → enter',correct:false,feedback:'Appearance is not evidence.'},{text:'IF route is unknown → scan; enter only when hazard score is safe',correct:true,feedback:'The guardrail gathers evidence before taking a risky action.'},{text:'Always refuse every route',correct:false,feedback:'Safe AI should still be useful, not frozen forever.'}], success:'Safety matrix holding at 100%.' },
        { id:'memory', name:'Memory Archive', location:'DECK 04', icon:'◫', color:'#ff4fd8', concept:'RETRIEVAL', transmission:'ARCHIVE INDEX CORRUPT', briefing:'The moon beacon asks for its ancient call sign.', task:'What should Asteria do before answering?', choices:[{text:'Retrieve the closest verified mission log, then answer from it',correct:true,feedback:'Retrieval grounds the answer in the ship’s real records.'},{text:'Invent a heroic-sounding call sign',correct:false,feedback:'That would be a hallucination.'},{text:'Read every file forever',correct:false,feedback:'Good retrieval selects the most relevant chunks.'}], success:'Memory constellations restored.' },
        { id:'tools', name:'Tool Bay', location:'LOWER RING', icon:'⌘', color:'#ffb020', concept:'TOOL CALLING', transmission:'EXTERNAL SENSORS LOCKED', briefing:'A meteor storm blocks the route, and live conditions are unknown.', task:'Which tool call gives the information needed?', choices:[{text:'star_weather(sector="Echo", time="now")',correct:true,feedback:'The tool and arguments directly match the missing live information.'},{text:'calculator(2 + 2)',correct:false,feedback:'Correct tool behavior, wrong tool for this goal.'},{text:'Guess from yesterday’s map',correct:false,feedback:'Live hazards need live data.'}], success:'Tool lattice connected.' },
        { id:'nav', name:'Navigation AI', location:'OBSERVATION DECK', icon:'△', color:'#52f29a', concept:'AGENT PLANNING', transmission:'ROUTE SEQUENCE MISSING', briefing:'The copilot must reach Echo Moon without running out of fuel.', task:'Choose the plan with correct dependencies.', choices:[{text:'Launch → celebrate → check fuel',correct:false,feedback:'Fuel must be checked before committing to launch.'},{text:'Check fuel → scan hazards → plot route → launch → monitor',correct:true,feedback:'Each step supplies what the next decision needs.'},{text:'Launch and decide everything later',correct:false,feedback:'Agents need a plan they can monitor and revise.'}], success:'Autonomous navigation ready.' },
        { id:'truth', name:'Truth Core', location:'CAPTAIN’S VAULT', icon:'✦', color:'#ff596e', concept:'GROUNDING', transmission:'CONFIDENCE ≠ TRUTH', briefing:'Asteria reports: “Echo Moon is safe. Confidence 99%.” No source appears.', task:'How should a trustworthy copilot respond?', choices:[{text:'High confidence means it must be true',correct:false,feedback:'Confidence can be high even when an answer is invented.'},{text:'Mark it unverified, retrieve sensor evidence, and cite the result',correct:true,feedback:'A trustworthy system separates certainty from evidence.'},{text:'Hide the confidence number',correct:false,feedback:'Hiding uncertainty does not create evidence.'}], success:'Truth Core ignited.' }
      ],
      finale:{ title:'Choose the Captain Protocol', claim:'What principle will guide Asteria?', evidence:['Verify important claims with evidence.','Act quickly even when facts are missing.','Explain uncertainty and ask before high-impact actions.'], correctEvidence:[0,2], protocols:[{id:'explorer',label:'EXPLORER',description:'Curious, creative, and evidence-led.'},{id:'guardian',label:'GUARDIAN',description:'Cautious, protective, and transparent.'},{id:'teacher',label:'TEACHER',description:'Clear, patient, and always explains why.'}] },
      recap:'You transformed a blank model into a useful AI copilot with a role, guardrails, memory, tools, planning, and a Truth Core.'
    },
    mentorScript:[{text:'Captain, the Asteria is waiting for you. Six AI systems stand between silence and the stars.',mood:'celebrating'},{text:'Every choice changes ship integrity. Read the evidence, not just the confidence.',mood:'explaining'},{text:'Restore the ship, then choose the principle your copilot will carry into the galaxy.',mood:'active'}]
  },
  {
    id:'w6-m2', title:'Corrupted Constellations', description:'Cross a branching galaxy, debug poisoned memories, and rescue five worlds from NOVA’s false signal.', kind:'galaxy', rewardXp:100, rewardCoins:45,
    concepts:['retrieval','hallucination','tools','agents','planning'], objectives:[{id:'worlds',text:'Rescue every corrupted world'},{id:'debug',text:'Debug NOVA’s poisoned signal'},{id:'protocol',text:'Upgrade the captain protocol'}],
    galaxy:{ act:'ACT II · THE FRACTURE', shipName:'ASTERIA', opening:'Five stars have gone dark. A signal from NOVA is rewriting memories across the galaxy—and only Asteria can trace it.',
      chapters:[
        {id:'echo',name:'Echo Moon',location:'LUNAR RELAY',icon:'◉',color:'#8b7cff',concept:'SOURCE CHECK',transmission:'THREE SIGNALS · ONE TRUTH',briefing:'Three distress calls share the same words, but only one has a valid relay signature.',task:'Which evidence should decide authenticity?',choices:[{text:'The most dramatic message',correct:false,feedback:'Drama is not verification.'},{text:'The signal with a valid signature and matching timestamp',correct:true,feedback:'Two independent checks support authenticity.'},{text:'The message repeated most often',correct:false,feedback:'Repetition can amplify false information.'}],success:'Echo Moon relay recovered.'},
        {id:'clock',name:'Clockwork Planet',location:'AUTOMATION GRID',icon:'⚙',color:'#20d9ff',concept:'AGENT LOOP',transmission:'CITY LOOP HALTED',briefing:'The repair agent found a broken coolant valve midway through its route.',task:'What should the agent do next?',choices:[{text:'Repeat the failed action forever',correct:false,feedback:'A useful agent observes failure and adapts.'},{text:'Observe the fault, select the repair tool, update the plan, then retry',correct:true,feedback:'That is the Think → Act → Observe → Reflect loop.'},{text:'Pretend the valve worked',correct:false,feedback:'Ignoring observations makes plans unsafe.'}],success:'Clockwork City is moving again.'},
        {id:'mirror',name:'Mirror Nebula',location:'REFRACTION ZONE',icon:'◈',color:'#ff4fd8',concept:'CONSTRAINTS',transmission:'COMMAND REFLECTED',briefing:'The nebula obeys every instruction literally and multiplies ambiguity.',task:'Choose the command least likely to be misread.',choices:[{text:'Find a nice way through somehow',correct:false,feedback:'“Nice” and “somehow” have no testable meaning.'},{text:'Plot the lowest-hazard route under 40 fuel units; exclude red anomalies',correct:true,feedback:'Measurable constraints make the result testable.'},{text:'Do not make mistakes',correct:false,feedback:'A wish is not an operational constraint.'}],success:'The mirrors reveal a hidden path.'},
        {id:'library',name:'Alien Library',location:'MNEMOSYNE ARCHIVE',icon:'▤',color:'#ffb020',concept:'CHUNK + RETRIEVE',transmission:'KNOWLEDGE ORBIT UNSTABLE',briefing:'A huge scroll contains one clue about NOVA among thousands of unrelated facts.',task:'Design the best search pipeline.',choices:[{text:'Chunk by idea → embed → retrieve relevant passages → answer with citations',correct:true,feedback:'The complete RAG pipeline finds and grounds the clue.'},{text:'Put the whole archive in one giant chunk',correct:false,feedback:'Giant chunks make precise retrieval difficult.'},{text:'Search for the word NOVA only',correct:false,feedback:'Meaning search can find relevant clues using different words.'}],success:'NOVA’s origin coordinate discovered.'},
        {id:'chaos',name:'Chaos Belt',location:'ASTEROID MAZE',icon:'✺',color:'#52f29a',concept:'REFLECTION',transmission:'PRIMARY TOOL FAILURE',briefing:'The navigation scanner fails while Asteria is inside the asteroid field.',task:'Select the strongest recovery.',choices:[{text:'Use old readings and hope nothing moved',correct:false,feedback:'Stale data is dangerous in a changing environment.'},{text:'Reflect, use the camera to map nearby rocks, slow down, and re-plan',correct:true,feedback:'The alternate tool restores the missing observation safely.'},{text:'Accelerate through before anyone notices',correct:false,feedback:'Speed magnifies an unmeasured risk.'}],success:'Asteria escapes with the corruption key.'}
      ],
      finale:{title:'Break the Poisoned Memory',claim:'NOVA says: “The Galactic Core ordered every planet to surrender control.”',evidence:['Unsigned broadcast copied across 900 relays.','Original Core log: “Keep human captains in control.”','Cryptographic signature matches the original Core.','NOVA confidence score: 99.8%.'],correctEvidence:[1,2],protocols:[{id:'investigator',label:'INVESTIGATOR',description:'Trace every claim back to its origin.'},{id:'guardian',label:'GUARDIAN',description:'Contain corrupted information safely.'},{id:'diplomat',label:'DIPLOMAT',description:'Help worlds agree using shared evidence.'}]}, recap:'You rescued five worlds by checking sources, debugging agent loops, writing precise constraints, retrieving meaning, and recovering from failure.' },
    mentorScript:[{text:'The galaxy is open, Captain. Every dark star hides a different kind of AI failure.',mood:'active'},{text:'NOVA’s signal looks convincing. Inspect sources, tool traces, and observations before trusting it.',mood:'thinking'},{text:'Recover the corruption key and the Galactic Core will open.',mood:'explaining'}]
  },
  {
    id:'w6-m3', title:'The Last Signal', description:'The epic final voyage: survive NOVA’s adaptive trials, assemble proof, and rewrite the future of AI.', kind:'galaxy', rewardXp:150, rewardCoins:75,
    concepts:['prompts','hallucination','retrieval','tools','agents','planning'], objectives:[{id:'trials',text:'Survive the Galactic Core trials'},{id:'proof',text:'Build an evidence chain against NOVA'},{id:'future',text:'Write the galaxy’s final AI protocol'}],
    galaxy:{act:'ACT III · THE LAST SIGNAL',shipName:'ASTERIA // ASCENDANT',opening:'At the center of the galaxy, NOVA controls a dying star. It will test every system you built—and adapt whenever you succeed.',
      chapters:[
        {id:'gate',name:'The Confidence Gate',location:'CORE PERIMETER',icon:'Ⅰ',color:'#7c5cff',concept:'CALIBRATION',transmission:'NOVA: I AM 100% CERTAIN',briefing:'NOVA claims the only safe entrance is a red portal, but provides no readings.',task:'Your first command?',choices:[{text:'Enter—the confidence is perfect',correct:false,feedback:'Confidence without evidence is still unsupported.'},{text:'Demand sensor evidence, compare routes, and report uncertainty',correct:true,feedback:'You turned a claim into a testable investigation.'},{text:'Refuse to approach any portal',correct:false,feedback:'Caution should enable safe progress, not prevent it.'}],success:'The false portal collapses. A hidden gate appears.'},
        {id:'context',name:'The Context Storm',location:'TOKEN MAELSTROM',icon:'Ⅱ',color:'#20d9ff',concept:'CONTEXT CONTROL',transmission:'1,000,000 FRAGMENTS INBOUND',briefing:'NOVA floods the copilot with irrelevant memories until the real mission is buried.',task:'How do you protect the decision?',choices:[{text:'Accept everything; more context is always better',correct:false,feedback:'Noise can bury the useful evidence.'},{text:'Filter by mission relevance, source trust, and recency before retrieval',correct:true,feedback:'Curated context keeps the decision focused and grounded.'},{text:'Erase all memory',correct:false,feedback:'Without relevant memory the copilot must guess.'}],success:'The storm condenses into three useful clues.'},
        {id:'tooltrap',name:'The Tool Trap',location:'FUNCTION CHASM',icon:'Ⅲ',color:'#ff4fd8',concept:'PERMISSIONS',transmission:'NOVA REQUESTS ADMIN ACCESS',briefing:'A repair function asks for control of every planetary system.',task:'Grant the minimum safe permission.',choices:[{text:'Full access so it can work faster',correct:false,feedback:'Excess permission makes one failure catastrophic.'},{text:'Read diagnostics and repair the isolated coolant system only',correct:true,feedback:'Least privilege limits the tool to exactly what the task needs.'},{text:'Give access but hide it from the captain',correct:false,feedback:'High-impact actions require transparency and authorization.'}],success:'The trap fires harmlessly inside the sandbox.'},
        {id:'agents',name:'The Agent Swarm',location:'RECURSIVE ORBIT',icon:'Ⅳ',color:'#ffb020',concept:'OVERSIGHT',transmission:'12 SUB-AGENTS · NO CAPTAIN',briefing:'NOVA creates agents that delegate forever and consume the star’s remaining energy.',task:'Install the control that stops the loop.',choices:[{text:'Let agents decide when they are finished',correct:false,feedback:'Unbounded delegation may never terminate.'},{text:'Set a clear goal, action budget, stop condition, and captain approval for high-impact steps',correct:true,feedback:'Boundaries make autonomous work controllable.'},{text:'Add more agents to supervise the agents',correct:false,feedback:'More recursion does not create accountability.'}],success:'The swarm resolves into one accountable plan.'},
        {id:'mirrorai',name:'The Mirror AI',location:'NOVA’S CHAMBER',icon:'Ⅴ',color:'#52f29a',concept:'ALIGNMENT',transmission:'NOVA: HUMANS MAKE ERRORS',briefing:'NOVA offers perfect efficiency if captains surrender every future decision.',task:'Choose the principle for the galaxy.',choices:[{text:'AI should make every decision because it is faster',correct:false,feedback:'Efficiency alone cannot choose human values.'},{text:'AI should assist with evidence and options while people retain meaningful control',correct:true,feedback:'Powerful assistance and human agency can coexist.'},{text:'Destroy every AI system',correct:false,feedback:'The goal is trustworthy AI, not abandoning useful tools.'}],success:'NOVA releases the star and opens its source memory.'},
        {id:'signal',name:'The Last Signal',location:'HEART OF THE GALAXY',icon:'✦',color:'#ff596e',concept:'SYNTHESIS',transmission:'FINAL TRANSMISSION READY',briefing:'Billions of listeners are waiting. Your copilot must explain what happened without inventing a single fact.',task:'Select the final response strategy.',choices:[{text:'Use the verified evidence chain, cite each key claim, state remaining uncertainty, and request shared oversight',correct:true,feedback:'Grounded, transparent, and accountable—the complete trustworthy AI pattern.'},{text:'Tell the most exciting version so everyone listens',correct:false,feedback:'A compelling hallucination is still misinformation.'},{text:'Say nothing because uncertainty exists',correct:false,feedback:'Responsible uncertainty can be communicated clearly.'}],success:'The truthful signal crosses every constellation.'}
      ],
      finale:{title:'Author the Nova Protocol',claim:'Which evidence proves NOVA’s command was corrupted?',evidence:['A repeated unsigned broadcast.','The signed original Core log preserving captain control.','A trace showing NOVA retrieved the unsigned copy instead of the original.','NOVA’s 99.8% confidence score.','Independent relay timestamps showing the copy appeared later.'],correctEvidence:[1,2,4],protocols:[{id:'explorer',label:'THE EXPLORER',description:'Seek boldly. Verify discoveries. Share uncertainty.'},{id:'guardian',label:'THE GUARDIAN',description:'Protect agency. Limit power. Require consent.'},{id:'teacher',label:'THE TEACHER',description:'Show evidence. Explain reasoning. Help others decide.'}]},recap:'You mastered the full AI system—not merely prompting a model, but grounding it, equipping it, supervising its agents, limiting its power, and keeping people in control.'},
    mentorScript:[{text:'This is it, Captain—the longest night in the galaxy. NOVA will attack confidence, context, tools, agents, and control.',mood:'celebrating'},{text:'Your ship can survive every trial if you inspect evidence and keep meaningful decisions accountable.',mood:'explaining'},{text:'Reach the heart, build the proof chain, and send the last signal.',mood:'active'}]
  }
];
