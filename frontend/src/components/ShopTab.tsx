import { API_URL } from '../utils/api';
import { useState, useEffect } from 'react';

interface ShopItem {
  id: string;
  name: string;
  category: 'skin' | 'theme';
  price: number;
  description: string;
  visualName: string; // Used for rendering mockup icons
}

interface ShopTabProps {
  isDark: boolean;
  userCoins: number;
  currentAvatar: string;
  onUpdateAvatar: (newAvatar: string) => void;
  onUpdateCoins: (newCoins: number) => void;
  getToken: () => Promise<string | null>;
  isGuest: boolean;
}

const SHOP_ITEMS: ShopItem[] = [
  // Skins
  { id: 'CORE-BOT', name: "Standard Core Bot", category: 'skin', price: 0, description: "Your reliable, friendly starter companion bot.", visualName: "🔴" },
  { id: 'NEURAL-SHIELD', name: "Neural Shield Bot", category: 'skin', price: 150, description: "Upgraded with glowing cyan neural energy channels.", visualName: "🔵" },
  { id: 'QUANTUM-BOOSTER', name: "Quantum Booster Bot", category: 'skin', price: 250, description: "Equipped with mini-rocket thrusters and a violet cosmic coat.", visualName: "🟣" },
  { id: 'STEALTH-DRONE', name: "Stealth Drone Bot", category: 'skin', price: 400, description: "High-grade silent stealth carbon shell with a crimson lens.", visualName: "⚫" },
  { id: 'GOLDEN-CHRONO', name: "Golden Chrono Bot", category: 'skin', price: 600, description: "Refined 24k gold casing, reserved for master AI architects.", visualName: "🟡" },
  
  // Themes
  { id: 'space-cosmic', name: "Space Cosmic Theme", category: 'theme', price: 0, description: "Default dual-mode cosmic indigo/violet canvas layout.", visualName: "🌌" },
  { id: 'matrix-cyber', name: "Matrix Cyber Theme", category: 'theme', price: 150, description: "Matrix code rain, retro green nodes, and terminal styles.", visualName: "📟" },
  { id: 'solar-flare', name: "Solar Flare Theme", category: 'theme', price: 200, description: "Warm solar sunset oranges, golden sand node glow lines.", visualName: "☀️" },
  { id: 'glitch-arcade', name: "Glitch Arcade Theme", category: 'theme', price: 250, description: "80s arcade styling with hot pink grids and scanline filters.", visualName: "🕹️" }
];

