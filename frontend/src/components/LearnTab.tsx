import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { conceptCards } from '../data/curriculum';

interface LearnTabProps {
  isDark: boolean;
  isAdmin: boolean;
  userCoins: number;
  onUpdateCoins: (newCoins: number) => void;
  completedQuests: string[];
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explain: string;
}

const QUIZZES: Record<string, QuizQuestion> = {
  prompts: {
    question: "What is a 'prompt' in Large Language Models?",
    options: [
      "A type of programming language for database queries",
      "Instructions and text given to an AI model to guide its response",
      "An internal server cache reset command"
    ],
    correctIndex: 1,
    explain: "Right! A prompt is the input text, questions, or guidance you feed to an AI model to generate output."
  },
  roles: {
    question: "What is the primary benefit of assigning a 'Role' to an AI?",
    options: [
      "It reduces the response time of the model",
      "It assigns a persona (e.g. scientist, tutor) to focus tone and domain expertise",
      "It encrypts the communication logs"
    ],
    correctIndex: 1,
    explain: "Correct! Roles help prime the LLM's attention toward a specific persona and field of knowledge."
  },
  instructions: {
    question: "Which of the following is a structured constraint instruction?",
    options: [
      "Write something nice about science.",
      "Respond in exactly 3 bullet points, using no emojis.",
      "Can you help me answer this homework?"
    ],
    correctIndex: 1,
    explain: "Spot on! Structured instructions define exact rules, formats, and boundaries for the AI."
  },
  variables: {
    question: "How do we write placeholders inside AIQuest prompt templates?",
    options: [
      "Using dollar signs, like $my_variable",
      "Using curly braces, like {my_variable}",
      "Using angle brackets, like <my_variable>"
    ],
    correctIndex: 1,
    explain: "Correct! Curly braces {topic} tell the compiler to dynamically swap the placeholder with input text."
  },
  context: {
    question: "Why is a 'Context' block crucial when prompting an AI model?",
    options: [
      "To compress the input tokens to save money",
      "To supply direct facts/documents so the AI answers from data instead of guessing",
      "To translate the user's message automatically"
    ],
    correctIndex: 1,
    explain: "Awesome! Providing true context anchors the AI's response in reality and mitigates fake answers."
  },
  embeddings: {
    question: "What are 'Embeddings' in semantic search?",
    options: [
      "Hidden database links between random web pages",
      "Representing the meaning of text as coordinates in a multi-dimensional map",
      "Formatting text into italicized blocks"
    ],
    correctIndex: 1,
    explain: "Excellent! Embeddings translate meanings into math coordinates. Similar ideas land close to each other."
  },
  similarity: {
    question: "How does a Similarity Search find matching notes?",
    options: [
      "By looking at the exact spelling of words in the query",
      "By measuring how close their meaning coordinates (embeddings) are to the question",
      "By sorting database entries alphabetically"
    ],
    correctIndex: 1,
    explain: "Yes! Similarity searches pull information based on semantic closeness, not just exact word matching."
  },
  chunking: {
    question: "Why do we 'chunk' large textbooks in RAG?",
    options: [
      "To split them into small, bite-sized cards so the LLM gets only the relevant parts",
      "To hide private data from the server logs",
      "To translate the file into binary code"
    ],
    correctIndex: 0,
    explain: "Perfect! Chunking divides large files into manageable pieces so the AI doesn't get overloaded with irrelevant text."
  },
  retrieval: {
    question: "What does 'Retrieval' mean in a RAG pipeline?",
    options: [
      "Generating new text based on standard chat history",
      "Fetching the most relevant facts/notes from a library before the LLM generates an answer",
      "Deleting empty project graphs on the server"
    ],
    correctIndex: 1,
    explain: "Correct! Retrieval fetches context cards from the database that align with the user's prompt."
  },
  hallucination: {
    question: "What is an AI 'Hallucination'?",
    options: [
      "When the server connection drops and displays a spinning wheel",
      "When the AI confidently invents false facts because it lacked real context facts",
      "When the AI responds using only visual emojis"
    ],
    correctIndex: 1,
    explain: "Precisely! Without facts (context), models fill in the blanks using probabilities, producing hallucinations."
  },
  tools: {
    question: "What is an external 'Tool' in agentic AI?",
    options: [
      "A UI setting to change the canvas background colors",
      "An external script (like a calculator or weather API) that the AI can call",
      "A keyboard shortcut in the workspace editor"
    ],
    correctIndex: 1,
    explain: "Correct! Tools give the AI abilities outside its language brain, like calculating math or querying real-time info."
  },
  'function-calling': {
    question: "What does the AI do during 'Function Calling'?",
    options: [
      "It writes code directly in JavaScript and runs it in the browser",
      "It selects a tool and fills in the required input arguments like weather(city='Berlin')",
      "It calls a human technician for help"
    ],
    correctIndex: 1,
    explain: "Yes! The LLM outputs a structured request detailing which function/tool to run and with what inputs."
  },
  agents: {
    question: "What defines an AI 'Agent'?",
    options: [
      "An automated bot that sends promotional emails",
      "An LLM loop that plans, selects tools, acts, and observes to achieve a target",
      "A database model that stores login credentials"
    ],
    correctIndex: 1,
    explain: "Fantastic! Agents execute cycles (like ReAct) to dynamically complete complex multistep objectives."
  },
  planning: {
    question: "What is the 'Planning' step of an agentic workflow?",
    options: [
      "Creating mock files inside local storage",
      "Decomposing a high-level goal into a sequence of actionable steps before acting",
      "Running a compiler check on the visual nodes"
    ],
    correctIndex: 1,
    explain: "Spot on! Planning allows an agent to break down a huge quest into sub-tasks to execute in order."
  }
};

