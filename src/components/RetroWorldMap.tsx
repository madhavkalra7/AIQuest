interface RetroWorldMapProps {
  className?: string;
  activeWorld?: number;
  isDark?: boolean;
}

export default function RetroWorldMap({ className = '', activeWorld = 1, isDark = true }: RetroWorldMapProps) {
  // SVG drawing of a 16-bit themed level selection map
  const bgFill = isDark ? '#0b0f19' : '#ffffff';
  const gridStroke = isDark ? '#1f293d' : '#e2e8f0';
  const labelColor = isDark ? '#ffffff' : '#1e293b';
  const inactiveNodeFill = isDark ? '#1f293d' : '#f1f5f9';

  return (
    <svg 
      viewBox="0 0 800 400" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} border-5 border-black select-none w-full h-full`}
      style={{ backgroundColor: bgFill }}
    >
      {/* Grid overlay for cyberpunk arcade style */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={gridStroke} strokeWidth="1" />
        </pattern>
        <linearGradient id="neonGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9d4edd" />
          <stop offset="100%" stopColor="#00f0ff" />
        </linearGradient>
      </defs>
      
      {/* Background Grid Pattern */}
      <rect width="800" height="400" fill="url(#grid)" />
      
      {/* Decorative stars / pixel dots */}
      <rect x="80" y="60" width="4" height="4" fill={isDark ? '#ffffff' : '#000000'} opacity="0.4" />
      <rect x="230" y="40" width="6" height="6" fill="#00f0ff" opacity="0.5" />
      <rect x="140" y="180" width="4" height="4" fill="#ff007f" opacity="0.4" />
      <rect x="420" y="80" width="4" height="4" fill={isDark ? '#ffffff' : '#000000'} opacity="0.3" />
      <rect x="670" y="70" width="6" height="6" fill="#39ff14" opacity="0.5" />
      <rect x="730" y="240" width="4" height="4" fill={isDark ? '#ffffff' : '#000000'} opacity="0.4" />
      <rect x="580" y="320" width="4" height="4" fill="#9d4edd" opacity="0.4" />
      <rect x="310" y="350" width="6" height="6" fill="#00f0ff" opacity="0.3" />

      {/* Connection Tracks (Neon grid lines) */}
      {/* Path 1 -> 2 */}
      <path d="M 120 280 L 220 180" stroke="#ff007f" strokeWidth="4" strokeDasharray="6 6" />
      {/* Path 2 -> 3 */}
      <path d="M 220 180 L 340 240" stroke="#9d4edd" strokeWidth="4" />
      {/* Path 3 -> 4 */}
      <path d="M 340 240 L 460 140" stroke="#00f0ff" strokeWidth="4" strokeDasharray="8 4" />
      {/* Path 4 -> 5 */}
      <path d="M 460 140 L 580 220" stroke="#39ff14" strokeWidth="4" />
      {/* Path 5 -> 6 */}
      <path d="M 580 220 L 680 120" stroke="#ff007f" strokeWidth="4" strokeDasharray="6 6" />
      {/* Path 6 -> 7 */}
      <path d="M 680 120 L 720 250" stroke="#00f0ff" strokeWidth="4" />

      {/* Level Nodes */}
      
      {/* World 1 Node */}
      <g transform="translate(120, 280)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 1 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 1 ? '#39ff14' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#39ff14" opacity={activeWorld >= 1 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W1</text>
        <text x="0" y="45" fill="#39ff14" fontSize="10" fontFamily="Space Mono" textAnchor="middle">PROMPTS</text>
      </g>

      {/* World 2 Node */}
      <g transform="translate(220, 180)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 2 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 2 ? '#9d4edd' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#9d4edd" opacity={activeWorld >= 2 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W2</text>
        <text x="0" y="45" fill="#9d4edd" fontSize="10" fontFamily="Space Mono" textAnchor="middle">CHATS</text>
      </g>

      {/* World 3 Node */}
      <g transform="translate(340, 240)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 3 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 3 ? '#00f0ff' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#00f0ff" opacity={activeWorld >= 3 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W3</text>
        <text x="0" y="45" fill="#00f0ff" fontSize="10" fontFamily="Space Mono" textAnchor="middle">MEMORY</text>
      </g>

      {/* World 4 Node */}
      <g transform="translate(460, 140)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 4 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 4 ? '#ff007f' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#ff007f" opacity={activeWorld >= 4 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W4</text>
        <text x="0" y="45" fill="#ff007f" fontSize="10" fontFamily="Space Mono" textAnchor="middle">TOOLS</text>
      </g>

      {/* World 5 Node */}
      <g transform="translate(580, 220)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 5 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 5 ? '#39ff14' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#39ff14" opacity={activeWorld >= 5 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W5</text>
        <text x="0" y="45" fill="#39ff14" fontSize="10" fontFamily="Space Mono" textAnchor="middle">AGENTS</text>
      </g>

      {/* World 6 Node */}
      <g transform="translate(680, 120)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 6 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 6 ? '#9d4edd' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#9d4edd" opacity={activeWorld >= 6 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W6</text>
        <text x="0" y="45" fill="#9d4edd" fontSize="10" fontFamily="Space Mono" textAnchor="middle">FACTORY</text>
      </g>

      {/* World 7 Node */}
      <g transform="translate(720, 250)">
        <rect x="-30" y="-30" width="60" height="60" fill={activeWorld >= 7 ? bgFill : inactiveNodeFill} stroke={activeWorld >= 7 ? '#00f0ff' : '#000000'} strokeWidth="3" />
        <rect x="-24" y="-24" width="48" height="48" fill="#00f0ff" opacity={activeWorld >= 7 ? '0.2' : '0.05'} />
        <text x="0" y="5" fill={labelColor} fontSize="14" fontFamily="Space Mono" textAnchor="middle" fontWeight="bold">W7</text>
        <text x="0" y="45" fill="#00f0ff" fontSize="10" fontFamily="Space Mono" textAnchor="middle">STARTUP</text>
      </g>

      {/* Glowing boundary frame */}
      <rect x="5" y="5" width="790" height="390" stroke="url(#neonGlow)" strokeWidth="3" opacity="0.8" />
    </svg>
  );
}