export default function ShopTab({
  isDark,
  userCoins,
  currentAvatar,
  onUpdateAvatar,
  onUpdateCoins,
  getToken,
  isGuest
}: ShopTabProps) {
  const [purchasedSkins, setPurchasedSkins] = useState<string[]>(['CORE-BOT']);
  const [purchasedThemes, setPurchasedThemes] = useState<string[]>(['space-cosmic']);
  const [activeTheme, setActiveTheme] = useState<string>('space-cosmic');
  
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Load user inventory from LocalStorage
  useEffect(() => {
    const loadedSkins = JSON.parse(localStorage.getItem('aiquest_purchased_skins') || '["CORE-BOT"]');
    const loadedThemes = JSON.parse(localStorage.getItem('aiquest_purchased_themes') || '["space-cosmic"]');
    const loadedActiveTheme = localStorage.getItem('aiquest_canvas_theme') || 'space-cosmic';
    
    // Merge if DB shows equipped avatar is not in local storage list
    if (currentAvatar && !loadedSkins.includes(currentAvatar)) {
      loadedSkins.push(currentAvatar);
      localStorage.setItem('aiquest_purchased_skins', JSON.stringify(loadedSkins));
    }

    setPurchasedSkins(loadedSkins);
    setPurchasedThemes(loadedThemes);
    setActiveTheme(loadedActiveTheme);
  }, [currentAvatar]);

  const handlePurchase = async (item: ShopItem) => {
    if (userCoins < item.price) {
      setError("INSUFFICIENT FUNDS: COMPLETE MISSIONS TO COLLECT COINS.");
      setTimeout(() => setError(''), 3000);
      return;
    }

    setBuyingId(item.id);
    setError('');
    setSuccessMsg('');

    if (isGuest) {
      // Local Guest mode purchase
      setTimeout(() => {
        onUpdateCoins(userCoins - item.price);
        if (item.category === 'skin') {
          const list = [...purchasedSkins, item.id];
          setPurchasedSkins(list);
          localStorage.setItem('aiquest_purchased_skins', JSON.stringify(list));
        } else {
          const list = [...purchasedThemes, item.id];
          setPurchasedThemes(list);
          localStorage.setItem('aiquest_purchased_themes', JSON.stringify(list));
        }
        setBuyingId(null);
        setSuccessMsg(`UNLOCKED: ${item.name}! EQUIP IT BELOW.`);
        setTimeout(() => setSuccessMsg(''), 4000);
      }, 600);
      return;
    }

    // Live Clerk user purchase
    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/auth/buy-skin`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          skinId: item.id,
          price: item.price
        })
      });

      if (response.ok) {
        onUpdateCoins(userCoins - item.price);
        onUpdateAvatar(item.id);
        if (item.category === 'skin') {
          const list = [...purchasedSkins, item.id];
          setPurchasedSkins(list);
          localStorage.setItem('aiquest_purchased_skins', JSON.stringify(list));
        }
        setSuccessMsg(`UNLOCKED AND EQUIPPED: ${item.name}!`);
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const data = await response.json();
        setError(data.error || "Failed to make transaction.");
        setTimeout(() => setError(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setError("Connection failure during purchase flow.");
      setTimeout(() => setError(''), 3000);
    } finally {
      setBuyingId(null);
    }
  };

  const handleEquip = (item: ShopItem) => {
    if (item.category === 'skin') {
      onUpdateAvatar(item.id);
      // If live backend user, we could sync avatar changes by calling /api/auth/progress
      if (!isGuest) {
        getToken().then(token => {
          fetch(`${API_URL}/api/auth/progress`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? `Bearer ${token}` : ''
            },
            body: JSON.stringify({ level: undefined, questId: undefined, xpToAdd: 0, coinsToAdd: 0 }) // triggers backend save of active fields if model supports, otherwise saves locally
          }).catch(console.error);
        });
      }
      setSuccessMsg(`EQUIPPED COMPANION: ${item.name}`);
      setTimeout(() => setSuccessMsg(''), 2000);
    } else {
      setActiveTheme(item.id);
      localStorage.setItem('aiquest_canvas_theme', item.id);
      setSuccessMsg(`EQUIPPED WORKSPACE THEME: ${item.name}`);
      setTimeout(() => setSuccessMsg(''), 2000);
    }
  };

  const isPurchased = (item: ShopItem) => {
    if (item.category === 'skin') return purchasedSkins.includes(item.id);
    return purchasedThemes.includes(item.id);
  };

  const isEquipped = (item: ShopItem) => {
    if (item.category === 'skin') return currentAvatar === item.id;
    return activeTheme === item.id;
  };

  return (
    <div className="h-full flex flex-col min-h-0 relative z-10">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/5 shrink-0 flex items-center justify-between">
        <div>
          <h3 className={`font-headline text-sm font-black uppercase ${isDark ? 'text-white' : 'text-black'}`}>
            🛍️ UPGRADE MERCHANT
          </h3>
          <p className={`font-mono text-[10px] uppercase mt-0.5 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            Trade coding coins for cosmic robot upgrades
          </p>
        </div>
        <div className="flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/35 px-3 py-1 rounded-xl text-yellow-500 font-headline text-xs font-black">
          💰 COINS AVAILABLE: {userCoins}
        </div>
      </div>

      {/* Floating Status alerts */}
      {error && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 border border-error bg-error/10 text-error font-mono text-[9px] uppercase px-4 py-2 rounded-xl animate-bounce">
          ⚠️ {error}
        </div>
      )}
      {successMsg && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 border border-success bg-success/10 text-success font-mono text-[9px] uppercase px-4 py-2 rounded-xl animate-bounce">
          ✨ {successMsg}
        </div>
      )}

      {/* Shop items grid split */}
      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-5 mt-4 min-h-0 overflow-y-auto pr-1 pb-4">
        
        {/* Skins Panel */}
        <div className="space-y-3.5">
          <h4 className={`font-headline text-[11px] font-black uppercase tracking-wider pb-1 border-b border-white/5 ${isDark ? 'text-white' : 'text-black'}`}>
            🤖 COMPANION SKINS
          </h4>
          
          <div className="space-y-3">
            {SHOP_ITEMS.filter(i => i.category === 'skin').map((item) => {
              const owned = isPurchased(item);
              const equipped = isEquipped(item);
              const isBuying = buyingId === item.id;

              return (
                <div
                  key={item.id}
                  className={`border p-3.5 rounded-2xl flex items-center justify-between transition-all ${
                    equipped
                      ? 'border-primary bg-primary/5 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                      : isDark
                        ? 'bg-dark-surface/80 border-white/5 hover:border-white/10'
                        : 'bg-white border-[#e0e7ff] shadow-sm hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="text-3xl shrink-0 p-1.5 bg-black/25 rounded-xl border border-white/5 select-none">{item.visualName}</span>
                    <div className="min-w-0">
                      <h5 className={`font-headline text-xs font-black uppercase truncate ${isDark ? 'text-white' : 'text-black'}`}>
                        {item.name}
                      </h5>
                      <p className={`font-body text-[10px] mt-0.5 leading-relaxed ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-3">
                    {equipped ? (
                      <span className="font-mono text-[9px] text-primary dark:text-cyber-cyan font-black border border-primary/45 px-3 py-1.5 rounded-lg select-none">
                        EQUIPPED
                      </span>
                    ) : owned ? (
                      <button
                        onClick={() => handleEquip(item)}
                        className={`px-4 py-1.5 font-headline text-[9px] font-black uppercase rounded-lg border transition-all ${
                          isDark ? 'bg-black/55 border-white/10 hover:bg-white hover:text-black hover:border-white text-white' : 'bg-slate-100 border-slate-350 hover:bg-slate-200 text-black shadow-sm'
                        }`}
                      >
                        EQUIP
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePurchase(item)}
                        disabled={isBuying}
                        className="game-btn-primary px-3 py-1.5 text-[9px] rounded-lg font-black flex items-center gap-1.5"
                      >
                        {isBuying ? '...' : (
                          <>
                            <img src="/2dassets/coin-stack.png" alt="coins" className="w-3.5 h-3.5 object-contain" />
                            {item.price}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Themes Panel */}
        <div className="space-y-3.5">
          <h4 className={`font-headline text-[11px] font-black uppercase tracking-wider pb-1 border-b border-white/5 ${isDark ? 'text-white' : 'text-black'}`}>
            🌌 WORKSPACE THEMES
          </h4>

          <div className="space-y-3">
            {SHOP_ITEMS.filter(i => i.category === 'theme').map((item) => {
              const owned = isPurchased(item);
              const equipped = isEquipped(item);
              const isBuying = buyingId === item.id;

              return (
                <div
                  key={item.id}
                  className={`border p-3.5 rounded-2xl flex items-center justify-between transition-all ${
                    equipped
                      ? 'border-primary bg-primary/5 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                      : isDark
                        ? 'bg-dark-surface/80 border-white/5 hover:border-white/10'
                        : 'bg-white border-[#e0e7ff] shadow-sm hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="text-3xl shrink-0 p-1.5 bg-black/25 rounded-xl border border-white/5 select-none">{item.visualName}</span>
                    <div className="min-w-0">
                      <h5 className={`font-headline text-xs font-black uppercase truncate ${isDark ? 'text-white' : 'text-black'}`}>
                        {item.name}
                      </h5>
                      <p className={`font-body text-[10px] mt-0.5 leading-relaxed ${isDark ? 'text-text-secondary' : 'text-slate-500'}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-3">
                    {equipped ? (
                      <span className="font-mono text-[9px] text-primary dark:text-cyber-cyan font-black border border-primary/45 px-3 py-1.5 rounded-lg select-none">
                        ACTIVE
                      </span>
                    ) : owned ? (
                      <button
                        onClick={() => handleEquip(item)}
                        className={`px-4 py-1.5 font-headline text-[9px] font-black uppercase rounded-lg border transition-all ${
                          isDark ? 'bg-black/55 border-white/10 hover:bg-white hover:text-black hover:border-white text-white' : 'bg-slate-100 border-slate-350 hover:bg-slate-200 text-black shadow-sm'
                        }`}
                      >
                        ACTIVATE
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePurchase(item)}
                        disabled={isBuying}
                        className="game-btn-primary px-3 py-1.5 text-[9px] rounded-lg font-black flex items-center gap-1.5"
                      >
                        {isBuying ? '...' : (
                          <>
                            <img src="/2dassets/coin-stack.png" alt="coins" className="w-3.5 h-3.5 object-contain" />
                            {item.price}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
