interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Neon-blue Android mascot paired with a sealed letter envelope (without heart).
 */
export function AndroidEnvelopeLogo({size = 28, className = ''}: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo Android con sobre azul neón"
      className={className}
    >
      <defs>
        <linearGradient id="neonBlueGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="50%" stopColor="#00E5FF" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <filter id="neonBlueGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#neonBlueGlow)">
        {/* Android Antennas */}
        <line x1="17" y1="7" x2="20" y2="11.5" stroke="#00E5FF" strokeWidth="2" strokeLinecap="round" />
        <line x1="31" y1="7" x2="28" y2="11.5" stroke="#00E5FF" strokeWidth="2" strokeLinecap="round" />

        {/* Android Dome Head peeking above envelope */}
        <path
          d="M15 20C15 14.4772 19.0294 10 24 10C28.9706 10 33 14.4772 33 20H15Z"
          fill="#061629"
          stroke="url(#neonBlueGrad)"
          strokeWidth="2"
        />
        <circle cx="20.5" cy="15.5" r="1.4" fill="#67E8F9" />
        <circle cx="27.5" cy="15.5" r="1.4" fill="#67E8F9" />

        {/* Sealed Envelope (clean geometric fold, no heart) */}
        <rect
          x="7"
          y="20"
          width="34"
          height="21"
          rx="4"
          fill="#051224"
          stroke="url(#neonBlueGrad)"
          strokeWidth="2.2"
        />
        <path
          d="M9 22L24 32.5L39 22"
          stroke="#67E8F9"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9 39L18.5 30.5M39 39L29.5 30.5"
          stroke="#0EA5E9"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Clean neon seal node at center of flap (no heart) */}
        <polygon
          points="24,29.5 26.5,32 24,34.5 21.5,32"
          fill="#00E5FF"
        />
      </g>
    </svg>
  );
}

/**
 * AI Star logo with fiery neon flame aura and radiant glow.
 */
export function AiFlameStarLogo({size = 24, className = ''}: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo estrella de IA en colores llama neón"
      className={className}
    >
      <defs>
        <linearGradient id="flameOuterGrad" x1="24" y1="3" x2="24" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE600" />
          <stop offset="45%" stopColor="#FF7A00" />
          <stop offset="100%" stopColor="#FF1E00" />
        </linearGradient>
        <linearGradient id="starCoreGrad" x1="24" y1="12" x2="24" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <filter id="flameNeonGlow" x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.6" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#flameNeonGlow)">
        {/* Outer Neon Flame Halo */}
        <path
          d="M24 4C27.5 11.2 35.8 14.6 38.5 22.8C40.8 29.8 36.2 42 24 43.5C11.8 42 7.2 29.8 9.5 22.8C11.4 17 16.5 14.2 19.2 10.6C20.2 14.2 22.1 15.6 22.1 15.6C22.1 15.6 21.8 9.2 24 4Z"
          fill="#240800"
          fillOpacity="0.65"
          stroke="url(#flameOuterGrad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* 4-point Radiant AI Star */}
        <path
          d="M24 12.5L27.2 22.2L37 25.4L27.2 28.6L24 38.3L20.8 28.6L11 25.4L20.8 22.2L24 12.5Z"
          fill="url(#starCoreGrad)"
          stroke="#FFF7ED"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Secondary Sparkle Flame Accents */}
        <circle cx="34.5" cy="14" r="1.6" fill="#FFD600" />
        <circle cx="13.5" cy="15.5" r="1.3" fill="#FF7A00" />
      </g>
    </svg>
  );
}

interface StarSparkleProps {
  size?: number;
  color?: string;
  className?: string;
}

/**
 * Crisp 4-point neon star sparkle for telemetry accents and background starlight.
 */
export function StarSparkle({
  size = 14,
  color = '#67E8F9',
  className = '',
}: StarSparkleProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`star-sparkle ${className}`}
    >
      <path
        d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Code-crafted neon brand centerpiece for chaTLD 💻💬 (pure SVG + CSS).
 */
