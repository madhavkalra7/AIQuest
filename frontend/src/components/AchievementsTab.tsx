import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Info, X } from 'lucide-react';

interface Achievement {
  id: string;
  name: string;
  description: string;
  rewardXp: number;
  rewardCoins: number;
  icon: string;
  checkUnlocked: (context: {
    completedQuests: string[];
    xp: number;
    coins: number;
    streak: number;
    solvedQuizzesCount: number;
  }) => boolean;
}

interface AchievementsTabProps {
  isDark: boolean;
  isAdmin?: boolean;
  completedQuests: string[];
  userXp: number;
  userCoins: number;
  onUpdateStats: (newXp: number, newCoins: number) => void;
}

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-quest',
    name: "Explorer Badge",
    description: "Complete your first mission on the tactical quest map.",
    rewardXp: 15,
    rewardCoins: 20,
    icon: "/2dassets/badge_explorer.png",
    checkUnlocked: (ctx) => ctx.completedQuests.length >= 1
  },
  {
    id: 'world1-complete',
    name: "Bronze Scholar",
    description: "Complete all three missions in Prompt Village (World 1).",
    rewardXp: 30,
    rewardCoins: 50,
    icon: "/2dassets/badge_bronze.png",
    checkUnlocked: (ctx) => ['w1-m1', 'w1-m2', 'w1-m3'].every(q => ctx.completedQuests.includes(q))
  },
  {
    id: 'world2-complete',
    name: "Silver Thinker",
    description: "Complete all three missions in Logic Forest (World 2).",
    rewardXp: 30,
    rewardCoins: 50,
    icon: "/2dassets/badge_silver.png",
    checkUnlocked: (ctx) => ['w2-m1', 'w2-m2', 'w2-m3'].every(q => ctx.completedQuests.includes(q))
  },
  {
    id: 'quiz-solver',
    name: "Golden Genius",
    description: "Solve at least 3 concept tests in the Learn tab.",
    rewardXp: 25,
    rewardCoins: 30,
    icon: "/2dassets/badge_gold.png",
    checkUnlocked: (ctx) => ctx.solvedQuizzesCount >= 3
  },
  {
    id: 'xp-collector',
    name: "Platinum Inventor",
    description: "Reach a total of 150 or more Experience Points (XP).",
    rewardXp: 0,
    rewardCoins: 80,
    icon: "/2dassets/badge_platinum.png",
    checkUnlocked: (ctx) => ctx.xp >= 150
  },
  {
    id: 'wealthy-explorer',
    name: "Diamond Master",
    description: "Accumulate 200 or more coding coins in your inventory.",
    rewardXp: 40,
    rewardCoins: 0,
    icon: "/2dassets/badge_diamond.png",
    checkUnlocked: (ctx) => ctx.coins >= 200
  },
  {
    id: 'streak-7',
    name: "Cosmic AI Legend",
    description: "Reach a 7-day daily learning streak.",
    rewardXp: 20,
    rewardCoins: 40,
    icon: "/2dassets/badge_cosmic.png",
    checkUnlocked: (ctx) => ctx.streak >= 7
  }
];

const GLOW_STYLES: Record<string, string> = {
  'first-quest': 'radial-gradient(circle, rgba(16,185,129,0.35) 0%, rgba(16,185,129,0) 70%)',        // Explorer: Green
  'world1-complete': 'radial-gradient(circle, rgba(217,119,6,0.35) 0%, rgba(217,119,6,0) 70%)',     // Bronze: Bronze/Amber
  'world2-complete': 'radial-gradient(circle, rgba(59,130,246,0.4) 0%, rgba(59,130,246,0) 70%)',    // Silver: Blue
  'quiz-solver': 'radial-gradient(circle, rgba(52,211,153,0.45) 0%, rgba(52,211,153,0) 70%)',       // Gold: Emerald
  'xp-collector': 'radial-gradient(circle, rgba(6,182,212,0.45) 0%, rgba(6,182,212,0) 70%)',        // Platinum: Sapphire/Cyan
  'wealthy-explorer': 'radial-gradient(circle, rgba(236,72,153,0.4) 0%, rgba(236,72,153,0) 70%)',   // Diamond: Pink/Purple
  'streak-7': 'radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(6,182,212,0.15) 45%, rgba(168,85,247,0) 75%)', // Cosmic: Cyan/Purple/Gold
};