export default function LearnTab({ isDark, isAdmin, userCoins, onUpdateCoins, completedQuests }: LearnTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'prompting' | 'rag' | 'agents'>('all');
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  
  // Solved quizzes list
  const [solvedQuizzes, setSolvedQuizzes] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);

  // Load solved quizzes
  useEffect(() => {
    const loaded = JSON.parse(localStorage.getItem('aiquest_solved_quizzes') || '[]');
    setSolvedQuizzes(loaded);
  }, []);

  const selectConcept = (id: string) => {
    setSelectedConceptId(id);
    setSelectedAnswer(null);
    setQuizFeedback(null);
  };

  const submitAnswer = (id: string, correctIndex: number) => {
    if (selectedAnswer === null) return;
    
    const quiz = QUIZZES[id];
    if (!quiz) return;

    if (selectedAnswer === correctIndex) {
      setQuizFeedback({ isCorrect: true, text: quiz.explain });
      if (!solvedQuizzes.includes(id)) {
        const updated = [...solvedQuizzes, id];
        setSolvedQuizzes(updated);
        localStorage.setItem('aiquest_solved_quizzes', JSON.stringify(updated));
        
        // Reward student
        onUpdateCoins(userCoins + 5);
      }
    } else {
      setQuizFeedback({ isCorrect: false, text: "Incorrect, try again! Re-read the card definition and example." });
    }
  };

  // Check if a concept is unlocked based on world completions
  const isConceptUnlocked = (id: string) => {
    if (isAdmin) return true;
    // Prompting concepts
    if (['prompts', 'roles', 'instructions', 'variables', 'context'].includes(id)) {
      return true; // Always unlocked (World 1 & 2)
    }
    // RAG / Embeddings concepts (Unlock after World 2 completes)
    if (['embeddings', 'similarity', 'chunking', 'retrieval', 'hallucination'].includes(id)) {
      return completedQuests.includes('w2-m3') || completedQuests.includes('w3-m1') || completedQuests.includes('w3-m2') || completedQuests.includes('w3-m3');
    }
    // Agentic concepts (Unlock after World 3 completes)
    if (['tools', 'function-calling', 'agents', 'planning'].includes(id)) {
      return completedQuests.includes('w3-m3') || completedQuests.includes('w4-m1') || completedQuests.includes('w4-m2') || completedQuests.includes('w4-m3');
    }
    return true;
  };

  const getCategory = (id: string): 'prompting' | 'rag' | 'agents' => {
    if (['prompts', 'roles', 'instructions', 'variables', 'context'].includes(id)) return 'prompting';
    if (['embeddings', 'similarity', 'chunking', 'retrieval', 'hallucination'].includes(id)) return 'rag';
    return 'agents';
  };

  const filteredConcepts = Object.values(conceptCards).filter(c => {
    const cat = getCategory(c.id);
    if (selectedCategory === 'all') return true;
    return cat === selectedCategory;
  });

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      
      {/* Filters Header */}
      <div className="flex items-center justify-between pb-3 shrink-0 border-b border-white/5">
        <div>
          <h3 className={`font-headline text-sm font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
            📖 CONCEPT CODEX
          </h3>
          <p className={`font-mono text-[10px] uppercase mt-0.5 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            Master the spells of AI engineering
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-white/5">
          {(['all', 'prompting', 'rag', 'agents'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 font-headline text-[9.5px] font-black uppercase rounded-lg transition-all ${
                selectedCategory === cat
                  ? 'bg-primary text-white shadow-[0_0_10px_rgba(99,102,241,0.45)]'
                  : 'text-text-secondary hover:text-white hover:bg-white/5'
              }`}
            >
              {cat === 'rag' ? 'RAG / Data' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main split display */}
      <div className="flex-grow flex gap-5 mt-4 min-h-0 overflow-hidden">
        
        {/* Left Side: Cards Grid */}
        <div className="w-1/2 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-h-0 h-full">
          {filteredConcepts.map((concept) => {
            const unlocked = isConceptUnlocked(concept.id);
            const isSolved = solvedQuizzes.includes(concept.id);
            const isSelected = selectedConceptId === concept.id;

            return (
              <div
                key={concept.id}
                onClick={() => unlocked && selectConcept(concept.id)}
                className={`border p-4.5 rounded-2xl flex flex-col justify-between transition-all relative overflow-hidden select-none ${
                  !unlocked
                    ? 'opacity-40 bg-black/10 border-white/5 cursor-not-allowed'
                    : isSelected
                      ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(99,102,241,0.25)] scale-[0.98] cursor-pointer'
                      : isDark
                        ? 'bg-dark-surface/80 border-white/5 hover:border-primary/45 hover:shadow-[0_0_12px_rgba(99,102,241,0.15)] cursor-pointer'
                        : 'bg-white border-[#e0e7ff] shadow hover:border-primary/45 hover:shadow-md cursor-pointer'
                }`}
              >
                {/* Corner Glow Tick */}
                {unlocked && isSolved && (
                  <div className="absolute top-2 right-2 text-success text-[10px] font-bold bg-success/10 border border-success/30 px-1.5 py-0.5 rounded-md font-mono">
                    ✓ MASTERED
                  </div>
                )}
                
                {/* Unlocked status */}
                {!unlocked && (
                  <div className="absolute top-2 right-2 text-gray-500 text-[10px] font-bold font-mono">
                    🔒 LOCKED
                  </div>
                )}

                <div>
                  <div className={`font-mono text-[8px] tracking-widest uppercase ${
                    getCategory(concept.id) === 'prompting' ? 'text-amber-400' : getCategory(concept.id) === 'rag' ? 'text-cyber-cyan' : 'text-hot-pink'
                  }`}>
                    // {getCategory(concept.id)}
                  </div>
                  <h4 className={`font-headline text-[13px] font-black uppercase mt-1 ${isDark ? 'text-white' : 'text-black'}`}>
                    {concept.title}
                  </h4>
                  <p className={`font-body text-xs mt-2 leading-relaxed line-clamp-2 ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>
                    {concept.definition}
                  </p>
                </div>

                {unlocked && (
                  <div className="mt-3.5 pt-2.5 border-t border-white/5 flex items-center justify-between font-mono text-[9px] text-[#6366F1] dark:text-cyber-cyan font-bold">
                    <span>EXPLORE SPELL →</span>
                    {!isSolved && <span className="text-yellow-500 bg-yellow-500/10 px-1 rounded">+5 Coins</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Side: Detail & Quiz Board */}
        <div className="w-1/2 h-full">
          <AnimatePresence mode="wait">
            {selectedConceptId ? (
              (() => {
                const concept = conceptCards[selectedConceptId];
                const quiz = QUIZZES[selectedConceptId];
                const isSolved = solvedQuizzes.includes(selectedConceptId);

                return (
                  <motion.div
                    key={selectedConceptId}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className={`h-full p-5 border rounded-2xl flex flex-col justify-between overflow-y-auto game-card ${
                      isDark ? 'bg-[#0b101c]/90 border-white/5 shadow-2xl' : 'bg-white border-[#e0e7ff] shadow-xl'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Spell Details */}
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] text-primary uppercase font-bold">// SPELL REFERENCE</span>
                          {isSolved && (
                            <span className="font-mono text-[9px] text-success bg-success/10 border border-success/30 px-2 py-0.5 rounded-lg font-black">
                              ✓ SOLVED (+5 COINS CLAIMED)
                            </span>
                          )}
                        </div>
                        <h2 className={`font-headline text-lg font-black uppercase mt-1 ${isDark ? 'text-white' : 'text-black'}`}>
                          {concept.title}
                        </h2>
                      </div>

                      {/* Explanation card */}
                      <div className={`p-4 rounded-xl border ${isDark ? 'bg-black/30 border-white/5' : 'bg-slate-100/50 border-slate-200'}`}>
                        <h4 className="font-mono text-[9px] uppercase text-text-secondary tracking-wider font-bold">DEFINITION</h4>
                        <p className={`font-body text-xs mt-1 leading-relaxed ${isDark ? 'text-text-primary' : 'text-slate-700'}`}>
                          {concept.definition}
                        </p>
                      </div>

                      {/* Example card */}
                      <div className={`p-4 rounded-xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-[#e0e7ff]/10 border-indigo-100'}`}>
                        <h4 className="font-mono text-[9px] uppercase text-text-secondary tracking-wider font-bold">EXAMPLE SCENARIO</h4>
                        <pre className={`font-mono text-xs mt-1.5 p-2 bg-black/40 rounded-lg text-cyber-cyan border border-white/5 overflow-x-auto whitespace-pre-wrap`}>
                          {concept.example}
                        </pre>
                      </div>

                      {/* Interactive Quiz section */}
                      {quiz && (
                        <div className={`p-4 rounded-xl border transition-all ${
                          isSolved 
                            ? 'bg-success/5 border-success/20' 
                            : (isDark ? 'bg-black/50 border-primary/20' : 'bg-slate-100/60 border-[#e0e7ff]')
                        }`}>
                          <h4 className="font-headline text-[9.5px] font-black uppercase text-yellow-500 tracking-wider flex items-center gap-1.5">
                            ⚡ CONCEPT TEST {!isSolved && <span className="animate-pulse text-xs">🎁</span>}
                          </h4>
                          
                          <p className={`font-body text-xs font-bold mt-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>
                            {quiz.question}
                          </p>

                          <div className="space-y-2 mt-3.5">
                            {quiz.options.map((opt, i) => (
                              <button
                                key={i}
                                disabled={isSolved}
                                onClick={() => { setSelectedAnswer(i); setQuizFeedback(null); }}
                                className={`w-full text-left p-3 rounded-lg border font-body text-xs transition-all flex items-start gap-2.5 ${
                                  selectedAnswer === i
                                    ? 'bg-primary/20 border-primary text-primary'
                                    : isDark
                                      ? 'bg-black/30 border-white/5 text-text-secondary hover:border-white/20'
                                      : 'bg-white border-[#e2e8f0] text-slate-700 hover:border-slate-350 shadow-sm'
                                }`}
                              >
                                <span className={`w-4 h-4 rounded-full border flex items-center justify-center font-mono text-[9px] mt-0.5 shrink-0 ${
                                  selectedAnswer === i ? 'bg-primary border-primary text-white font-bold' : 'border-gray-500'
                                }`}>
                                  {String.fromCharCode(65 + i)}
                                </span>
                                <span>{opt}</span>
                              </button>
                            ))}
                          </div>

                          {/* Submit Action */}
                          {!isSolved && (
                            <button
                              onClick={() => submitAnswer(concept.id, quiz.correctIndex)}
                              disabled={selectedAnswer === null}
                              className={`w-full mt-4 py-2 font-headline text-[10px] font-black uppercase rounded-lg border tracking-wider transition-all ${
                                selectedAnswer !== null
                                  ? 'bg-gradient-to-r from-primary to-[#4f46e5] border-[#818cf8] text-white hover:shadow-[0_0_12px_rgba(99,102,241,0.5)]'
                                  : 'bg-black/20 border-white/5 text-gray-500 cursor-not-allowed'
                              }`}
                            >
                              SUBMIT ANSWER
                            </button>
                          )}

                          {/* Feedback text */}
                          {quizFeedback && (
                            <div className={`mt-3 p-3 rounded-lg border text-xs font-mono leading-relaxed ${
                              quizFeedback.isCorrect
                                ? 'bg-success/15 border-success/35 text-success'
                                : 'bg-error/15 border-error/35 text-error animate-shake'
                            }`}>
                              {quizFeedback.isCorrect ? '✅ ' : '❌ '} {quizFeedback.text}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })()
            ) : (
              <div className={`h-full border rounded-2xl flex flex-col items-center justify-center text-center p-6 select-none ${
                isDark ? 'bg-[#0b101c]/40 border-white/5' : 'bg-slate-100/30 border-slate-200'
              }`}>
                <span className="text-4xl mb-3">🔮</span>
                <h4 className="font-headline text-xs font-black uppercase text-text-secondary tracking-widest">[ SPELL BOOK IDLE ]</h4>
                <p className="font-mono text-[9.5px] text-text-secondary uppercase mt-2.5 max-w-xs leading-relaxed">
                  Select an unlocked concept card from the left panel to inspect its definition, example scenario, and clear the concept test challenge!
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
