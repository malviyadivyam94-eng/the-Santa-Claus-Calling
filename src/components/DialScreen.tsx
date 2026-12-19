import { Phone } from 'lucide-react';
import { SantaAvatar } from './SantaAvatar.tsx';

interface DialScreenProps {
  onCallSanta: () => void;
}

export function DialScreen({ onCallSanta }: DialScreenProps) {
  return (
    <main className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col items-center justify-between px-6 py-8 sm:py-10">
      {/* Top subtle location line */}
      <header className="flex flex-col items-center text-center pt-2">
        <p className="text-xs font-medium tracking-widest text-[#D4AF37]/80 uppercase">
          North Pole Direct Line
        </p>
      </header>

      {/* Center Focal Anchor: Santa Avatar + Title */}
      <section className="flex flex-col items-center text-center gap-6 my-auto">
        <SantaAvatar mode="idle" size="lg" />

        <div className="space-y-2.5 max-w-sm">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F5EE] [text-wrap:balance]">
            Santa Claus 🎅
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#E7DFCD]">
            कॉल करें और अपनी विश बताएं
          </p>
          <p className="text-xs sm:text-sm text-[#A9A295]">
            लाइव हिंदी वॉइस कॉल · दिल की बात सांता से कहें
          </p>
        </div>
      </section>

      {/* Bottom Thumb-Zone Primary Call CTA */}
      <footer className="flex flex-col items-center gap-3 pb-4 sm:pb-6 w-full">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-call-pulse absolute h-20 w-52 rounded-full bg-emerald-500/35"
          />
          <button
            type="button"
            onClick={onCallSanta}
            className="relative flex min-h-[64px] min-w-[216px] items-center justify-center gap-3 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 px-8 py-4 text-base font-semibold text-white shadow-[0_12px_32px_rgba(16,185,129,0.38)] transition-transform duration-150 hover:from-emerald-400 hover:to-emerald-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D13] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Phone className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>Call Santa</span>
          </button>
        </div>
        <p className="text-xs text-[#8D8679]">
          ऑडियो और माइक्रोफ़ोन की अनुमति के लिए तैयार रहें
        </p>
      </footer>
    </main>
  );
}
