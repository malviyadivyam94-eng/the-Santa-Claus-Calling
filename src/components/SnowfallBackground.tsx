import type { CSSProperties } from 'react';

interface FlakeConfig {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
}

const SNOWFLAKES: FlakeConfig[] = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${((i * 37 + 11) % 96) + 2}%`,
  size: (i % 3) + 2,
  duration: `${10 + (i % 7) * 2.1}s`,
  delay: `${-((i * 1.3) % 14)}s`,
  drift: `${i % 2 === 0 ? 18 : -16}px`,
  opacity: 0.16 + (i % 4) * 0.11,
}));

export function SnowfallBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0B0D13]"
    >
      {/* Subtle midnight radial ambient glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(212, 175, 55, 0.11) 0%, rgba(128, 22, 28, 0.08) 38%, rgba(11, 13, 19, 0) 72%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 88%, rgba(212, 175, 55, 0.06) 0%, rgba(11, 13, 19, 0) 58%)',
        }}
      />

      {/* Lightweight CSS Snowflakes */}
      {SNOWFLAKES.map((flake) => {
        const style = {
          left: flake.left,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          '--snow-duration': flake.duration,
          '--snow-delay': flake.delay,
          '--snow-drift': flake.drift,
          '--snow-opacity': flake.opacity,
        } as CSSProperties;

        return (
          <span
            key={flake.id}
            style={style}
            className="animate-snowfall absolute top-0 rounded-full bg-[#F8F5EE]"
          />
        );
      })}
    </div>
  );
}
