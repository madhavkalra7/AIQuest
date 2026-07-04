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

export type QuestKind = 'pipeline' | 'librarian' | 'toolcity' | 'maze' | 'assembly';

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
];
