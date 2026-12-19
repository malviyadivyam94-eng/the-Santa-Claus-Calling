import { PhoneOff } from 'lucide-react';
import { SantaAvatar } from './SantaAvatar.tsx';

interface RingingScreenProps {
  onCancel: () => void;
}

export function RingingScreen({ onCancel }: RingingScreenProps) {
  return (
    <main className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col items-center justify-between px-6 py-8 sm:py-10">
      <header className="flex flex-col items-center text-center pt-2">
        <p className="text-xs font-medium tracking-widest text-[#D4AF37]/85 uppercase">
          Connecting Call
        </p>
      </header>

      <section className="flex flex-col items-center text-center gap-8 my-auto">
        <SantaAvatar mode="ringing" size="lg" />

        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F5EE]">
            Santa Claus
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#D4AF37]" role="status" aria-live="polite">
            रिंग जा रही है...
          </p>
        </div>
      </section>

      <footer className="flex flex-col items-center gap-2.5 pb-6">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel Call"
          className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-[0_10px_28px_rgba(225,29,72,0.42)] transition-transform duration-150 hover:from-rose-400 hover:to-red-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
        >
          <PhoneOff className="h-7 w-7" aria-hidden="true" />
        </button>
        <span className="text-xs font-medium text-[#C8C1B4]">Cancel</span>
      </footer>
    </main>
  );
}
