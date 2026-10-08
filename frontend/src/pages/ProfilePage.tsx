import { API_URL } from '../utils/api';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAQuestAuth } from '../context/AQuestAuthContext';
import { synthAudio } from '../utils/synthAudio';
import { motion } from 'framer-motion';
import RobotCompanion from '../components/RobotCompanion';

const ROLE_OPTIONS = [
  'Prompt Apprentice',
  'Prompt Engineer',
  'Agent Builder',
  'Multi-Agent Architect',
  'AI Architect',
  'AI Mastermind',
];

export default function ProfilePage({ isDark, onToggleTheme }: { isDark: boolean; onToggleTheme: () => void }) {
  const navigate = useNavigate();
  const { isGuest, user, getToken } = useAQuestAuth();

  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('Prompt Apprentice');
  const [avatar, setAvatar] = useState('CORE-BOT');
  const [skins, setSkins] = useState<string[]>(['CORE-BOT']);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const purchased = JSON.parse(localStorage.getItem('aiquest_purchased_skins') || '["CORE-BOT"]');
    setSkins(purchased);

    const load = async () => {
      if (isGuest) {
        const guest = JSON.parse(localStorage.getItem('aiquest_guest_user') || '{}');
        setDisplayName(guest.username || 'GUEST');
        setRole(localStorage.getItem('aiquest_user_role') || 'Prompt Apprentice');
        setAvatar(localStorage.getItem('aiquest_user_avatar') || 'CORE-BOT');
      } else {
        try {
          const token = await getToken();
          const res = await fetch(`${API_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            const u = data.user || data;
            setDisplayName(
              localStorage.getItem('aiquest_display_name') ||
              user?.username ||
              user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
              'PLAYER'
            );
            setRole(localStorage.getItem('aiquest_user_role') || u.role || 'Prompt Apprentice');
            setAvatar(localStorage.getItem('aiquest_user_avatar') || u.avatar || 'CORE-BOT');
          }
        } catch {
          setDisplayName(user?.username || 'PLAYER');
        }
      }
      setLoading(false);
    };
    load();
  }, [isGuest, getToken, user]);

  const handleSave = () => {
    synthAudio.playClick();
    if (isGuest) {
      localStorage.setItem('aiquest_user_avatar', avatar);
      localStorage.setItem('aiquest_user_role', role);
      const guest = JSON.parse(localStorage.getItem('aiquest_guest_user') || '{}');
      guest.username = displayName || 'GUEST';
      localStorage.setItem('aiquest_guest_user', JSON.stringify(guest));
    } else {
      // Persist as client-side overrides; the dashboard merges these on return.
      localStorage.setItem('aiquest_user_avatar', avatar);
      localStorage.setItem('aiquest_user_role', role);
      localStorage.setItem('aiquest_display_name', displayName);
    }
    setSaved(true);
    setTimeout(() => navigate('/dashboard'), 650);
  };

  return (
    <div className={`min-h-screen font-body flex flex-col relative transition-colors duration-300 ${
      isDark ? 'bg-[#080B15] text-white' : 'bg-gradient-to-br from-[#e0e7ff]/30 via-[#f1f5f9]/70 to-[#dbeafe]/20 text-[#1E293B]'
    }`}>
      {isDark && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:40px_40px]"></div>
        </div>
      )}

      {/* Top bar */}
      <header className={`px-4 sm:px-6 py-3 flex items-center justify-between relative z-20 border-b transition-all ${
        isDark ? 'bg-[#080B15]/92 border-white/5' : 'bg-white/75 border-black/5'
      } backdrop-blur-md`}>
        <button
          onClick={() => { synthAudio.playClick(); navigate('/dashboard'); }}
          className={`flex items-center gap-2 px-3 h-9 rounded-lg font-headline text-[10px] font-black uppercase tracking-wider border transition-all ${
            isDark ? 'bg-black/40 border-white/10 text-white hover:bg-black/60' : 'bg-slate-200/50 border-black/5 text-black hover:bg-slate-200'
          }`}
        >
          ← Back
        </button>
        <span className={`font-headline text-lg lg:text-xl font-black tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r ${
          isDark ? 'from-white via-indigo-100 to-cyber-cyan' : 'from-[#0A0E17] via-indigo-950 to-primary'
        }`}>
          AIQUEST<span className="text-primary">_</span>
        </span>
        <button
          onClick={onToggleTheme}
          className={`w-12 lg:w-15 h-7 lg:h-8 rounded-full p-1 transition-all border ${
            isDark ? 'bg-black/50 border-white/10' : 'bg-slate-200 border-black/10'
          } flex items-center relative overflow-hidden`}
        >
          <motion.div
            layout
            className={`w-5 h-5 lg:w-6 lg:h-6 rounded-full flex items-center justify-center text-[10px] shadow-md ${
              isDark ? 'bg-primary text-cyber-cyan ml-auto' : 'bg-white text-yellow-500'
            }`}
          >
            {isDark ? '🌙' : '☀️'}
          </motion.div>
        </button>
      </header>

      {/* Content */}
      <main className="flex-grow flex items-start justify-center p-4 sm:p-8 relative z-10">
        <div className={`w-full max-w-2xl p-5 sm:p-7 rounded-3xl border backdrop-blur-2xl game-card transition-all ${
          isDark ? 'bg-[#0b101c]/75 border-white/5 shadow-[0_16px_45px_0_rgba(0,0,0,0.4)]' : 'bg-white/70 border-[#e2e8f0] shadow-2xl'
        }`}>
          <h2 className={`font-headline text-lg font-black uppercase tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>
            Player Profile
          </h2>
          <p className={`font-mono text-[10px] uppercase tracking-widest mt-1 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
            // Tweak your identity, avatar & role
          </p>

          {loading ? (
            <div className="flex items-center justify-center py-16 font-mono text-xs uppercase tracking-widest text-[#9CA3AF]">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mr-3"></div>
              Syncing Profile...
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Avatar preview */}
              <div className="flex flex-col items-center">
                <div className="relative p-2">
                  <div className="absolute inset-0 bg-gradient-to-tr from-primary to-cyber-cyan rounded-full blur-[10px] opacity-30"></div>
                  <div className="w-28 h-28 rounded-full border border-cyber-cyan flex items-center justify-center p-1 bg-black/40 shadow-[0_0_14px_rgba(6,182,212,0.3)] relative z-10">
                    <RobotCompanion size={92} mood="happy" skin={avatar} />
                  </div>
                </div>
                <span className={`font-mono text-[9px] font-black uppercase mt-2 ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
                  🛰️ COMPANION ID: {avatar}
                </span>
              </div>

              {/* Display name */}
              <div>
                <label className={`block font-mono text-[9px] uppercase tracking-widest mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Display Name
                </label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={20}
                  className={`w-full px-3 py-2.5 rounded-xl border font-headline text-sm font-bold uppercase tracking-wide outline-none transition-all ${
                    isDark ? 'bg-black/40 border-white/10 text-white focus:border-primary' : 'bg-slate-100/60 border-slate-200 text-black focus:border-primary'
                  }`}
                  placeholder="PLAYER NAME"
                />
              </div>

              {/* Role */}
              <div>
                <label className={`block font-mono text-[9px] uppercase tracking-widest mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Role / Title
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border font-headline text-sm font-bold uppercase tracking-wide outline-none transition-all ${
                    isDark ? 'bg-black/40 border-white/10 text-white focus:border-primary' : 'bg-slate-100/60 border-slate-200 text-black focus:border-primary'
                  }`}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r} className="bg-[#0b101c] text-white">{r}</option>
                  ))}
                </select>
              </div>

              {/* Avatar picker */}
              <div>
                <label className={`block font-mono text-[9px] uppercase tracking-widest mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Avatar (Owned Skins)
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {skins.map((skin) => {
                    const selected = skin === avatar;
                    return (
                      <button
                        key={skin}
                        onClick={() => { synthAudio.playClick(); setAvatar(skin); }}
                        title={skin}
                        className={`aspect-square rounded-xl border flex items-center justify-center transition-all ${
                          selected
                            ? 'border-primary bg-gradient-to-br from-primary/30 to-cyber-cyan/20 shadow-[0_0_14px_rgba(99,102,241,0.5)]'
                            : (isDark ? 'border-white/5 bg-black/40 hover:bg-black/60' : 'border-slate-200 bg-slate-100/50 hover:bg-slate-200')
                        }`}
                      >
                        <RobotCompanion size={40} mood="neutral" skin={skin} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save */}
              <div className="flex items-center justify-end gap-3 pt-2">
                {saved && (
                  <span className={`font-mono text-[10px] uppercase tracking-widest ${isDark ? 'text-cyber-cyan' : 'text-primary'}`}>
                    ✓ Saved
                  </span>
                )}
                <button
                  onClick={handleSave}
                  className="px-5 py-2.5 rounded-xl font-headline text-[11px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-primary to-[#4f46e5] border border-[#818cf8] shadow-[0_0_18px_rgba(99,102,241,0.5)] hover:scale-105 transition-all"
                >
                  Save Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
