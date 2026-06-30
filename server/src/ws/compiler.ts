import WebSocket from 'ws';
import { GoogleGenAI } from '@google/genai';
import prisma from '../db';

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
  userId: number;
  nodes: PipelineNode[];
  edges: PipelineEdge[];
}

export const handleCompilerConnection = (socket: WebSocket) => {
  // Initialize the Gemini AI SDK client
  // We read the key from the environment. If missing, we warn but allow running simulated chains.
  const apiKey = process.env.GEMINI_API_KEY || '';
  let ai: GoogleGenAI | null = null;
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }

  socket.on('message', async (message: string) => {
    try {
      const data = JSON.parse(message) as RunPayload;
      const { userId, nodes, edges } = data;

      if (!nodes || !edges) {
        socket.send(JSON.stringify({ type: 'error', content: 'INVALID GRAPH DATA' }));
        return;
      }

      socket.send(JSON.stringify({ type: 'log', content: 'INITIALIZING COMPILER...' }));

      // Find the visual blocks
      const inputNode = nodes.find(n => n.type === 'input' || n.id === '1');
      const promptNode = nodes.find(n => n.data?.label?.includes('PROMPT') || n.id === '2');
      const llmNode = nodes.find(n => n.data?.label?.includes('LLM') || n.id === '3');
      
      const userText = inputNode?.data?.label || 'Write an outer space story.';
      
      socket.send(JSON.stringify({ type: 'log', content: `> INJECTING USER VARIABLES: "${userText.substring(0, 40)}..."` }));

      // Simulate a small latency compile step
      await new Promise(resolve => setTimeout(resolve, 600));
      socket.send(JSON.stringify({ type: 'log', content: '> COMILING PIPELINE COMPONENT TEMPLATES... OK.' }));

      // Prepare Prompt instructions
      const promptTemplate = promptNode?.data?.label || 'Creative Writer';
      const promptText = `Instructions: ${promptTemplate}. Input: ${userText}`;

      socket.send(JSON.stringify({ type: 'log', content: '> EXECUTING LLM COGNITIVE INFERENCE LAYER...' }));

      const startTime = Date.now();

      if (ai) {
        // Run actual Google Gemini inference stream
        try {
          const modelName = llmNode?.data?.label?.includes('Flash') ? 'gemini-1.5-flash' : 'gemini-1.5-flash';
          const responseStream = await ai.models.generateContentStream({
            model: modelName,
            contents: [promptText],
            config: {
              temperature: 0.7,
            }
          });

          let tokensCount = 0;
          for await (const chunk of responseStream) {
            const text = chunk.text;
            if (text) {
              tokensCount += text.split(/\s+/).length;
              socket.send(JSON.stringify({ type: 'token', content: text }));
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
          await runSimulation(socket, startTime);
        }
      } else {
        // Fallback simulation mode if GEMINI_API_KEY is not defined
        socket.send(JSON.stringify({ type: 'log', content: '> SIMULATION MODE ACTIVE (GEMINI_API_KEY MISSING)' }));
        await runSimulation(socket, startTime);
      }

      // Update student profile in the database: Increment XP and Coins on successful compiler run
      if (userId) {
        try {
          const updatedUser = await prisma.user.update({
            where: { id: Number(userId) },
            data: {
              xp: { increment: 10 },
              coins: { increment: 5 }
            }
          });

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
            await prisma.user.update({
              where: { id: updatedUser.id },
              data: { level: newLevel }
            });
          }

          socket.send(JSON.stringify({
            type: 'profile_update',
            xp: updatedUser.xp,
            coins: updatedUser.coins,
            level: newLevel
          }));
        } catch (dbError) {
          // Silent catch if user ID does not exist in DB (guest mode)
        }
      }

      socket.send(JSON.stringify({ type: 'success', content: 'PIPELINE RUN COMPLETED.' }));
    } catch (err) {
      socket.send(JSON.stringify({ type: 'error', content: 'SYNTAX RUNTIME ERROR' }));
    }
  });
};

const runSimulation = async (socket: WebSocket, startTime: number) => {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const chunks = [
    "Once ", "upon ", "a ", "cosmic ", "grid, ", "a ", "young ", "AI ",
    "agent ", "named ", "Agent-X11 ", "embarked ", "on ", "a ", "quest. ",
    "Surrounded ", "by ", "monospaced ", "stars, ", "they ", "connected ",
    "variables ", "and ", "compiled ", "dreams ", "into ", "reality."
  ];

  for (const chunk of chunks) {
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
};
