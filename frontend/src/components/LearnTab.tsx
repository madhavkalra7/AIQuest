import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { conceptCards } from '../data/curriculum';
import { BookOpen, Search, ArrowUpRight, Check, LockKeyhole, Coins, ChevronRight, MessageSquare, UserRound, ListChecks, Braces, FileText, Network, ScanSearch, Layers, Database, ShieldAlert, Wrench, Code2, Bot, Route } from 'lucide-react';
import './LearnTab.css';
const CONCEPT_ICONS = { prompts: MessageSquare, roles: UserRound, instructions: ListChecks, variables: Braces, context: FileText, embeddings: Network, similarity: ScanSearch, chunking: Layers, retrieval: Database, hallucination: ShieldAlert, tools: Wrench, 'function-calling': Code2, agents: Bot, planning: Route };
const CATEGORY_NAMES = { all: 'All concepts', prompting: 'Prompting', rag: 'RAG & data', agents: 'Agents' };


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
  const [selectedConceptId, setSelectedConceptId] = useState<string>('prompts');
  
  const [searchQuery, setSearchQuery] = useState('');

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

  const allConcepts = Object.values(conceptCards);
  const masteredCount = allConcepts.filter(c => solvedQuizzes.includes(c.id)).length;
  const filteredConcepts = allConcepts.filter(c =>
    (selectedCategory === 'all' || getCategory(c.id) === selectedCategory) &&
    `${c.title} ${c.definition}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );
  const concept = conceptCards[selectedConceptId];
  const quiz = QUIZZES[selectedConceptId];
  const isSolved = solvedQuizzes.includes(selectedConceptId);
  const category = getCategory(selectedConceptId);
  const ConceptIcon = CONCEPT_ICONS[selectedConceptId as keyof typeof CONCEPT_ICONS] || BookOpen;
  const nextConcept = filteredConcepts.find((c, i) => i > filteredConcepts.findIndex(c => c.id === selectedConceptId) && isConceptUnlocked(c.id));

  return (
    <div className={`learn-codex ${isDark ? 'learn-codex--dark' : 'learn-codex--light'}`}>
      <header className="learn-heading">
        <div className="learn-heading-copy">
          <div className="learn-book-icon"><BookOpen size={25} /></div>
          <div><span className="learn-eyebrow">CONCEPT CODEX</span><h2>Your AI field guide</h2><p>Discover the ideas behind every quest. Learn it, then try it.</p></div>
        </div>
        <div className="learn-progress" aria-label={`${masteredCount} of ${allConcepts.length} concepts mastered`}>
          <div><span><Check size={14} /> Concepts mastered</span><strong>{masteredCount}<small> / {allConcepts.length}</small></strong></div>
          <div className="learn-progress-track"><span style={{ width: `${masteredCount / allConcepts.length * 100}%` }} /></div>
        </div>
      </header>

      <div className="learn-filters" aria-label="Concept categories">
        {(['all', 'prompting', 'rag', 'agents'] as const).map(cat => (
          <button key={cat} aria-pressed={selectedCategory === cat} className={selectedCategory === cat ? 'is-active' : ''} onClick={() => {
            setSelectedCategory(cat);
            const first = allConcepts.find(c => (cat === 'all' || getCategory(c.id) === cat) && isConceptUnlocked(c.id));
            if (first && cat !== 'all' && getCategory(selectedConceptId) !== cat) selectConcept(first.id);
          }}>{CATEGORY_NAMES[cat]}<span>{allConcepts.filter(c => cat === 'all' || getCategory(c.id) === cat).length}</span></button>
        ))}
      </div>

      <div className="learn-layout">
        <aside className="learn-library" aria-label="Concept library">
          <label className="learn-search"><Search size={17} /><input type="search" aria-label="Search concepts" placeholder="Find a concept…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /><span>{filteredConcepts.length}</span></label>
          <div className="learn-card-grid">
            {filteredConcepts.map(c => {
              const cat = getCategory(c.id);
              const unlocked = isConceptUnlocked(c.id);
              const solved = solvedQuizzes.includes(c.id);
              const Icon = CONCEPT_ICONS[c.id as keyof typeof CONCEPT_ICONS] || BookOpen;
              return <button key={c.id} type="button" disabled={!unlocked} aria-pressed={selectedConceptId === c.id} className={`learn-concept-card category-${cat} ${selectedConceptId === c.id ? 'is-selected' : ''} ${!unlocked ? 'is-locked' : ''}`} onClick={() => selectConcept(c.id)}>
                <div className="learn-card-top"><span className="learn-concept-icon"><Icon size={19} /></span><span className="learn-card-category">{CATEGORY_NAMES[cat]}</span>{solved ? <Check size={16} className="learn-solved-icon" aria-label="Mastered" /> : !unlocked ? <LockKeyhole size={14} aria-label="Locked" /> : <ArrowUpRight size={16} className="learn-card-arrow" />}</div>
                <h3>{c.title}</h3><p>{c.definition}</p>
                <div className="learn-card-bottom">{!unlocked ? <span>Complete World {cat === 'rag' ? '2' : '3'} to unlock</span> : solved ? <span className="learn-mastered"><Check size={12} /> Mastered</span> : <><span>Read & practice</span><span className="learn-coin-reward"><Coins size={12} /> +5</span></>}</div>
              </button>;
            })}
            {filteredConcepts.length === 0 && <div className="learn-no-results"><Search size={28} /><h3>No concepts found</h3><p>Try another word or explore all concepts.</p><button onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}>Clear search</button></div>}
          </div>
          <div className="learn-library-hint"><BookOpen size={13} /><span>Choose a concept to start exploring</span></div>
        </aside>

        <section className={`learn-reader category-${category}`} aria-label="Concept details">
          <AnimatePresence mode="wait">
            <motion.div className="learn-reader-content" key={selectedConceptId} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <header className="learn-reader-heading">
                <div className="learn-reader-meta"><span>{CATEGORY_NAMES[category]} <span className="learn-meta-dot">/</span> Concept {String(allConcepts.findIndex(c => c.id === concept.id) + 1).padStart(2, '0')}</span>{isSolved && <span className="learn-mastered"><Check size={13} /> Mastered</span>}</div>
                <div className="learn-reader-title"><div><h2>{concept.title}</h2><p>A small idea. A new skill for your next quest.</p></div><span className="learn-reader-icon"><ConceptIcon size={34} strokeWidth={1.5} /></span></div>
              </header>
              <div className="learn-reader-body">
                <section className="learn-definition"><h3><BookOpen size={15} /> The idea</h3><p>{concept.definition}</p></section>
                <section className="learn-example"><h3><Code2 size={15} /> See it in action</h3><pre>{concept.example}</pre></section>
                {quiz && <section className={`learn-quiz ${isSolved ? 'is-complete' : ''}`}>
                  <div className="learn-quiz-heading"><h3><ListChecks size={16} /> Quick check</h3><span className={isSolved ? 'learn-mastered' : 'learn-coin-reward'}>{isSolved ? <><Check size={13} /> Reward earned</> : <><Coins size={13} /> Earn 5 coins</>}</span></div>
                  <p className="learn-question">{quiz.question}</p>
                  <div className="learn-answers" role="group" aria-label="Answer options">
                    {quiz.options.map((opt, i) => <button key={i} disabled={isSolved} aria-pressed={selectedAnswer === i || (isSolved && i === quiz.correctIndex)} className={`learn-answer ${selectedAnswer === i ? 'is-chosen' : ''} ${isSolved && i === quiz.correctIndex ? 'is-correct' : ''}`} onClick={() => { setSelectedAnswer(i); setQuizFeedback(null); }}><span className="learn-answer-letter">{isSolved && i === quiz.correctIndex ? <Check size={14} /> : String.fromCharCode(65 + i)}</span><span>{opt}</span></button>)}
                  </div>
                  {quizFeedback && <div role="status" className={`learn-feedback ${quizFeedback.isCorrect ? 'is-success' : 'is-error'}`}>{quizFeedback.isCorrect && <Check size={16} />}<span>{quizFeedback.text}</span></div>}
                  <div className="learn-quiz-actions">{!isSolved ? <><span>One correct answer. Give it a try!</span><button className="learn-submit" disabled={selectedAnswer === null} onClick={() => submitAnswer(concept.id, quiz.correctIndex)}>Check answer <ChevronRight size={15} /></button></> : <><span className="learn-mastered"><Check size={15} /> You’ve got this concept.</span>{nextConcept && <button className="learn-submit" onClick={() => selectConcept(nextConcept.id)}>Next concept <ChevronRight size={15} /></button>}</>}</div>
                </section>}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
