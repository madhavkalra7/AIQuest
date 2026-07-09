import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Rocket, ChevronDown, Shield } from 'lucide-react';

const FAQS = [
  {
    q: 'What is AIQuest?',
    a: 'AIQuest is a gamified learning platform where kids and teens (ages 10–17) visually build real AI systems — chatbots, agents, and retrieval-augmented apps — instead of just watching videos or taking quizzes.',
  },
  {
    q: 'Who is it for?',
    a: 'Young learners aged 10–17, plus the parents and educators who support them. No coding experience is required to start — the visual builder does the heavy lifting.',
  },
  {
    q: 'Is it safe for kids?',
    a: 'Yes. AIQuest is age-appropriate and parent-aware, with a guided environment free of the open web’s rough edges. For younger explorers we recommend a parent or guardian’s email at signup.',
  },
  {
    q: 'What will my child actually build?',
    a: 'Everything runs on real LLMs. They’ll progress from prompt writing, to chatbots, to tool-using agents, to multi-agent systems and RAG — earning XP, coins, and badges along the way.',
  },
  {
    q: 'When does it launch?',
    a: 'We’re onboarding waitlist members in waves. Join now to lock in your spot and get your launch invite before anyone else.',
  },
  {
    q: 'Will I get spammed?',
    a: 'Never. We send one confirmation email and one launch email. That’s it.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="game-card overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
      >
        <span className="font-serif font-bold text-base sm:text-lg text-[#2b1e0a]">{q}</span>
        <ChevronDown
          className={`w-5 h-5 text-[#563c6d] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 text-sm sm:text-base text-[#4a3a25] font-medium leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FaqPage() {
  return (
    <main className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8 pt-12 pb-12">
      <div className="text-center">
        <h1 className="text-4xl sm:text-5xl font-serif font-extrabold text-[#2b1e0a]">
          Frequently asked <span className="text-[#563c6d]">questions</span>
        </h1>
        <p className="mt-4 text-[#4a3a25] font-semibold text-base sm:text-lg">
          Everything you need to know before joining the AIQuest waitlist.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {FAQS.map((f) => (
          <FaqItem key={f.q} {...f} />
        ))}
      </div>

      <div className="game-card mt-10 p-6 flex items-start gap-4">
        <div className="w-12 h-12 rounded-lg bg-[#563c6d] grid place-items-center text-[#fffde6] shrink-0 shadow-md">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-serif font-bold text-lg text-[#2b1e0a]">For parents & educators</h3>
          <p className="mt-1.5 text-sm sm:text-base text-[#5a4835] font-medium leading-relaxed">
            AIQuest is built to be trusted in homes and classrooms. If you'd like a school or cohort
            onboarding, just note it when you join — we'll reach out.
          </p>
        </div>
      </div>

      <div className="text-center mt-12">
        <Link
          to="/#signup-form"
          className="scroll-banner-btn inline-block px-8 py-3.5 text-sm sm:text-base tracking-widest uppercase font-bold relative"
        >
          <div className="scroll-roller-left"></div>
          <span>Secure Your Spot ⬇</span>
          <div className="scroll-roller-right"></div>
        </Link>
      </div>
    </main>
  );
}
