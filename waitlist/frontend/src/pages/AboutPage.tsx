import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Rocket, Sparkles, Shield, Brain, Users, Trophy } from 'lucide-react';
import { asset } from '../lib/asset';

const WORLDS = [
  {
    img: 'world-prompt-village.png',
    title: 'Prompt Village',
    desc: 'Craft your first prompts, roles, and variables. Meet your companion bot.',
  },
  {
    img: 'world-logic-forest.png',
    title: 'Logic Forest',
    desc: 'Chain prompts into conversations and teach bots a personality.',
  },
  {
    img: 'world-code-canyon.png',
    title: 'Code Canyon',
    desc: 'Wire up tools, APIs, and function calling for real actions.',
  },
  {
    img: 'world-agent-city.png',
    title: 'Agent City',
    desc: 'Build planners and agents that break goals into tasks.',
  },
  {
    img: 'world-model-mountain.png',
    title: 'Model Mountain',
    desc: 'Explore embeddings, memory, and your first RAG apps.',
  },
  {
    img: 'world-ai-galaxy.png',
    title: 'AI Galaxy',
    desc: 'Orchestrate multi-agent systems and ship a capstone.',
  },
];

const BENEFITS = [
  { icon: Brain, title: 'Think like a builder', desc: 'Kids learn to decompose problems and design AI systems, not just use them.' },
  { icon: Shield, title: 'Safe by design', desc: 'Age-appropriate, parent-aware, and free of the open web’s rough edges.' },
  { icon: Users, title: 'Learn with others', desc: 'Leaderboards, quests, and a community of young AI explorers.' },
  { icon: Trophy, title: 'Real, shippable AI', desc: 'Everything they build actually runs on real LLMs — no toy simulations.' },
];

const TIERS = [
  { img: 'badge_explorer.png', name: 'AI Explorer' },
  { img: 'badge_bronze.png', name: 'Bronze' },
  { img: 'badge_silver.png', name: 'Silver' },
  { img: 'badge_gold.png', name: 'Gold' },
  { img: 'badge_platinum.png', name: 'Platinum' },
  { img: 'badge_diamond.png', name: 'Diamond' },
  { img: 'badge_cosmic.png', name: 'Cosmic' },
];

const ELLIE = [
  { img: 'guider pose 1-simple first.png', name: 'Explorer Guide' },
  { img: 'pose-wave.png', name: 'Friendly Wave' },
  { img: 'guider pose 3-thinking.png', name: 'Analyzing Data' },
  { img: 'guider pose 2-telling.png', name: 'Sharing Tips' },
  { img: 'guider pose 4-showing.png', name: 'Showing Pathways' },
  { img: 'pose-cheer.png', name: 'Celebration!' },
];

export default function AboutPage() {
  return (
    <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-12">
      {/* Hero */}
      <section className="text-center max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 border-[#3c2f1f] bg-[#e8d0a7] text-[#3c2f1f] text-xs font-mono uppercase tracking-widest font-bold shadow-sm mb-5"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#563c6d]" /> What is AIQuest?
        </motion.div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-extrabold leading-tight text-[#2b1e0a]">
          The{' '}
          <span className="text-[#563c6d]">
            Scratch + Roblox Studio
          </span>{' '}
          for AI.
        </h1>
        <p className="mt-5 text-[#4a3a25] text-lg sm:text-xl font-medium leading-relaxed">
          AIQuest is a gamified, project-based platform where kids and teens (ages 10–17) visually
          architect and deploy real AI — from custom-prompt chatbots to multi-agent systems and
          RAG applications. No lectures. No static quizzes. Just building.
        </p>
      </section>

      {/* Worlds */}
      <section className="mt-20">
        <h2 className="font-serif font-extrabold text-3xl sm:text-4xl text-[#2b1e0a] text-center mb-10">Six worlds to explore</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {WORLDS.map((w, i) => (
            <motion.div
              key={w.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="game-card p-6 text-center"
            >
              <img
                src={asset(`2dassets/${w.img}`)}
                alt={w.title}
                className="w-20 h-20 mx-auto object-contain"
              />
              <h3 className="mt-4 font-serif font-bold text-lg text-[#2b1e0a]">{w.title}</h3>
              <p className="mt-2 text-sm text-[#5a4835] font-medium leading-relaxed">{w.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="mt-20">
        <h2 className="font-serif font-extrabold text-3xl sm:text-4xl text-[#2b1e0a] text-center mb-10">Why families & schools love it</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BENEFITS.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="game-card p-6"
            >
              <div className="w-12 h-12 rounded-lg bg-[#563c6d] grid place-items-center text-[#fffde6] mb-4 shadow-md">
                <b.icon className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-lg text-[#2b1e0a]">{b.title}</h3>
              <p className="mt-2 text-sm text-[#5a4835] font-medium leading-relaxed">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Meet Ellie */}
      <section className="mt-20">
        <h2 className="font-serif font-extrabold text-3xl sm:text-4xl text-[#2b1e0a] text-center mb-2">Meet Ellie, your guide</h2>
        <p className="text-center text-[#4a3a25] mb-10 font-medium">
          Ellie accompanies students through their learning journey, offering visual prompts and help guides.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {ELLIE.map((p, i) => (
            <motion.div
              key={p.img}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              className="parchment-world-card p-4 text-center"
            >
              <img
                src={asset(`guider/${p.img}`)}
                alt={p.name}
                className="w-20 h-20 mx-auto object-contain floaty-delayed"
              />
              <p className="mt-3 text-xs font-serif font-bold text-[#3c2f1f]">{p.name}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Levels & Badges */}
      <section className="mt-20">
        <h2 className="font-serif font-extrabold text-3xl sm:text-4xl text-[#2b1e0a] text-center mb-2">Levels & badges</h2>
        <p className="text-center text-[#4a3a25] mb-10 max-w-xl mx-auto font-medium">
          Progress through seven tiers as you build. Every quest earns XP, coins, and a new badge.
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {TIERS.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              className="parchment-world-card p-4 text-center"
            >
              <img
                src={asset(`2dassets/${t.img}`)}
                alt={t.name}
                className="w-14 h-14 mx-auto object-contain"
              />
              <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[#3c2f1f] font-serif">{t.name}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mt-20 text-center">
        <div className="parchment-form-card p-8 max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold text-[#2b1e0a]">Ready to be first through the portal?</h2>
          <p className="mt-2 text-[#4a3a25] font-semibold">Join the waitlist and lock in your priority spot.</p>
          <Link
            to="/#signup-form"
            className="scroll-banner-btn inline-block mt-6 px-8 py-3.5 text-sm sm:text-base tracking-widest uppercase font-bold relative"
          >
            <div className="scroll-roller-left"></div>
            <span>Secure Your Spot ⬇</span>
            <div className="scroll-roller-right"></div>
          </Link>
        </div>
      </section>
    </main>
  );
}
