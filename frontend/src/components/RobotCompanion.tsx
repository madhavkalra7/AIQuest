interface RobotCompanionProps {
  className?: string;
  size?: number;
  mood?: 'happy' | 'neutral' | 'active' | 'thinking' | 'celebrating' | 'error' | 'explaining';
}

export default function RobotCompanion({ className = '', size = 64, mood = 'neutral' }: RobotCompanionProps) {
  // SVG drawing of a chunky brutalist pixel-art robot face with custom animations
  const getScreenBg = () => {
    if (mood === 'error') return '#300808';
    if (mood === 'thinking') return '#071822';
    return '#000000';
  };

  const getScreenBorder = () => {
    if (mood === 'error') return '#ff0055';
    if (mood === 'thinking') return '#00f0ff';
    if (mood === 'celebrating') return '#39ff14';
    return '#00f0ff';
  };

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
      <rect x="30" y="6" width="4" height="6" fill={mood === 'error' ? '#ff0055' : '#9d4edd'} stroke="#000000" strokeWidth="2" />
      <rect x="28" y="2" width="8" height="4" fill={mood === 'thinking' ? '#00f0ff' : '#ff007f'} stroke="#000000" strokeWidth="2" />
      
      {/* Ears */}
      <rect x="4" y="26" width="4" height="12" fill="#00f0ff" stroke="#000000" strokeWidth="2" />
      <rect x="56" y="26" width="4" height="12" fill="#00f0ff" stroke="#000000" strokeWidth="2" />

      {/* Main Metal Head */}
      <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
        <rect x="8" y="12" width="48" height="40" fill="#20293a" stroke="#000000" strokeWidth="3" />

        {/* Neon Screen Area */}
        <rect x="12" y="16" width="40" height="26" fill={getScreenBg()} stroke={getScreenBorder()} strokeWidth="2" />

        {/* Screen Grid Overlay (subtle Scanlines) */}
        <line x1="12" y1="20" x2="52" y2="20" stroke={getScreenBorder()} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="24" x2="52" y2="24" stroke={getScreenBorder()} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="28" x2="52" y2="28" stroke={getScreenBorder()} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="32" x2="52" y2="32" stroke={getScreenBorder()} strokeWidth="0.5" opacity="0.3" />
        <line x1="12" y1="36" x2="52" y2="36" stroke={getScreenBorder()} strokeWidth="0.5" opacity="0.3" />

        {/* Eyes (Pixel blocks) */}
        {(mood === 'happy' || mood === 'celebrating') && (
          <>
            {/* Left Eye: Happy Arc ^ */}
            <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
              <rect x="18" y="22" width="8" height="4" fill="#39ff14" />
              <rect x="16" y="26" width="2" height="4" fill="#39ff14" />
              <rect x="26" y="26" width="2" height="4" fill="#39ff14" />
            </g>
            
            {/* Right Eye: Happy Arc ^ */}
            <g className={mood === 'celebrating' ? 'bob-animation' : ''}>
              <rect x="38" y="22" width="8" height="4" fill="#39ff14" />
              <rect x="36" y="26" width="2" height="4" fill="#39ff14" />
              <rect x="46" y="26" width="2" height="4" fill="#39ff14" />
            </g>
          </>
        )}

        {mood === 'neutral' && (
          <g className="blink-animation">
            {/* Left Eye: Square block */}
            <rect x="18" y="22" width="8" height="6" fill="#39ff14" stroke="#000000" strokeWidth="1" />
            {/* Right Eye: Square block */}
            <rect x="38" y="22" width="8" height="6" fill="#39ff14" stroke="#000000" strokeWidth="1" />
          </g>
        )}

        {mood === 'explaining' && (
          <g className="blink-animation">
            {/* Left Eye: Square cyan block */}
            <rect x="18" y="22" width="8" height="6" fill="#00f0ff" stroke="#000000" strokeWidth="1" />
            {/* Right Eye: Square cyan block */}
            <rect x="38" y="22" width="8" height="6" fill="#00f0ff" stroke="#000000" strokeWidth="1" />
          </g>
        )}

        {mood === 'active' && (
          <>
            {/* Left Eye: Glowing Purple Cross */}
            <rect x="20" y="20" width="4" height="10" fill="#9d4edd" />
            <rect x="17" y="23" width="10" height="4" fill="#9d4edd" />
            
            {/* Right Eye: Glowing Purple Cross */}
            <rect x="40" y="20" width="4" height="10" fill="#9d4edd" />
            <rect x="37" y="23" width="10" height="4" fill="#9d4edd" />
          </>
        )}

        {mood === 'thinking' && (
          <>
            {/* Left Eye: Spinning dotted loader circle */}
            <g className="gear-spin">
              <rect x="20" y="22" width="4" height="2" fill="#00f0ff" />
              <rect x="22" y="24" width="2" height="4" fill="#00f0ff" />
              <rect x="20" y="27" width="4" height="2" fill="#00f0ff" />
              <rect x="18" y="24" width="2" height="4" fill="#00f0ff" />
            </g>
            {/* Right Eye: Spinning dotted loader circle */}
            <g className="gear-spin-right">
              <rect x="40" y="22" width="4" height="2" fill="#00f0ff" />
              <rect x="42" y="24" width="2" height="4" fill="#00f0ff" />
              <rect x="40" y="27" width="4" height="2" fill="#00f0ff" />
              <rect x="38" y="24" width="2" height="4" fill="#00f0ff" />
            </g>
          </>
        )}

        {mood === 'error' && (
          <>
            {/* Left Eye: Red cross X */}
            <line x1="18" y1="22" x2="26" y2="28" stroke="#ff0055" strokeWidth="2.5" strokeLinecap="square" />
            <line x1="26" y1="22" x2="18" y2="28" stroke="#ff0055" strokeWidth="2.5" strokeLinecap="square" />

            {/* Right Eye: Red cross X */}
            <line x1="38" y1="22" x2="46" y2="28" stroke="#ff0055" strokeWidth="2.5" strokeLinecap="square" />
            <line x1="46" y1="22" x2="38" y2="28" stroke="#ff0055" strokeWidth="2.5" strokeLinecap="square" />
          </>
        )}

        {/* Mouth */}
        {mood === 'happy' ? (
          // Grinning pixel mouth
          <rect x="22" y="34" width="20" height="4" fill="#ff007f" />
        ) : mood === 'celebrating' ? (
          // Big laughing grin mouth
          <rect x="22" y="33" width="20" height="6" fill="#ff007f" />
        ) : mood === 'active' ? (
          // Sine wave/pulse mouth
          <>
            <rect x="22" y="34" width="4" height="4" fill="#ff007f" />
            <rect x="26" y="32" width="4" height="4" fill="#ff007f" />
            <rect x="30" y="34" width="4" height="4" fill="#ff007f" />
            <rect x="34" y="32" width="4" height="4" fill="#ff007f" />
            <rect x="38" y="34" width="4" height="4" fill="#ff007f" />
          </>
        ) : mood === 'explaining' ? (
          // Talking pulsing mouth
          <rect x="24" y="33" width="16" height="5" fill="#00f0ff" className="talk-animation" />
        ) : mood === 'thinking' ? (
          // Small O-shape thinking mouth
          <rect x="30" y="34" width="4" height="4" stroke="#ff007f" strokeWidth="1.5" />
        ) : mood === 'error' ? (
          // Downturned sad zig-zag mouth
          <>
            <rect x="24" y="35" width="4" height="2" fill="#ff0055" />
            <rect x="28" y="34" width="4" height="2" fill="#ff0055" />
            <rect x="32" y="34" width="4" height="2" fill="#ff0055" />
            <rect x="36" y="35" width="4" height="2" fill="#ff0055" />
          </>
        ) : (
          // Straight pixel block mouth (neutral)
          <rect x="24" y="34" width="16" height="3" fill="#ff007f" />
        )}

        {/* Cheeks (subtle blush) */}
        <rect x="14" y="32" width="4" height="2" fill="#ff007f" opacity={mood === 'error' ? '0.1' : '0.6'} />
        <rect x="46" y="32" width="4" height="2" fill="#ff007f" opacity={mood === 'error' ? '0.1' : '0.6'} />

        {/* Screws / Highlights on Head */}
        <rect x="10" y="14" width="2" height="2" fill="#ffffff" opacity="0.5" />
        <rect x="52" y="14" width="2" height="2" fill="#ffffff" opacity="0.5" />
        <rect x="10" y="48" width="2" height="2" fill="#000000" />
        <rect x="52" y="48" width="2" height="2" fill="#000000" />

        {/* Bottom Grill/Vent lines */}
        <rect x="18" y="46" width="28" height="2" fill="#000000" />
        <rect x="22" y="49" width="20" height="2" fill="#000000" />
      </g>
    </svg>
  );
}
