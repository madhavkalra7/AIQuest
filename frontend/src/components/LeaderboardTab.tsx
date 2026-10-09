import { API_URL } from '../utils/api';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Crown, Trophy, Users, Sparkles, Orbit, TrendingUp, Search } from 'lucide-react';
import RobotCompanion from './RobotCompanion';

interface LeaderboardUser {
  username: string;
  xp: number;
  level: string;
  avatar: string;
}

interface LeaderboardTabProps {
  isDark: boolean;
  currentUser: {
    username: string;
    xp: number;
    level: string;
    avatar: string;
  };
  getToken: () => Promise<string | null>;
  isGuest: boolean;
}

// High-fidelity mock AI players for Guest mode or offline fallback
const MOCK_LEADERBOARD: LeaderboardUser[] = [
  { username: "ByteKnight", xp: 450, level: "AI Master", avatar: "STEALTH-DRONE" },
  { username: "GlitchLord", xp: 395, level: "AI Architect", avatar: "GOLDEN-CHRONO" },
  { username: "SparkCompiler", xp: 320, level: "AI Architect", avatar: "QUANTUM-BOOSTER" },
  { username: "QuantumDreamer", xp: 280, level: "Agent Builder", avatar: "NEURAL-SHIELD" },
  { username: "CyberWizard", xp: 210, level: "Agent Builder", avatar: "CORE-BOT" },
  { username: "LogicMaster", xp: 195, level: "Agent Builder", avatar: "BOT-X11" },
  { username: "PromptSamurai", xp: 140, level: "Prompt Wizard", avatar: "CORE-BOT" },
  { username: "NeuralNoodle", xp: 95, level: "Prompt Wizard", avatar: "BOT-X11" },
  { username: "PixelPioneer", xp: 60, level: "AI Explorer", avatar: "BOT-X11" }
];

