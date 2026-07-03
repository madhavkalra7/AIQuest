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

export interface Quest {
  id: string;
  title: string;
  description: string;
  rewardXp: number;
  rewardCoins: number;
  concepts: string[];
  starterGraph: {
    nodes: any[];
    edges: any[];
  };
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
  }
];