export function ChaTldNeonBrand({className = ''}: {className?: string}) {
  return (
    <div
      data-testid="chatld-neon-brand"
      className={`relative w-full rounded-xl bg-gradient-to-b from-[#041320] via-[#051828] to-[#030A14] border border-[#00E5FF]/40 p-5 sm:p-6 flex flex-col items-center justify-center text-center gap-4 overflow-hidden ${className}`}
    >
      {/* Subtle Neon Matrix Grid Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0,229,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(57,255,20,0.18) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* SVG Cyber Ring + Laptop + Chat Bubble Emblem */}
      <svg
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Emblema neón chaTLD con laptop y burbuja de chat"
        className="relative z-10 w-44 h-44 sm:w-52 sm:h-52 drop-shadow-[0_0_22px_rgba(0,229,255,0.35)]"
      >
        <defs>
          <linearGradient id="chatldRingGrad" x1="20" y1="20" x2="200" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#39FF14" />
            <stop offset="50%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
          <linearGradient id="chatldScreenGrad" x1="65" y1="78" x2="155" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#07243A" />
            <stop offset="100%" stopColor="#041222" />
          </linearGradient>
          <filter id="chatldNeonGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3" result="glowBlur" />
            <feMerge>
              <feMergeNode in="glowBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer Circuit Halo */}
        <circle
          cx="110"
          cy="110"
          r="94"
          stroke="url(#chatldRingGrad)"
          strokeWidth="3"
          strokeDasharray="18 6 4 6"
          filter="url(#chatldNeonGlow)"
        />
        <circle
          cx="110"
          cy="110"
          r="80"
          fill="#030D19"
          fillOpacity="0.92"
          stroke="#00E5FF"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Cardinal Cyber Nodes */}
        <circle cx="110" cy="16" r="4.5" fill="#39FF14" />
        <circle cx="204" cy="110" r="4.5" fill="#00E5FF" />
        <circle cx="110" cy="204" r="4.5" fill="#39FF14" />
        <circle cx="16" cy="110" r="4.5" fill="#00E5FF" />

        {/* Central Neon Laptop Frame */}
        <g filter="url(#chatldNeonGlow)">
          <rect
            x="64"
            y="76"
            width="92"
            height="58"
            rx="7"
            fill="url(#chatldScreenGrad)"
            stroke="#00E5FF"
            strokeWidth="2.6"
          />
          {/* Laptop Screen Code Lines */}
          <line x1="76" y1="92" x2="112" y2="92" stroke="#39FF14" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="76" y1="103" x2="128" y2="103" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="76" y1="114" x2="104" y2="114" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
          {/* Laptop Base Deck */}
          <path
            d="M50 138H170L178 148C178 150.2 176.2 152 174 152H46C43.8 152 42 150.2 42 148L50 138Z"
            fill="#071E33"
            stroke="#39FF14"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="96" y="142" width="28" height="3.5" rx="1.75" fill="#00E5FF" />

          {/* Neon Chat Bubble Overlay */}
          <path
            d="M126 52H172C177.5 52 182 56.5 182 62V86C182 91.5 177.5 96 172 96H146L134 106V96H126C120.5 96 116 91.5 116 86V62C116 56.5 120.5 52 126 52Z"
            fill="#041926"
            stroke="#39FF14"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="137" cy="74" r="3.2" fill="#39FF14" />
          <circle cx="149" cy="74" r="3.2" fill="#00E5FF" />
          <circle cx="161" cy="74" r="3.2" fill="#FACC15" />
        </g>

        {/* Orbit Sparkles */}
        <path d="M52 54L54.5 60.5L61 63L54.5 65.5L52 72L49.5 65.5L43 63L49.5 60.5L52 54Z" fill="#FDE047" />
        <path d="M168 158L170 163L175 165L170 167L168 172L166 167L161 165L166 163L168 158Z" fill="#00E5FF" />
      </svg>

      {/* Neon Wordmark */}
      <div className="relative z-10 space-y-1.5">
        <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight flex items-center justify-center gap-2">
          <span className="neon-text-cyan">cha</span>
          <span className="neon-text-green -ml-2">TLD</span>
          <span aria-hidden="true" className="text-2xl sm:text-3xl drop-shadow-[0_0_10px_rgba(0,229,255,0.65)]">
            💻💬
          </span>
        </div>
        <p className="font-mono text-xs text-cyan-200 tracking-wide">
          ChaTLDS AI rBot ★ · Scaner★ · Biblioteca
        </p>
        <p className="font-mono text-[11px] text-[#39FF14]/90">
          scaner@muse.ai · @msndigital.com
        </p>
      </div>
    </div>
  );
}
