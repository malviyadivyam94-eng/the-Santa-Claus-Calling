interface SantaAvatarProps {
  mode: 'idle' | 'ringing' | 'speaking' | 'listening' | 'thinking';
  size?: 'lg' | 'md' | 'sm';
}

const WAVE_BARS = [0.45, 0.85, 0.65, 1, 0.72, 0.92, 0.52, 0.8, 0.6];

export function SantaAvatar({ mode, size = 'lg' }: SantaAvatarProps) {
  const sizeClasses =
    size === 'sm'
      ? 'w-20 h-20'
      : size === 'md'
        ? 'w-32 h-32 sm:w-36 sm:h-36'
        : 'w-36 h-36 sm:w-44 sm:h-44';

  const isRinging = mode === 'ringing';
  const isSpeaking = mode === 'speaking';
  const isListening = mode === 'listening';
  const isThinking = mode === 'thinking';

  return (
    <div className="relative flex items-center justify-center">
      {/* Concentric Gold Ripples during Ringing */}
      {isRinging && (
        <>
          <span
            aria-hidden="true"
            className="animate-gold-ripple absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full border border-[#D4AF37]/60"
          />
          <span
            aria-hidden="true"
            style={{ animationDelay: '0.7s' }}
            className="animate-gold-ripple absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full border border-[#D4AF37]/45"
          />
          <span
            aria-hidden="true"
            style={{ animationDelay: '1.4s' }}
            className="animate-gold-ripple absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full border border-[#D4AF37]/30"
          />
        </>
      )}

      {/* Soft Aura Ring during Speaking or Listening */}
      {(isSpeaking || isListening || mode === 'idle') && (
        <span
          aria-hidden="true"
          className={`absolute rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'h-44 w-44 sm:h-52 sm:w-52 bg-[#D4AF37]/15 blur-xl scale-105'
              : isListening
                ? 'h-40 w-40 sm:h-48 sm:w-48 border border-emerald-400/35 bg-emerald-500/5'
                : 'h-40 w-40 sm:h-48 sm:w-48 bg-[#D4AF37]/10 blur-lg'
          }`}
        />
      )}

      {/* Thinking Gold Orbit Arc */}
      {isThinking && (
        <span
          aria-hidden="true"
          className="animate-spin-slow absolute h-40 w-40 sm:h-44 sm:w-44 rounded-full border-2 border-transparent border-t-[#D4AF37] border-r-[#D4AF37]/40"
        />
      )}

      {/* Main Circular Medallion */}
      <div
        className={`relative ${sizeClasses} rounded-full p-[3px] shadow-[0_0_36px_rgba(212,175,55,0.22)] transition-transform duration-300 ${
          isSpeaking ? 'scale-[1.03]' : 'scale-100'
        }`}
        style={{
          background: 'linear-gradient(145deg, #F3DE8A 0%, #D4AF37 50%, #8C6A15 100%)',
        }}
      >
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#131722]">
          {/* Custom Luxury Inline SVG Santa Portrait */}
          <svg
            viewBox="0 0 200 200"
            className="h-full w-full"
            role="img"
            aria-label="Santa Claus"
          >
            <defs>
              <radialGradient id="santaBg" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#262D40" />
                <stop offset="100%" stopColor="#0E111A" />
              </radialGradient>
              <linearGradient id="santaHat" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C82333" />
                <stop offset="100%" stopColor="#7C111C" />
              </linearGradient>
              <linearGradient id="santaSuit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B81D2B" />
                <stop offset="100%" stopColor="#6E0E17" />
              </linearGradient>
              <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F5E29C" />
                <stop offset="100%" stopColor="#C49A2B" />
              </linearGradient>
            </defs>

            <rect width="200" height="200" fill="url(#santaBg)" />

            {/* Subtle stars */}
            <circle cx="38" cy="44" r="1.6" fill="#F5E29C" opacity="0.7" />
            <circle cx="162" cy="52" r="2" fill="#F5E29C" opacity="0.8" />
            <circle cx="48" cy="110" r="1.3" fill="#F5E29C" opacity="0.45" />
            <circle cx="156" cy="102" r="1.4" fill="#F5E29C" opacity="0.5" />

            {/* Coat Shoulders */}
            <path d="M26 200 C32 152, 62 140, 100 140 C138 140, 168 152, 174 200 Z" fill="url(#santaSuit)" />
            {/* Gold coat buttons & collar trim */}
            <path d="M58 150 Q100 170 142 150" fill="none" stroke="url(#goldTrim)" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="100" cy="175" r="3.5" fill="url(#goldTrim)" />
            <circle cx="100" cy="191" r="3.5" fill="url(#goldTrim)" />

            {/* Ears */}
            <circle cx="56" cy="96" r="10" fill="#F2C6A7" />
            <circle cx="144" cy="96" r="10" fill="#F2C6A7" />

            {/* Face */}
            <ellipse cx="100" cy="96" rx="42" ry="40" fill="#F7D2B6" />

            {/* Rosy Cheeks */}
            <ellipse cx="74" cy="103" rx="9" ry="5.5" fill="#E88B84" opacity="0.48" />
            <ellipse cx="126" cy="103" rx="9" ry="5.5" fill="#E88B84" opacity="0.48" />

            {/* Warm Smiling Eyes */}
            <path d="M77 89 Q84 82 91 89" fill="none" stroke="#2D2322" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M109 89 Q116 82 123 89" fill="none" stroke="#2D2322" strokeWidth="3.4" strokeLinecap="round" />

            {/* Glasses (thin gold wire rims) */}
            <circle cx="84" cy="89" r="11" fill="none" stroke="#D4AF37" strokeWidth="1.8" opacity="0.85" />
            <circle cx="116" cy="89" r="11" fill="none" stroke="#D4AF37" strokeWidth="1.8" opacity="0.85" />
            <line x1="95" y1="89" x2="105" y2="89" stroke="#D4AF37" strokeWidth="1.8" opacity="0.85" />

            {/* Eyebrows */}
            <path d="M72 76 Q84 71 93 76" fill="none" stroke="#F8F5EE" strokeWidth="4.8" strokeLinecap="round" />
            <path d="M107 76 Q116 71 128 76" fill="none" stroke="#F8F5EE" strokeWidth="4.8" strokeLinecap="round" />

            {/* Nose */}
            <ellipse cx="100" cy="98" rx="8" ry="6.5" fill="#EAA596" />

            {/* Full White Beard */}
            <path
              d="M57 100 C54 134, 72 162, 100 165 C128 162, 146 134, 143 100 C134 112, 120 116, 100 116 C80 116, 66 112, 57 100 Z"
              fill="#F8F5EE"
            />
            <path
              d="M66 122 C74 148, 88 158, 100 160 C112 158, 126 148, 134 122"
              fill="none"
              stroke="#E6E0D3"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Mustache */}
            <path
              d="M100 105 C91 101, 74 104, 67 113 C77 118, 92 115, 100 110 C108 115, 123 118, 133 113 C126 104, 109 101, 100 105 Z"
              fill="#FFFFFF"
            />

            {/* Cheerful Smile */}
            <path
              d="M91 116 Q100 123 109 116"
              fill="none"
              stroke="#8B2D33"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Santa Hat */}
            <path
              d="M54 68 C60 32, 92 18, 134 26 C149 29, 158 42, 156 54 C144 46, 132 48, 122 54 C104 50, 74 52, 54 68 Z"
              fill="url(#santaHat)"
            />
            {/* Hat Fur Trim */}
            <rect x="49" y="59" width="102" height="17" rx="8.5" fill="#F8F5EE" />
            {/* Pom-pom */}
            <circle cx="156" cy="54" r="10" fill="#F8F5EE" />
          </svg>
        </div>
      </div>

      {/* Reactive Voice Waveform Pill below Avatar when Santa is speaking */}
      {isSpeaking && (
        <div
          aria-hidden="true"
          className="absolute -bottom-3 flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#121622]/95 px-3 py-1.5 shadow-lg"
        >
          {WAVE_BARS.map((height, idx) => (
            <span
              key={idx}
              style={{
                height: `${Math.round(height * 16)}px`,
                animationDelay: `${idx * 0.08}s`,
              }}
              className="animate-voice-bar w-[3px] rounded-full bg-[#D4AF37]"
            />
          ))}
        </div>
      )}
    </div>
  );
}