export default function AchievementsTab({
  isDark,
  isAdmin = false,
  completedQuests,
  userXp,
  userCoins,
  onUpdateStats
}: AchievementsTabProps) {
  const [claimedIds, setClaimedIds] = useState<string[]>([]);
  const [solvedQuizzesCount, setSolvedQuizzesCount] = useState(0);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [inspectingBadge, setInspectingBadge] = useState<Achievement | null>(null);

  // Load inventory conditions and claims
  useEffect(() => {
    const claims = JSON.parse(localStorage.getItem('aiquest_claimed_achievements') || '[]');
    setClaimedIds(claims);

    const solvedQuizzes = JSON.parse(localStorage.getItem('aiquest_solved_quizzes') || '[]');
    setSolvedQuizzesCount(solvedQuizzes.length);
  }, []);

  const handleClaim = (ach: Achievement) => {
    setClaimingId(ach.id);
    
    // Simulate claim animations
    setTimeout(() => {
      const claims = [...claimedIds, ach.id];
      setClaimedIds(claims);
      localStorage.setItem('aiquest_claimed_achievements', JSON.stringify(claims));

      // Trigger XP & Coin updates
      onUpdateStats(userXp + ach.rewardXp, userCoins + ach.rewardCoins);
      setClaimingId(null);
    }, 650);
  };

  const getContextValues = () => {
    return {
      completedQuests,
      xp: userXp,
      coins: userCoins,
      streak: 7, // Hardcoded daily streak matched in the profile HUD (line 568 in DashboardPage)
      solvedQuizzesCount
    };
  };

  const currentContext = getContextValues();

  // Sort achievements: Unclaimed and Unlocked first, then locked, then claimed
  const sortedAchievements = [...ACHIEVEMENTS].sort((a, b) => {
    const aUnlocked = isAdmin || a.checkUnlocked(currentContext);
    const bUnlocked = isAdmin || b.checkUnlocked(currentContext);
    const aClaimed = claimedIds.includes(a.id);
    const bClaimed = claimedIds.includes(b.id);

    if (aClaimed && !bClaimed) return 1;
    if (!aClaimed && bClaimed) return -1;
    
    if (aUnlocked && !bUnlocked) return -1;
    if (!aUnlocked && bUnlocked) return 1;

    return 0;
  });

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/5 shrink-0 flex items-center justify-between">
        <div>
          <h3 className={`font-headline text-sm font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
            🎖️ TROPHY HALL
          </h3>
          <p className={`font-mono text-[10px] uppercase mt-0.5 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            Claim milestone rewards for your educational conquests
          </p>
        </div>
        <div className="font-mono text-[9px] font-bold text-text-secondary uppercase">
          🏆 CLAIMED: {claimedIds.length} / {ACHIEVEMENTS.length}
        </div>
      </div>

      {/* Floating Badges Grid */}
      <div className="flex-grow overflow-y-auto mt-4 pr-1 pb-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 min-h-0">
        {sortedAchievements.map((ach) => {
          const unlocked = isAdmin || ach.checkUnlocked(currentContext);
          const claimed = claimedIds.includes(ach.id);
          const isClaiming = claimingId === ach.id;

          return (
            <div
              key={ach.id}
              className="flex flex-col items-center justify-center relative select-none p-3 group transition-transform duration-200 hover:scale-105"
            >
              {/* Badge Image & Radial Glow Container */}
              <div className="relative w-36 h-36 flex items-center justify-center mb-2 shrink-0">
                {/* Soft Glowing Radial Gradient Background Behind the Badge */}
                {unlocked && (
                  <div
                    className="absolute w-28 h-28 rounded-full blur-xl opacity-90 transition-all duration-300"
                    style={{
                      background: GLOW_STYLES[ach.id] || 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, rgba(99,102,241,0) 70%)',
                    }}
                  />
                )}

                {/* The Badge Image */}
                <motion.img
                  onClick={() => setInspectingBadge(ach)}
                  whileHover={unlocked ? { scale: 1.1, rotate: 1 } : {}}
                  transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                  src={ach.icon}
                  alt={ach.name}
                  className={`w-28 h-28 object-contain relative z-10 cursor-pointer transition-all duration-300 ${
                    !unlocked ? 'grayscale opacity-25 brightness-50' : ''
                  }`}
                />
              </div>

              {/* Status and Info Trigger bar */}
              <div className="flex items-center gap-2 mt-1 relative z-10">
                {claimed ? (
                  <span className="font-headline text-[9px] font-black text-success tracking-widest bg-success/5 border border-success/20 px-2.5 py-0.5 rounded-full">
                    ✓ CLAIMED
                  </span>
                ) : unlocked ? (
                  <button
                    onClick={() => handleClaim(ach)}
                    disabled={isClaiming}
                    className="font-headline text-[9px] font-black text-yellow-500 hover:text-white tracking-widest bg-yellow-500/10 hover:bg-yellow-500 border border-yellow-500/35 hover:border-yellow-500 px-3 py-1 rounded-full cursor-pointer animate-pulse transition-all duration-150"
                  >
                    {isClaiming ? 'CLAIMING...' : '✨ CLAIMABLE'}
                  </button>
                ) : (
                  <span className="font-headline text-[9px] font-black text-gray-500 tracking-widest bg-white/5 border border-white/5 px-2.5 py-0.5 rounded-full">
                    🔒 LOCKED
                  </span>
                )}

                {/* Info Button */}
                <button
                  onClick={() => setInspectingBadge(ach)}
                  className={`p-1.5 rounded-full border transition-all duration-150 ${
                    isDark 
                      ? 'border-white/10 hover:border-cyber-cyan text-text-secondary hover:text-cyber-cyan bg-black/30' 
                      : 'border-slate-200 hover:border-primary text-slate-500 hover:text-primary bg-slate-50'
                  }`}
                  title="View Details"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Badge Inspect Modal */}
      {inspectingBadge && (() => {
        const ach = inspectingBadge;
        const unlocked = isAdmin || ach.checkUnlocked(currentContext);
        const claimed = claimedIds.includes(ach.id);
        const isClaiming = claimingId === ach.id;

        return (
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[100] flex items-center justify-center transition-all">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={`game-card border p-6 max-w-sm w-full relative flex flex-col items-center text-center shadow-2xl ${
                isDark 
                  ? 'bg-[#0f1524]/95 border-white/10 text-white' 
                  : 'bg-white border-slate-200 text-black'
              }`}
            >
              {/* Close Button */}
              <button
                onClick={() => setInspectingBadge(null)}
                className={`absolute top-4 right-4 p-1.5 rounded-full border transition-all ${
                  isDark 
                    ? 'border-white/5 hover:border-pink-500 text-gray-400 hover:text-pink-500 bg-black/20' 
                    : 'border-slate-200 hover:border-pink-500 text-slate-400 hover:text-pink-500 bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>

              {/* Large Glowing Badge */}
              <div className="relative w-44 h-44 flex items-center justify-center mb-4 shrink-0">
                {unlocked && (
                  <div
                    className="absolute w-36 h-36 rounded-full blur-2xl opacity-95 animate-pulse"
                    style={{
                      background: GLOW_STYLES[ach.id] || 'radial-gradient(circle, rgba(99,102,241,0.3) 0%, rgba(99,102,241,0) 70%)',
                    }}
                  />
                )}
                <img
                  src={ach.icon}
                  alt={ach.name}
                  className={`w-36 h-36 object-contain relative z-10 ${
                    !unlocked ? 'grayscale opacity-25 brightness-50' : ''
                  }`}
                />
              </div>

              {/* Badge Details */}
              <h3 className={`font-headline text-lg font-black uppercase tracking-wider ${isDark ? 'text-white' : 'text-black'}`}>
                {ach.name}
              </h3>

              {/* Requirement / Description */}
              <div className="mt-3.5 px-2">
                <span className="font-mono text-[8px] uppercase tracking-widest text-text-secondary">Conquest Requirement</span>
                <p className={`font-body text-xs mt-1 leading-relaxed ${isDark ? 'text-gray-300' : 'text-slate-600'}`}>
                  {ach.description}
                </p>
              </div>

              {/* Rewards Indicators */}
              <div className="mt-5 w-full bg-black/20 dark:bg-black/20 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-1.5">
                <span className="font-mono text-[8px] uppercase tracking-widest text-text-secondary">Milestone Rewards</span>
                <div className="flex gap-3 mt-0.5">
                  {ach.rewardCoins > 0 && (
                    <span className="font-mono text-xs font-bold text-yellow-500 flex items-center gap-1 bg-yellow-500/10 px-3 py-1 rounded-lg border border-yellow-500/20">
                      💰 +{ach.rewardCoins} Coins
                    </span>
                  )}
                  {ach.rewardXp > 0 && (
                    <span className="font-mono text-xs font-bold text-cyber-cyan flex items-center gap-1 bg-primary/10 px-3 py-1 rounded-lg border border-primary/20">
                      ⚡ +{ach.rewardXp} XP
                    </span>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="mt-6 w-full">
                {claimed ? (
                  <div className="w-full py-2.5 rounded-xl border border-success/30 bg-success/5 font-headline text-[10px] font-black text-success uppercase tracking-widest">
                    ✓ Milestone Claimed
                  </div>
                ) : unlocked ? (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      handleClaim(ach);
                      setTimeout(() => setInspectingBadge(null), 800);
                    }}
                    disabled={isClaiming}
                    className="game-btn-primary w-full py-3 rounded-xl font-black uppercase text-xs tracking-widest shadow-[0_0_20px_rgba(99,102,241,0.3)]"
                  >
                    {isClaiming ? 'CLAIMING CONQUEST...' : 'CLAIM BADGE REWARD'}
                  </motion.button>
                ) : (
                  <div className="w-full py-2.5 rounded-xl border border-white/5 bg-white/5 font-headline text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center justify-center gap-1">
                    🔒 Currently Locked
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        );
      })()}

    </div>
  );
}
