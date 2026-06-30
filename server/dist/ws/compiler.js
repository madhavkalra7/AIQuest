"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleCompilerConnection = void 0;
const genai_1 = require("@google/genai");
const User_1 = __importDefault(require("../models/User"));
const handleCompilerConnection = (socket) => {
    // Initialize the Gemini AI SDK client
    const apiKey = process.env.GEMINI_API_KEY || '';
    let ai = null;
    if (apiKey) {
        ai = new genai_1.GoogleGenAI({ apiKey });
    }
    socket.on('message', async (message) => {
        try {
            const data = JSON.parse(message);
            const { clerkId, nodes, edges } = data;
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
                }
                catch (apiError) {
                    socket.send(JSON.stringify({ type: 'error', content: `API INFERENCE ERROR: ${apiError.message}` }));
                    // Fall back to simulation if API call fails
                    await runSimulation(socket, startTime);
                }
            }
            else {
                // Fallback simulation mode if GEMINI_API_KEY is not defined
                socket.send(JSON.stringify({ type: 'log', content: '> SIMULATION MODE ACTIVE (GEMINI_API_KEY MISSING)' }));
                await runSimulation(socket, startTime);
            }
            // Update student profile in Mongoose database: Increment XP and Coins on successful run
            if (clerkId) {
                try {
                    const updatedUser = await User_1.default.findOneAndUpdate({ clerkId }, {
                        $inc: { xp: 10, coins: 5 }
                    }, { new: true });
                    if (updatedUser) {
                        // Check if level milestones are unlocked
                        let newLevel = updatedUser.level;
                        if (updatedUser.xp >= 300) {
                            newLevel = 'AI Architect';
                        }
                        else if (updatedUser.xp >= 150) {
                            newLevel = 'Agent Builder';
                        }
                        else if (updatedUser.xp >= 50) {
                            newLevel = 'Prompt Wizard';
                        }
                        if (newLevel !== updatedUser.level) {
                            await User_1.default.findOneAndUpdate({ _id: updatedUser._id }, { level: newLevel });
                        }
                        socket.send(JSON.stringify({
                            type: 'profile_update',
                            xp: updatedUser.xp,
                            coins: updatedUser.coins,
                            level: newLevel
                        }));
                    }
                }
                catch (dbError) {
                    // Silent catch if user ID does not exist in DB (guest mode)
                }
            }
            socket.send(JSON.stringify({ type: 'success', content: 'PIPELINE RUN COMPLETED.' }));
        }
        catch (err) {
            socket.send(JSON.stringify({ type: 'error', content: 'SYNTAX RUNTIME ERROR' }));
        }
    });
};
exports.handleCompilerConnection = handleCompilerConnection;
const runSimulation = async (socket, startTime) => {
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
