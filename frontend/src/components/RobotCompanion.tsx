interface RobotCompanionProps {
  className?: string;
  size?: number;
  mood?: 'happy' | 'neutral' | 'active';
}

export default function RobotCompanion({ className = '', size = 64, mood = 'neutral' }: RobotCompanionProps) {
  // SVG drawing of a chunky brutalist pixel-art robot face
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 64 64" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} select-none`}
    >
      {/* Background container grid lines (subtle retro feel) */}
      <rect width="64" height="64" fill="#0b0f19" />
      
      {/* Outer black border frame */}
      <rect x="2" y="2" width="60" height="60" stroke="#000000" strokeWidth="3" />
      
      {/* Antenna */}
      <rect x="30" y="6" width="4" height="6" fill="#9d4edd" stroke="#000000" strokeWidth="2" />
      <rect x="28" y="2" width="8" height="4" fill="#ff007f" stroke="#000000" strokeWidth="2" />
      
      {/* Ears */}
      <rect x="4" y="26" width="4" height="12" fill="#00f0ff" stroke="#000000" strokeWidth="2" />
      <rect x="56" y="26" width="4" height="12" fill="#00f0ff" stroke="#000000" strokeWidth="2" />

      {/* Main Metal Head */}
      <rect x="8" y="12" width="48" height="40" fill="#20293a" stroke="#000000" strokeWidth="3" />

      {/* Neon Screen Area */}
      <rect x="12" y="16" width="40" height="26" fill="#000000" stroke="#00f0ff" strokeWidth="2" />

      {/* Screen Grid Overlay (subtle Scanlines) */}
      <line x1="12" y1="20" x2="52" y2="20" stroke="#00f0ff" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="24" x2="52" y2="24" stroke="#00f0ff" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="28" x2="52" y2="28" stroke="#00f0ff" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="32" x2="52" y2="32" stroke="#00f0ff" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="36" x2="52" y2="36" stroke="#00f0ff" strokeWidth="0.5" opacity="0.3" />

      {/* Eyes (Pixel blocks) */}
      {mood === 'happy' && (
        <>
          {/* Left Eye: Happy Arc ^ */}
          <rect x="18" y="22" width="8" height="4" fill="#39ff14" />
          <rect x="16" y="26" width="2" height="4" fill="#39ff14" />
          <rect x="26" y="26" width="2" height="4" fill="#39ff14" />
          
          {/* Right Eye: Happy Arc ^ */}
          <rect x="38" y="22" width="8" height="4" fill="#39ff14" />
          <rect x="36" y="26" width="2" height="4" fill="#39ff14" />
          <rect x="46" y="26" width="2" height="4" fill="#39ff14" />
        </>
      )}

      {mood === 'neutral' && (
        <>
          {/* Left Eye: Square block */}
          <rect x="18" y="22" width="8" height="6" fill="#39ff14" stroke="#000000" strokeWidth="1" />
          {/* Right Eye: Square block */}
          <rect x="38" y="22" width="8" height="6" fill="#39ff14" stroke="#000000" strokeWidth="1" />
        </>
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

      {/* Mouth */}
      {mood === 'happy' ? (
        // Grinning pixel mouth
        <rect x="22" y="34" width="20" height="4" fill="#ff007f" />
      ) : mood === 'active' ? (
        // Sine wave/pulse mouth
        <>
          <rect x="22" y="34" width="4" height="4" fill="#ff007f" />
          <rect x="26" y="32" width="4" height="4" fill="#ff007f" />
          <rect x="30" y="34" width="4" height="4" fill="#ff007f" />
          <rect x="34" y="32" width="4" height="4" fill="#ff007f" />
          <rect x="38" y="34" width="4" height="4" fill="#ff007f" />
        </>
      ) : (
        // Straight pixel block mouth
        <rect x="24" y="34" width="16" height="3" fill="#ff007f" />
      )}

      {/* Cheeks (subtle blush) */}
      <rect x="14" y="32" width="4" height="2" fill="#ff007f" opacity="0.6" />
      <rect x="46" y="32" width="4" height="2" fill="#ff007f" opacity="0.6" />

      {/* Screws / Highlights on Head */}
      <rect x="10" y="14" width="2" height="2" fill="#ffffff" opacity="0.5" />
      <rect x="52" y="14" width="2" height="2" fill="#ffffff" opacity="0.5" />
      <rect x="10" y="48" width="2" height="2" fill="#000000" />
      <rect x="52" y="48" width="2" height="2" fill="#000000" />

      {/* Bottom Grill/Vent lines */}
      <rect x="18" y="46" width="28" height="2" fill="#000000" />
      <rect x="22" y="49" width="20" height="2" fill="#000000" />
    </svg>
  );
}
