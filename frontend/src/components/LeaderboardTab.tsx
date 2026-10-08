import { API_URL } from '../utils/api';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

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

  // Find active user's rank
  const userRankIndex = leaderboard.findIndex(u => u.username === currentUser.username);
  const userRank = userRankIndex !== -1 ? userRankIndex + 1 : '-';
  const nextUser = userRankIndex > 0 ? leaderboard[userRankIndex - 1] : null;
  const xpDifference = nextUser ? nextUser.xp - currentUser.xp : 0;

  // Split top 3 from the rest
  const topThree = leaderboard.slice(0, 3);
  const remainingList = leaderboard.slice(3);

  // Helper to align top 3 podium order visually (2nd, 1st, 3rd)
  const podiumOrder = [
    topThree[1], // 2nd place
    topThree[0], // 1st place
    topThree[2]  // 3rd place
  ].filter(Boolean);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center font-mono text-[10px] text-text-secondary uppercase tracking-wider">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
        Calibrating Ranking Coordinates...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/5 shrink-0 flex items-center justify-between">
        <div>
          <h3 className={`font-headline text-sm font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
            🏆 COSMIC ARENA
          </h3>
          <p className={`font-mono text-[10px] uppercase mt-0.5 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            Global explorer rankings and honor rolls
          </p>
        </div>
        <div className="font-mono text-[9px] font-bold text-text-secondary uppercase">
          ⚔️ ACTIVE EXPLORERS: {leaderboard.length}
        </div>
      </div>

      {/* Podium & Rankings Container */}
      <div className="flex-grow flex flex-col mt-4 min-h-0 overflow-y-auto space-y-5 pr-1">
        
        {/* Top 3 Podium Cards */}
        {topThree.length > 0 && (
          <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-2xl mx-auto w-full pt-4 shrink-0">
            {podiumOrder.map((user) => {
              const rank = leaderboard.findIndex(u => u.username === user.username) + 1;
              const isHero = rank === 1;
              
              return (
                <motion.div
                  key={user.username}
                  whileHover={{ y: -4 }}
                  className={`flex flex-col items-center justify-end rounded-2xl border p-3.5 relative overflow-hidden transition-all text-center ${
                    isHero
                      ? (isDark ? 'bg-gradient-to-t from-primary/25 via-yellow-500/10 to-yellow-500/5 border-yellow-500/40 shadow-[0_0_22px_rgba(245,158,11,0.2)] h-44' : 'bg-yellow-500/10 border-yellow-400 shadow-lg h-44')
                      : (isDark ? 'bg-[#121b2d]/90 border-white/5 h-38' : 'bg-slate-100/80 border-slate-200 shadow h-38')
                  }`}
                >
                  {/* Rank Crown/Badge */}
                  <div className={`absolute top-2 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full flex items-center justify-center font-headline text-[11px] font-black border shadow-md ${
                    rank === 1
                      ? 'bg-yellow-400 border-yellow-300 text-yellow-950 shadow-[0_0_10px_rgba(250,204,21,0.4)]'
                      : rank === 2
                        ? 'bg-slate-200 border-white text-slate-950 shadow-[0_0_10px_rgba(255,255,255,0.15)]'
                        : 'bg-amber-700 border-amber-500 text-amber-50'
                  }`}>
                    {rank === 1 ? '👑' : rank}
                  </div>

                  {/* Avatar Indicator */}
                  <div className={`w-12 h-12 rounded-full border flex items-center justify-center font-mono text-xl mt-3 ${
                    rank === 1 ? 'border-yellow-400 bg-yellow-500/5' : 'border-cyber-cyan bg-black/20'
                  }`}>
                    🤖
                  </div>

                  {/* Identity */}
                  <div className="mt-2.5 w-full">
                    <div className={`font-headline text-xs font-black truncate ${user.username === currentUser.username ? 'text-primary dark:text-cyber-cyan' : (isDark ? 'text-white' : 'text-black')}`}>
                      {user.username}
                    </div>
                    <div className="font-mono text-[8px] text-text-secondary uppercase mt-0.5 tracking-wider">
                      {user.level}
                    </div>
                  </div>

                  {/* XP Reward Display */}
                  <div className={`mt-2 font-headline text-[11px] font-black uppercase px-2 py-0.5 rounded ${
                    rank === 1 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-primary/10 text-primary dark:text-cyber-cyan'
                  }`}>
                    {user.xp} XP
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Scrollable Rankings List */}
        <div className="flex-grow min-h-0">
          <div className={`border rounded-2xl overflow-hidden ${isDark ? 'border-white/5 bg-black/30' : 'border-slate-200 bg-white/50'}`}>
            {/* Header row */}
            <div className={`grid grid-cols-12 px-5 py-2.5 font-mono text-[8.5px] uppercase tracking-widest text-text-secondary border-b shrink-0 ${isDark ? 'border-white/5 bg-black/40' : 'border-slate-200 bg-slate-100/50'}`}>
              <div className="col-span-2">RANK</div>
              <div className="col-span-5">EXPLORER</div>
              <div className="col-span-3">LEVEL RANK</div>
              <div className="col-span-2 text-right">TOTAL XP</div>
            </div>

            {/* User entries */}
            <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
              {remainingList.map((user, idx) => {
                const rank = idx + 4;
                const isMe = user.username === currentUser.username;

                return (
                  <div
                    key={user.username}
                    className={`grid grid-cols-12 px-5 py-3 items-center font-body text-xs transition-colors ${
                      isMe
                        ? 'bg-primary/10 border-y border-primary/20'
                        : isDark
                          ? 'hover:bg-white/5'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="col-span-2 font-mono font-black text-text-secondary">
                      #{rank}
                    </div>
                    
                    <div className="col-span-5 flex items-center gap-2.5">
                      <span className="text-base shrink-0">🤖</span>
                      <span className={`font-headline font-black uppercase truncate ${isMe ? 'text-primary dark:text-cyber-cyan' : (isDark ? 'text-white' : 'text-black')}`}>
                        {user.username} {isMe && <span className="text-[8.5px] font-mono text-primary font-bold">(YOU)</span>}
                      </span>
                    </div>

                    <div className="col-span-3 font-mono text-[10px] text-text-secondary uppercase">
                      {user.level}
                    </div>

                    <div className={`col-span-2 text-right font-mono font-black ${isMe ? 'text-primary dark:text-cyber-cyan' : (isDark ? 'text-white' : 'text-black')}`}>
                      {user.xp} XP
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Sticky User Position Bar */}
      <div className={`mt-4 p-4 border rounded-2xl shrink-0 flex items-center justify-between relative overflow-hidden transition-all ${
        isDark
          ? 'bg-gradient-to-r from-[#0b101c] to-primary/10 border-primary/30 shadow-inner'
          : 'bg-[#e0e7ff]/30 border-indigo-200 shadow'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-headline text-xs font-black shadow-lg">
            #{userRank}
          </div>
          <div>
            <h4 className={`font-headline text-xs font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
              YOUR RANKING STATUS: {currentUser.username}
            </h4>
            <p className="font-mono text-[8.5px] text-text-secondary uppercase mt-0.5 leading-relaxed">
              {nextUser ? (
                <>🔥 YOU ARE <span className="text-yellow-500 font-bold">{xpDifference} XP</span> BEHIND <span className="text-primary dark:text-cyber-cyan font-bold">{nextUser.username}</span>!</>
              ) : (
                "👑 YOU ARE ON TOP OF THE COSMIC LADDER!"
              )}
            </p>
          </div>
        </div>

        <div className="text-right font-mono">
          <div className={`text-base font-black ${isDark ? 'text-white' : 'text-black'}`}>{currentUser.xp} XP</div>
          <div className="text-[8px] text-text-secondary uppercase font-bold tracking-wider">Ascension Rank</div>
        </div>
      </div>

    </div>
  );
}