export default function LeaderboardTab({ isDark, currentUser, getToken, isGuest }: LeaderboardTabProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (isGuest) {
        // Load mock data combined with active guest profile
        const list = [...MOCK_LEADERBOARD, {
          username: currentUser.username || "GUEST_EXPLORER",
          xp: currentUser.xp,
          level: currentUser.level,
          avatar: currentUser.avatar
        }].sort((a, b) => b.xp - a.xp);
        setLeaderboard(list);
        setLoading(false);
        return;
      }

      try {
        const token = await getToken();
        const response = await fetch(`${API_URL}/api/auth/leaderboard`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        });
        if (response.ok) {
          const data = await response.json();
          let list = data.leaderboard || [];
          
          // Ensure current user is inside lists, or append if missing
          const exists = list.some((u: any) => u.username === currentUser.username);
          if (!exists) {
            list.push({
              username: currentUser.username,
              xp: currentUser.xp,
              level: currentUser.level,
              avatar: currentUser.avatar
            });
          }

          // Sort and set
          list.sort((a: any, b: any) => b.xp - a.xp);
          setLeaderboard(list);
        } else {
          throw new Error("Backend query failed");
        }
      } catch (err) {
        console.error("Failed to query live leaderboard, falling back:", err);
        // Fallback combined list
        const list = [...MOCK_LEADERBOARD, {
          username: currentUser.username,
          xp: currentUser.xp,
          level: currentUser.level,
          avatar: currentUser.avatar
        }].sort((a, b) => b.xp - a.xp);
        setLeaderboard(list);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [currentUser, isGuest, getToken]);

  const champion = leaderboard[0];
  const userRankIndex = leaderboard.findIndex(user => user.username === currentUser.username);
  const userRank = userRankIndex >= 0 ? userRankIndex + 1 : null;
  const rankedUser = leaderboard[userRankIndex] || currentUser;
  const nextUser = userRankIndex > 0 ? leaderboard[userRankIndex - 1] : null;
  const xpToPass = nextUser ? Math.max(1, nextUser.xp - rankedUser.xp + 1) : 0;
  const chaseProgress = nextUser ? Math.min(100, (rankedUser.xp / Math.max(1, nextUser.xp + 1)) * 100) : 100;
  const [search, setSearch] = useState('');
  const visibleExplorers = leaderboard
    .map((user, index) => ({ ...user, rank: index + 1 }))
    .filter(user => user.username.toLowerCase().includes(search.toLowerCase().trim()));
  const text = isDark ? 'text-white' : 'text-slate-900';
  const muted = isDark ? 'text-slate-400' : 'text-slate-600';
  const surface = isDark ? 'border-white/10 bg-[#111827]/70' : 'border-slate-200 bg-white/90';
  const formatXP = (xp: number) => xp.toLocaleString();

  if (loading) {
    return (
      <div role="status" className={`h-full flex flex-col items-center justify-center gap-4 ${muted}`}>
        <div className="w-9 h-9 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm">Loading the cosmic rankings...</p>
      </div>
    );
  }

  return (
    <div className={`h-full min-h-0 overflow-y-auto relative z-10 ${text}`}>
      <div className="max-w-7xl mx-auto space-y-6 pb-2">
        <header className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
              <img src="/2dassets/tab_leaderboard.png" alt="" className="h-10 w-10 object-contain" />
            </div>
            <div>
              <p className={`font-mono text-[10px] tracking-[0.22em] uppercase ${isDark ? 'text-cyan-400' : 'text-cyan-700'}`}>The explorer hall of fame</p>
              <h2 className={`font-headline text-2xl sm:text-3xl font-black mt-1 ${text}`}>Cosmic Arena<span className="text-primary">.</span></h2>
              <p className={`text-sm mt-1 ${muted}`}>Build, learn, and climb the stars.</p>
            </div>
          </div>
          <div className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs ${surface}`}>
            <Users size={14} className="text-cyan-500" />
            <span className="font-semibold">{leaderboard.length} {leaderboard.length === 1 ? 'explorer' : 'explorers'}</span>
            <span className={`ml-2 border-l pl-3 ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>{isGuest ? 'Guest preview' : 'Global rankings'}</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {champion && (
            <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
              className={`lg:col-span-2 relative isolate overflow-hidden rounded-3xl border p-6 sm:p-8 ${isDark ? 'border-amber-400/25 bg-gradient-to-br from-[#242035] via-[#171b30] to-[#101824]' : 'border-amber-300 bg-gradient-to-br from-amber-50 via-white to-indigo-50'}`}>
              <div aria-hidden="true" className="absolute -right-12 -top-16 h-72 w-72 rounded-full bg-primary/15 blur-3xl -z-10" />
              <div className="flex items-center gap-2 text-amber-500 text-[11px] font-bold tracking-[0.18em] uppercase"><Crown size={16} /> Arena champion</div>
              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${isDark ? 'border-amber-400/20 bg-amber-400/10 text-amber-300' : 'border-amber-300 bg-amber-100 text-amber-800'}`}><Trophy size={11} /> RANK #1</div>
                  <h3 className={`mt-3 font-headline text-xl sm:text-3xl font-black break-words ${text}`}>{champion.username}</h3>
                  <p className={`mt-1 text-sm ${muted}`}>{champion.level}{champion.username === currentUser.username && <span className="ml-2 text-primary font-semibold">· That's you!</span>}</p>
                  <div className="mt-5 flex items-baseline gap-2"><span className={`font-mono text-3xl sm:text-4xl font-bold tracking-tight ${text}`}>{formatXP(champion.xp)}</span><span className="text-amber-500 text-xs font-bold uppercase tracking-wider">Total XP</span></div>
                </div>
                <div className="relative shrink-0 flex h-28 w-28 sm:h-40 sm:w-40 items-center justify-center rounded-full border border-amber-400/25 bg-amber-400/5">
                  <div aria-hidden="true" className="absolute inset-3 rounded-full border border-amber-400/15" />
                  <RobotCompanion skin={champion.avatar} size={112} mood="happy" className="relative drop-shadow-[0_0_20px_rgba(99,102,241,0.3)] max-w-[85%] h-auto" />
                  <div className="absolute -bottom-2 rounded-full bg-amber-400 px-3 py-1.5 text-amber-950 text-xs font-black flex items-center gap-1"><Crown size={13} /> #1</div>
                </div>
              </div>
              <p className={`mt-6 pt-4 border-t text-xs flex items-center gap-2 ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-600'}`}><Sparkles size={14} className="text-amber-500 shrink-0" />{leaderboard.length === 1 ? 'The first star in the arena. Every quest adds to your story.' : 'Leading the way, one completed quest at a time.'}</p>
            </motion.section>
          )}

          <section className={`rounded-3xl border p-6 flex flex-col ${surface}`}>
            <div className="flex items-center justify-between gap-2"><h3 className={`text-sm font-bold ${text}`}>Your position</h3><span className="rounded-full bg-primary/10 p-2 text-primary"><Orbit size={18} /></span></div>
            <div className="flex items-end gap-3 mt-4"><span className="font-headline text-5xl font-black text-primary">#{userRank ?? '—'}</span><p className={`text-xs pb-2 ${muted}`}>of {leaderboard.length} {leaderboard.length === 1 ? 'explorer' : 'explorers'}</p></div>
            <div className={`grid grid-cols-2 gap-3 mt-5 py-4 border-y ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <div><p className={`text-[10px] uppercase tracking-wider ${muted}`}>Your experience</p><p className={`mt-1 font-mono text-lg font-bold ${text}`}>{formatXP(rankedUser.xp)} <span className="text-xs text-cyan-500">XP</span></p></div>
              <div><p className={`text-[10px] uppercase tracking-wider ${muted}`}>Current title</p><p className={`mt-1 text-sm font-semibold ${text}`}>{rankedUser.level}</p></div>
            </div>
            <div className="mt-5">
              <p className={`text-sm font-semibold flex items-center gap-2 ${text}`}><TrendingUp size={16} className="text-emerald-500 shrink-0" />{nextUser ? `${formatXP(xpToPass)} XP to climb a rank` : 'You’re leading the arena!'}</p>
              <div role="progressbar" aria-label={nextUser ? 'XP progress toward the next rank' : 'First place achieved'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(chaseProgress)} className={`h-1.5 rounded-full overflow-hidden mt-3 ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}><div className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-400" style={{ width: `${chaseProgress}%` }} /></div>
              <p className={`text-xs mt-2 leading-relaxed ${muted}`}>{nextUser ? `Next up: ${nextUser.username}. Complete quests to close the gap.` : 'Keep exploring new worlds to grow your XP.'}</p>
            </div>
          </section>
        </div>

        {leaderboard.length > 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {leaderboard.slice(1, 3).map((user, index) => (
              <div key={user.username} className={`rounded-2xl border p-4 flex items-center gap-4 ${surface}`}>
                <span className={`h-10 w-10 rounded-xl flex items-center justify-center font-mono text-lg font-bold shrink-0 ${index === 0 ? 'bg-slate-400/15 text-slate-400' : 'bg-orange-500/10 text-orange-500'}`}>#{index + 2}</span>
                <RobotCompanion skin={user.avatar} size={44} />
                <div className="min-w-0 flex-1"><p className={`truncate text-sm font-bold ${text}`}>{user.username}</p><p className={`text-xs ${muted}`}>{user.level}</p></div>
                <span className={`font-mono text-sm font-bold shrink-0 ${text}`}>{formatXP(user.xp)} <span className={`text-[10px] ${muted}`}>XP</span></span>
              </div>
            ))}
          </div>
        )}

        <section className={`overflow-hidden rounded-3xl border ${surface}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-6 py-5">
            <div><h3 className={`text-base font-bold ${text}`}>Explorer rankings</h3><p className={`mt-1 text-xs ${muted}`}>Every quest counts. Every explorer belongs.</p></div>
            <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 w-full sm:w-60 focus-within:ring-2 focus-within:ring-primary/50 ${isDark ? 'border-white/10 bg-black/20' : 'border-slate-200 bg-slate-50'}`}>
              <Search size={15} className={`shrink-0 ${muted}`} />
              <input type="search" aria-label="Search explorers" placeholder="Find an explorer..." value={search} onChange={event => setSearch(event.target.value)} className={`w-full min-w-0 bg-transparent outline-none text-xs placeholder:text-slate-500 ${text}`} />
            </label>
          </div>
          <table className="w-full text-left border-collapse">
            <thead className={`border-y ${isDark ? 'border-white/5 bg-black/20 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500'}`}><tr className="text-[10px] uppercase tracking-wider"><th scope="col" className="py-3 pl-4 sm:pl-6 pr-3 font-medium w-16 sm:w-24">Rank</th><th scope="col" className="py-3 font-medium">Explorer</th><th scope="col" className="py-3 font-medium hidden sm:table-cell">Title</th><th scope="col" className="py-3 pr-4 sm:pr-6 text-right font-medium">Total XP</th></tr></thead>
            <tbody>
              {visibleExplorers.map(user => {
                const isMe = user.username === currentUser.username;
                return (
                  <tr key={user.username} className={`border-b last:border-b-0 transition-colors ${isDark ? 'border-white/5' : 'border-slate-100'} ${isMe ? 'bg-primary/10' : isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>
                    <td className="py-4 pl-4 sm:pl-6 pr-3"><span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-mono text-xs font-bold ${user.rank === 1 ? 'bg-amber-400/10 text-amber-500' : muted}`}>{user.rank === 1 ? <Crown size={16} aria-label="Rank 1" /> : `#${user.rank}`}</span></td>
                    <td className="py-4 pr-2"><div className="flex items-center gap-3"><div className={`hidden min-[400px]:flex shrink-0 h-10 w-10 rounded-xl items-center justify-center ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}><RobotCompanion skin={user.avatar} size={36} /></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`text-xs sm:text-sm font-bold break-all ${isMe ? isDark ? 'text-indigo-300' : 'text-indigo-700' : text}`}>{user.username}</span>{isMe && <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isDark ? 'bg-primary/25 text-indigo-300' : 'bg-indigo-100 text-indigo-700'}`}>YOU</span>}</div><p className={`sm:hidden text-[10px] mt-1 ${muted}`}>{user.level}</p></div></div></td>
                    <td className={`hidden sm:table-cell py-4 text-xs ${muted}`}>{user.level}</td>
                    <td className={`py-4 pr-4 sm:pr-6 text-right whitespace-nowrap font-mono text-xs sm:text-sm font-bold ${text}`}>{formatXP(user.xp)} <span className={`text-[10px] font-normal ${muted}`}>XP</span></td>
                  </tr>
                );
              })}
              {visibleExplorers.length === 0 && <tr><td colSpan={4} className={`py-10 px-6 text-center text-sm ${muted}`}>No explorers match “{search}”. Try another name.</td></tr>}
            </tbody>
          </table>
          {leaderboard.length === 1 && !search && <div className={`px-6 py-5 flex items-center gap-3 border-t ${isDark ? 'border-white/5 bg-primary/5' : 'border-slate-100 bg-indigo-50/50'}`}><Sparkles size={20} className="text-primary shrink-0" /><div><p className={`text-sm font-semibold ${text}`}>A new arena. A first champion.</p><p className={`text-xs mt-1 ${muted}`}>More explorers will appear here as they join AIQuest. Keep your head start!</p></div></div>}
        </section>
        <p className={`text-center text-[11px] flex items-center justify-center gap-2 ${muted}`}><Orbit size={13} /> Rankings are ordered by total earned XP.</p>
      </div>
    </div>
  );
}
