interface RobotCompanionProps {
  className?: string;
  size?: number;
  mood?: 'happy' | 'neutral' | 'active' | 'thinking' | 'celebrating' | 'error' | 'explaining';
  skin?: string;
}

export default function RobotCompanion({ className = '', size = 64, mood = 'neutral', skin = 'CORE-BOT' }: RobotCompanionProps) {
  // Check if skin matches one of our newly generated high-fidelity character illustration PNGs
  const getSkinImgSrc = () => {
    switch (skin) {
      case 'CORE-BOT':
      case 'Standard Core Bot':
        return '/2dassets/avatar_core_bot.png';
      case 'NEURAL-SHIELD':
      case 'Neural Shield Bot':
        return '/2dassets/avatar_neural_shield.png';
      case 'QUANTUM-BOOSTER':
      case 'Quantum Booster Bot':
        return '/2dassets/avatar_quantum_booster.png';
      case 'STEALTH-DRONE':
      case 'Stealth Drone Bot':
        return '/2dassets/avatar_stealth_drone.png';
      case 'GOLDEN-CHRONO':
      case 'Golden Chrono Bot':
        return '/2dassets/avatar_golden_chrono.png';
      default:
        return null;
    }
  };

  const imgSrc = getSkinImgSrc();
  if (imgSrc) {
    return (
      <img 
        src={imgSrc} 
        alt={skin} 
        style={{ width: size, height: size }}
        className={`${className} select-none object-contain`} 
      />
    );
  }

  // Fallback: SVG drawing of a chunky brutalist pixel-art robot face with custom animations
  const getSkinColors = () => {
    switch (skin) {
      case 'NEURAL-SHIELD':
        return {
          head: '#0f172a',
          screenBg: '#020617',
          screenBorder: '#06b6d4',
          eyes: '#00f0ff',
          ears: '#06b6d4',
          mouth: '#22d3ee',
          antenna: '#0891b2',
          cheek: '#06b6d4',
          screws: '#ffffff'
        };
      case 'QUANTUM-BOOSTER':
        return {
          head: '#3b0764',
          screenBg: '#1e1b4b',
          screenBorder: '#d946ef',
          eyes: '#a855f7',
          ears: '#d946ef',
          mouth: '#f43f5e',
          antenna: '#c084fc',
          cheek: '#d946ef',
          screws: '#ffffff'
        };
      case 'STEALTH-DRONE':
        return {
          head: '#18181b',
          screenBg: '#09090b',
          screenBorder: '#dc2626',
          eyes: '#ef4444',
          ears: '#ef4444',
          mouth: '#b91c1c',
          antenna: '#f87171',
          cheek: '#ef4444',
          screws: '#52525b'
        };
      case 'GOLDEN-CHRONO':
        return {
          head: '#78350f',
          screenBg: '#451a03',
          screenBorder: '#fbbf24',
          eyes: '#fbbf24',
          ears: '#d97706',
          mouth: '#eab308',
          antenna: '#fef08a',
          cheek: '#fbbf24',
          screws: '#ffffff'
        };
      case 'CORE-BOT':
      default:
        return {
          head: '#20293a',
          screenBg: mood === 'error' ? '#300808' : (mood === 'thinking' ? '#071822' : '#000000'),
          screenBorder: mood === 'error' ? '#ff0055' : (mood === 'thinking' ? '#00f0ff' : (mood === 'celebrating' ? '#39ff14' : '#00f0ff')),
          eyes: mood === 'explaining' ? '#00f0ff' : (mood === 'active' ? '#9d4edd' : (mood === 'error' ? '#ff0055' : '#39ff14')),
          ears: '#00f0ff',
          mouth: mood === 'error' ? '#ff0055' : '#ff007f',
          antenna: mood === 'error' ? '#ff0055' : '#9d4edd',
          cheek: '#ff007f',
          screws: '#ffffff'
        };
    }
  };

  const colors = getSkinColors();

  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 64 64" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} select-none`}
    >
      <style>{`
        @keyframes gear-rotate {
          to { transform: rotate(360deg); }
        }
        .gear-spin {
          animation: gear-rotate 2s linear infinite;
          transform-origin: 22px 25px;
        }
        .gear-spin-right {
          animation: gear-rotate 2s linear infinite;
          transform-origin: 42px 25px;
        }
        @keyframes eyes-blink {
          0%, 95%, 100% { transform: scaleY(1); }
          97% { transform: scaleY(0.1); }
        }
        .blink-animation {
          animation: eyes-blink 4s ease infinite;
          transform-origin: center;
        }
        @keyframes mouth-talk {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1.2); }
        }
        .talk-animation {
          animation: mouth-talk 0.25s linear infinite;
          transform-origin: 32px 35px;
        }
        @keyframes celebrate-bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .bob-animation {
          animation: celebrate-bob 0.5s ease-in-out infinite;
        }
      `}</style>

      {/* Background container grid lines (subtle retro feel) */}
      <rect width="64" height="64" fill="#0b0f19" />
      
      {/* Outer black border frame */}
      <rect x="2" y="2" width="60" height="60" stroke="#000000" strokeWidth="3" />
      
      {/* Antenna */}
      <rect x="30" y="6" width="4" height="6" fill={colors.antenna} stroke="#000000" strokeWidth="2" />
      <rect x="28" y="2" width="8" height="4" fill={colors.screenBorder} stroke="#000000" strokeWidth="2" />
      
      {/* Ears */}
      <rect x="4" y="26" width="4" height="12" fill={colors.ears} stroke="#000000" strokeWidth="2" />
      <rect x="56" y="26" width="4" height="12" fill={colors.ears} stroke="#000000" strokeWidth="2" />

      {/* Main Metal Head */}
      <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
        <rect x="8" y="12" width="48" height="40" fill={colors.head} stroke="#000000" strokeWidth="3" />

        {/* Neon Screen Area */}
        <rect x="12" y="16" width="40" height="26" fill={colors.screenBg} stroke={colors.screenBorder} strokeWidth="2" />

        {/* Screen Grid Overlay (subtle Scanlines) */}
        <line x1="12" y1="20" x2="52" y2="20" stroke={colors.screenBorder} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="24" x2="52" y2="24" stroke={colors.screenBorder} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="28" x2="52" y2="28" stroke={colors.screenBorder} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="32" x2="52" y2="32" stroke={colors.screenBorder} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="36" x2="52" y2="36" stroke={colors.screenBorder} strokeWidth="0.5" opacity="0.3" />

        {/* Eyes (Pixel blocks) */}
        {(mood === 'happy' || mood === 'celebrating') && (
          <>
            {/* Left Eye: Happy Arc ^ */}
            <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
              <rect x="18" y="22" width="8" height="4" fill={colors.eyes} />
              <rect x="16" y="26" width="2" height="4" fill={colors.eyes} />
              <rect x="26" y="26" width="2" height="4" fill={colors.eyes} />
            </g>
            
            {/* Right Eye: Happy Arc ^ */}
            <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
              <rect x="38" y="22" width="8" height="4" fill={colors.eyes} />
              <rect x="36" y="26" width="2" height="4" fill={colors.eyes} />
              <rect x="46" y="26" width="2" height="4" fill={colors.eyes} />
            </g>
          </>
        )}

        {mood === 'neutral' && (
          <g className="blink-animation">
            {/* Left Eye: Square block */}
            <rect x="18" y="22" width="8" height="6" fill={colors.eyes} stroke="#000000" strokeWidth="1" />
            {/* Right Eye: Square block */}
            <rect x="38" y="22" width="8" height="6" fill={colors.eyes} stroke="#000000" strokeWidth="1" />
          </g>
        )}

        {mood === 'explaining' && (
          <g className="blink-animation">
            {/* Left Eye: Square cyan block */}
            <rect x="18" y="22" width="8" height="6" fill={colors.eyes} stroke="#000000" strokeWidth="1" />
            {/* Right Eye: Square cyan block */}
            <rect x="38" y="22" width="8" height="6" fill={colors.eyes} stroke="#000000" strokeWidth="1" />
          </g>
        )}

        {mood === 'active' && (
          <>
            {/* Left Eye: Glowing Purple Cross */}
            <rect x="20" y="20" width="4" height="10" fill={colors.eyes} />
            <rect x="17" y="23" width="10" height="4" fill={colors.eyes} />
            
            {/* Right Eye: Glowing Purple Cross */}
            <rect x="40" y="20" width="4" height="10" fill={colors.eyes} />
            <rect x="37" y="23" width="10" height="4" fill={colors.eyes} />
          </>
        )}

        {mood === 'thinking' && (
          <>
            {/* Left Eye: Spinning dotted loader circle */}
            <g className="gear-spin">
              <rect x="20" y="22" width="4" height="2" fill={colors.eyes} />
              <rect x="22" y="24" width="2" height="4" fill={colors.eyes} />
              <rect x="20" y="27" width="4" height="2" fill={colors.eyes} />
              <rect x="18" y="24" width="2" height="4" fill={colors.eyes} />
            </g>
            {/* Right Eye: Spinning dotted loader circle */}
            <g className="gear-spin-right">
              <rect x="40" y="22" width="4" height="2" fill={colors.eyes} />
              <rect x="42" y="24" width="2" height="4" fill={colors.eyes} />
              <rect x="40" y="27" width="4" height="2" fill={colors.eyes} />
              <rect x="38" y="24" width="2" height="4" fill={colors.eyes} />
            </g>
          </>
        )}

        {mood === 'error' && (
          <>
            {/* Left Eye: Red cross X */}
            <line x1="18" y1="22" x2="26" y2="28" stroke={colors.eyes} strokeWidth="2.5" strokeLinecap="square" />
            <line x1="26" y1="22" x2="18" y2="28" stroke={colors.eyes} strokeWidth="2.5" strokeLinecap="square" />

            {/* Right Eye: Red cross X */}
            <line x1="38" y1="22" x2="46" y2="28" stroke={colors.eyes} strokeWidth="2.5" strokeLinecap="square" />
            <line x1="46" y1="22" x2="38" y2="28" stroke={colors.eyes} strokeWidth="2.5" strokeLinecap="square" />
          </>
        )}

        {/* Mouth */}
        {mood === 'happy' ? (
          // Grinning pixel mouth
          <rect x="22" y="34" width="20" height="4" fill={colors.mouth} />
        ) : mood === 'celebrating' ? (
          // Big laughing grin mouth
          <rect x="22" y="33" width="20" height="6" fill={colors.mouth} />
        ) : mood === 'active' ? (
          // Sine wave/pulse mouth
          <>
            <rect x="22" y="34" width="4" height="4" fill={colors.mouth} />
            <rect x="26" y="32" width="4" height="4" fill={colors.mouth} />
            <rect x="30" y="34" width="4" height="4" fill={colors.mouth} />
            <rect x="34" y="32" width="4" height="4" fill={colors.mouth} />
            <rect x="38" y="34" width="4" height="4" fill={colors.mouth} />
          </>
        ) : mood === 'explaining' ? (
          // Talking pulsing mouth
          <rect x="24" y="33" width="16" height="5" fill={colors.mouth} className="talk-animation" />
        ) : mood === 'thinking' ? (
          // Small O-shape thinking mouth
          <rect x="30" y="34" width="4" height="4" stroke={colors.mouth} strokeWidth="1.5" />
        ) : mood === 'error' ? (
          // Downturned sad zig-zag mouth
          <>
            <rect x="24" y="35" width="4" height="2" fill={colors.mouth} />
            <rect x="28" y="34" width="4" height="2" fill={colors.mouth} />
            <rect x="32" y="34" width="4" height="2" fill={colors.mouth} />
            <rect x="36" y="35" width="4" height="2" fill={colors.mouth} />
          </>
        ) : (
          // Straight pixel block mouth (neutral)
          <rect x="24" y="34" width="16" height="3" fill={colors.mouth} />
        )}

        {/* Cheeks (subtle blush) */}
        <rect x="14" y="32" width="4" height="2" fill={colors.cheek} opacity={mood === 'error' ? '0.1' : '0.6'} />
        <rect x="46" y="32" width="4" height="2" fill={colors.cheek} opacity={mood === 'error' ? '0.1' : '0.6'} />

        {/* Screws / Highlights on Head */}
        <rect x="10" y="14" width="2" height="2" fill={colors.screws} opacity="0.5" />
        <rect x="52" y="14" width="2" height="2" fill={colors.screws} opacity="0.5" />
        <rect x="10" y="48" width="2" height="2" fill="#000000" />
        <rect x="52" y="48" width="2" height="2" fill="#000000" />

        {/* Bottom Grill/Vent lines */}
        <rect x="18" y="46" width="28" height="2" fill="#000000" />
        <rect x="22" y="49" width="20" height="2" fill="#000000" />
      </g>
    </svg>
  );
}
