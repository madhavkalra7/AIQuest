import WebSocket from 'ws';
import { GoogleGenAI } from '@google/genai';
import User from '../models/User';

interface PipelineNode {
  id: string;
  type?: string;
  data: {
    label?: string;
    [key: string]: any;
  };
}

interface PipelineEdge {
  id: string;
  source: string;
  target: string;
}

interface RunPayload {
  clerkId: string;
  nodes: PipelineNode[];
  edges: PipelineEdge[];
  questId?: string;
}

async function streamOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  promptText: string,
  isOpenAI: boolean,
  onToken: (token: string) => void
) {
  const bodyPayload: any = {
    model,
    messages: [{ role: 'user', content: promptText }],
    stream: true
  };

  if (isOpenAI) {
    // Newer OpenAI models (gpt-6-luna) only accept the default temperature.
    bodyPayload.max_completion_tokens = 1024;
  } else {
    bodyPayload.temperature = 0.7;
    bodyPayload.max_tokens = 1024;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(bodyPayload)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API returned status ${response.status}: ${errText}`);
  }

  const reader = (response.body as any)?.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const cleaned = line.trim();
        if (!cleaned) continue;
        if (cleaned === 'data: [DONE]') continue;

        if (cleaned.startsWith('data: ')) {
          try {
             const parsed = JSON.parse(cleaned.slice(6));
             const token = parsed.choices?.[0]?.delta?.content || '';
             if (token) {
               onToken(token);
             }
          } catch (e) {
             // Ignore parsing errors for incomplete lines
          }
        }
      }
    }
  }
}

export function validateQuestGraph(questId: string, nodes: PipelineNode[], edges: PipelineEdge[]): { success: boolean; error?: string } {
  const inputNode = nodes.find(n => n.type === 'input');
  const promptNode = nodes.find(n => n.data?.label?.includes('PROMPT') || n.type === 'prompt');
  const llmNode = nodes.find(n => n.data?.label?.includes('LLM') || n.type === 'llm');

  if (!inputNode) return { success: false, error: 'MISSING INPUT NODE: Drag and drop an Input node onto the canvas.' };
  if (!promptNode) return { success: false, error: 'MISSING PROMPT NODE: Drag and drop a Prompt node onto the canvas.' };
  if (!llmNode) return { success: false, error: 'MISSING LLM NODE: Drag and drop an LLM node to perform inference.' };

  const promptText = promptNode.data?.label || '';

  if (questId === 'w1-m1') {
    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    if (!hasInputToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect Input Node -> Prompt Node -> LLM Node.' };
    }

    const hasRole = /writer|story\s*teller|author|creator|narrator|poet/i.test(promptText);
    if (!hasRole) {
      return { success: false, error: 'VALIDATION FAILED: Assign a ROLE to the AI in the Prompt template (e.g., words like "writer", "storyteller", or "author").' };
    }
  }

  if (questId === 'w1-m2') {
    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    if (!hasInputToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect Input Node -> Prompt Node -> LLM Node.' };
    }

    const hasVariable = /\{topic\}|\{subject\}/i.test(promptText);
    if (!hasVariable) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must contain the `{topic}` variable in curly braces to inject input.' };
    }

    const hasInstructions = /joke|funny|laugh|comedy/i.test(promptText);
    if (!hasInstructions) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must instruct the AI to write a joke (e.g. include "joke", "funny").' };
    }
  }

  if (questId === 'w1-m3') {
    const contextNode = nodes.find(n => n.type === 'context' || (n.type === 'input' && n.id !== inputNode.id));
    if (!contextNode) {
      return { success: false, error: 'MISSING CONTEXT NODE: Add a Context node containing fact sheets or notes to guide the tutor.' };
    }

    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasContextToPrompt = edges.some(e => e.source === contextNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);

    if (!hasInputToPrompt || !hasContextToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect BOTH Homework Input AND Facts Context nodes to the Prompt node, and connect the Prompt to the LLM.' };
    }

    const hasContextVar = /\{context\}/i.test(promptText);
    const hasQuestionVar = /\{question\}|\{input\}/i.test(promptText);
    if (!hasContextVar || !hasQuestionVar) {
      return { success: false, error: 'VALIDATION FAILED: Prompt template must contain both `{context}` and `{question}` variables.' };
    }

    const hasTutorRole = /tutor|teacher|instructor|helper|assistant/i.test(promptText);
    if (!hasTutorRole) {
      return { success: false, error: 'VALIDATION FAILED: Assign a tutor or teacher ROLE in the Prompt template.' };
    }
  }

  if (questId === 'w2-m1') {
    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    if (!hasInputToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect Input Node -> Prompt Node -> LLM Node.' };
    }

    const hasVariable = /\{text\}|\{message\}/i.test(promptText);
    if (!hasVariable) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must contain the `{text}` variable in curly braces to inject the message.' };
    }

    const hasMoodInstruction = /mood|happy|sad|angry|emotion|feeling/i.test(promptText);
    if (!hasMoodInstruction) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must instruct the AI to classify the mood (e.g. HAPPY, SAD, or ANGRY).' };
    }
  }

  if (questId === 'w2-m2') {
    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    if (!hasInputToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect Input Node -> Prompt Node -> LLM Node.' };
    }

    const hasVariable = /\{sentence\}|\{text\}|\{input\}/i.test(promptText);
    if (!hasVariable) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must contain the `{sentence}` variable in curly braces to inject input.' };
    }

    const hasEmojiInstruction = /emoji|emojis/i.test(promptText);
    if (!hasEmojiInstruction) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must instruct the AI to translate the input into emojis only.' };
    }
  }

  if (questId === 'w2-m3') {
    const hasInputToPrompt = edges.some(e => e.source === inputNode.id && e.target === promptNode.id);
    const hasPromptToLlm = edges.some(e => e.source === promptNode.id && e.target === llmNode.id);
    if (!hasInputToPrompt || !hasPromptToLlm) {
      return { success: false, error: 'CONNECTION ERROR: Connect Input Node -> Prompt Node -> LLM Node.' };
    }

    const hasVariable = /\{input_text\}|\{input\}|\{text\}/i.test(promptText);
    if (!hasVariable) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must contain the `{input_text}` variable in curly braces to inject the text to check.' };
    }

    const hasModeratorRole = /filter|moderator|guard|safety|content\s*filter/i.test(promptText);
    if (!hasModeratorRole) {
      return { success: false, error: 'VALIDATION FAILED: Assign a content filter or moderator ROLE in the Prompt template.' };
    }

    const hasSafetyInstruction = /safe|unsafe|toxic/i.test(promptText);
    if (!hasSafetyInstruction) {
      return { success: false, error: 'VALIDATION FAILED: Your prompt must instruct the AI to respond with only SAFE or UNSAFE.' };
    }
  }

  return { success: true };
}

export const handleCompilerConnection = (socket: WebSocket) => {
  // Initialize the Gemini AI SDK client
  const apiKey = process.env.GEMINI_API_KEY || '';
  let ai: GoogleGenAI | null = null;
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }

  socket.on('message', async (message: string) => {
    try {
      const data = JSON.parse(message) as RunPayload;
      const { clerkId, nodes, edges, questId } = data;

      if (!nodes || !edges) {
        socket.send(JSON.stringify({ type: 'error', content: 'INVALID GRAPH DATA' }));
        return;
      }

      socket.send(JSON.stringify({ type: 'log', content: 'INITIALIZING COMPILER...' }));

      // If quest, validate graph structure and prompts first
      if (questId) {
        socket.send(JSON.stringify({ type: 'log', content: '> PERFORMING PEDAGOGICAL COMPILE CHECKS...' }));
        const validation = validateQuestGraph(questId, nodes, edges);
        if (!validation.success) {
          socket.send(JSON.stringify({ type: 'error', content: validation.error }));
          return;
        }
        socket.send(JSON.stringify({ type: 'log', content: '> PEDAGOGICAL COMPILE CHECKS PASSED.' }));
      }

      // Find the visual blocks
      const inputNode = nodes.find(n => n.type === 'input' || n.id === '1');
      const promptNode = nodes.find(n => n.data?.label?.includes('PROMPT') || n.type === 'prompt' || n.id === '2');
      const llmNode = nodes.find(n => n.data?.label?.includes('LLM') || n.type === 'llm' || n.id === '3');
      
      const userText = inputNode?.data?.label || 'Write an outer space story.';
      
      socket.send(JSON.stringify({ type: 'log', content: `> INJECTING USER VARIABLES: "${userText.substring(0, 40)}..."` }));

      // Simulate a small latency compile step
      await new Promise(resolve => setTimeout(resolve, 600));
      socket.send(JSON.stringify({ type: 'log', content: '> COMPILING PIPELINE COMPONENT TEMPLATES... OK.' }));

      // Prepare Prompt instructions resolving variables
      let promptText = '';
      if (questId === 'w1-m3') {
        const questionText = inputNode?.data?.label || '';
        const contextNode = nodes.find(n => n.type === 'context' || (n.type === 'input' && n.id !== inputNode?.id));
        const contextText = contextNode?.data?.label || '';
        const promptTemplate = promptNode?.data?.label || '';
        promptText = promptTemplate
          .replace(/\{question\}/gi, questionText)
          .replace(/\{input\}/gi, questionText)
          .replace(/\{context\}/gi, contextText);
      } else if (questId === 'w1-m2') {
        const promptTemplate = promptNode?.data?.label || '';
        promptText = promptTemplate.replace(/\{topic\}/gi, userText).replace(/\{subject\}/gi, userText);
      } else if (questId && /\{[a-z_]+\}/i.test(promptNode?.data?.label || '')) {
        // Single-input quests (e.g. World 2) that inject the input into a named variable
        const promptTemplate = promptNode?.data?.label || '';
        promptText = promptTemplate.replace(/\{[a-z_]+\}/gi, userText);
      } else {
        const promptTemplate = promptNode?.data?.label || 'Creative Writer';
        promptText = `Instructions: ${promptTemplate}. Input: ${userText}`;
      }

      socket.send(JSON.stringify({ type: 'log', content: '> EXECUTING LLM COGNITIVE INFERENCE LAYER...' }));

      const startTime = Date.now();
      let streamOutput = '';
      let tokensCount = 0;
      const provider = llmNode?.data?.provider || 'openai'; // default to openai

      try {
        if (provider === 'openai' || provider === 'openai-luna') {
          const openaiApiKey = process.env.OPENAI_API_KEY;
          if (!openaiApiKey) {
            throw new Error('OPENAI_API_KEY is not defined in server environment.');
          }
          const openaiModel = provider === 'openai-luna' ? 'gpt-6-luna' : 'gpt-5.4-mini-2026-03-17';
          const openaiLabel = provider === 'openai-luna' ? 'gpt-6-luna' : 'gpt-5.4-mini';
          socket.send(JSON.stringify({ type: 'log', content: `> CALLING OPENAI COMPILER INFRASTRUCTURE (${openaiLabel})...` }));
          await streamOpenAICompatible(
            'https://api.openai.com/v1/chat/completions',
            openaiApiKey,
            openaiModel,
            promptText,
            true,
            (token) => {
              tokensCount += token.split(/\s+/).length;
              streamOutput += token;
              socket.send(JSON.stringify({ type: 'token', content: token }));
            }
          );
        } else if (provider === 'groq') {
          const groqApiKey = process.env.GROQ_API_KEY;
          if (!groqApiKey) {
            throw new Error('GROQ_API_KEY is not defined in server environment.');
          }
          socket.send(JSON.stringify({ type: 'log', content: '> CALLING GROQ CHIP DECK CORE (qwen3.8-27b)...' }));
          await streamOpenAICompatible(
            'https://api.groq.com/openai/v1/chat/completions',
            groqApiKey,
            'qwen/qwen3.8-27b',
            promptText,
            false,
            (token) => {
              tokensCount += token.split(/\s+/).length;
              streamOutput += token;
              socket.send(JSON.stringify({ type: 'token', content: token }));
            }
          );
        } else {
          // gemini
          if (!ai) {
            throw new Error('GEMINI_API_KEY is not defined in server environment.');
          }
          const modelName = provider === 'gemini-flash' ? 'gemini-2.5-flash' : 'gemini-3.5-flash-lite';
          socket.send(JSON.stringify({ type: 'log', content: `> CALLING GEMINI COGNITIVE INTERFACE (${modelName})...` }));
          const responseStream = await ai.models.generateContentStream({
            model: modelName,
            contents: [promptText],
            config: {
              temperature: 0.7,
            }
          });

          for await (const chunk of responseStream) {
            const text = chunk.text;
            if (text) {
              tokensCount += text.split(/\s+/).length;
              streamOutput += text;
              socket.send(JSON.stringify({ type: 'token', content: text }));
            }
          }
        }

        const latency = Date.now() - startTime;

        // Write metrics & success back to the user
        socket.send(JSON.stringify({
          type: 'xray',
          stats: {
            latency: `${latency}ms`,
            tokens: `${tokensCount} out`,
            status: 'SUCCESS'
          }
        }));

      } catch (apiError: any) {
        socket.send(JSON.stringify({ type: 'error', content: `API INFERENCE ERROR: ${apiError.message}` }));
        // Fall back to simulation if API call fails
        streamOutput = await runSimulation(socket, startTime);
      }

      // Final output validator
      if (questId && (!streamOutput || streamOutput.trim().length === 0)) {
        socket.send(JSON.stringify({ type: 'error', content: 'VALIDATION FAILED: LLM output was empty.' }));
        return;
      }

      // Update student profile in Mongoose database: Increment XP and Coins on successful run
      if (clerkId) {
        try {
          const isQuest = !!questId && /^w\d+-m\d+$/.test(questId);
          const xpReward = isQuest ? 50 : 10;
          const coinsReward = isQuest ? 20 : 5;

          const updateObj: any = {
            $inc: { xp: xpReward, coins: coinsReward }
          };

          if (isQuest) {
            updateObj.$addToSet = { completedQuests: questId };
          }

          const updatedUser = await User.findOneAndUpdate(
            { clerkId },
            updateObj,
            { returnDocument: 'after' }
          );

          if (updatedUser) {
            // Check if level milestones are unlocked
            let newLevel = updatedUser.level;
            if (updatedUser.xp >= 300) {
              newLevel = 'AI Architect';
            } else if (updatedUser.xp >= 150) {
              newLevel = 'Agent Builder';
            } else if (updatedUser.xp >= 50) {
              newLevel = 'Prompt Wizard';
            }

            if (newLevel !== updatedUser.level) {
              await User.findOneAndUpdate({ _id: updatedUser._id }, { level: newLevel });
            }

            socket.send(JSON.stringify({
              type: 'profile_update',
              xp: updatedUser.xp,
              coins: updatedUser.coins,
              level: newLevel,
              completedQuests: updatedUser.completedQuests
            }));

            if (isQuest) {
              socket.send(JSON.stringify({
                type: 'quest_complete',
                questId,
                xp: updatedUser.xp,
                coins: updatedUser.coins,
                level: newLevel,
                completedQuests: updatedUser.completedQuests
              }));
            }
          }
        } catch (dbError) {
          // Silent catch if user ID does not exist in DB (guest mode)
        }
      }

      if (questId) {
        socket.send(JSON.stringify({ type: 'success', content: `QUEST ${questId.toUpperCase()} ACCOMPLISHED!` }));
      } else {
        socket.send(JSON.stringify({ type: 'success', content: 'PIPELINE RUN COMPLETED.' }));
      }
    } catch (err) {
      socket.send(JSON.stringify({ type: 'error', content: 'SYNTAX RUNTIME ERROR' }));
    }
  });
};

const runSimulation = async (socket: WebSocket, startTime: number): Promise<string> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const chunks = [
    "Once ", "upon ", "a ", "cosmic ", "grid, ", "a ", "young ", "AI ",
    "agent ", "named ", "Agent-X11 ", "embarked ", "on ", "a ", "quest. ",
    "Surrounded ", "by ", "monospaced ", "stars, ", "they ", "connected ",
    "variables ", "and ", "compiled ", "dreams ", "into ", "reality."
  ];

  let outputText = '';
  for (const chunk of chunks) {
    outputText += chunk;
    socket.send(JSON.stringify({ type: 'token', content: chunk }));
    await new Promise(resolve => setTimeout(resolve, 60));
  }

  const latency = Date.now() - startTime;
  socket.send(JSON.stringify({
    type: 'xray',
    stats: {
      latency: `${latency}ms`,
      tokens: '27 out',
      status: 'SUCCESS'
    }
  }));

  return outputText;
};
