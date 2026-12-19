import { useState, type FormEvent } from 'react';
import {
  Captions,
  CaptionsOff,
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { CallState } from '../types/call.ts';
import { formatCallDuration } from '../utils/callStateMachine.ts';
import { SantaAvatar } from './SantaAvatar.tsx';

interface ActiveCallScreenProps {
  callState: Extract<CallState, 'SANTA_SPEAKING' | 'LISTENING' | 'THINKING'>;
  durationSeconds: number;
  isMuted: boolean;
  captionsEnabled: boolean;
  latestUserText: string;
  interimUserText: string;
  latestSantaText: string;
  micNotice: string | null;
  errorBanner: string | null;
  isTextSheetOpen: boolean;
  onToggleMute: () => void;
  onToggleCaptions: () => void;
  onOpenTextSheet: () => void;
  onCloseTextSheet: () => void;
  onSubmitTextWish: (text: string) => void;
  onTapToSpeak: () => void;
  onEndCall: () => void;
}

const QUICK_WISHES = [
  'मेरा नाम आरव है, सबको खुशियां और अच्छी सेहत मिले',
  'नए साल में मुझे अपने सपने पूरे करने की हिम्मत मिले',
  'मेरा परिवार हमेशा स्वस्थ और मुस्कुराता रहे',
];

export function ActiveCallScreen({
  callState,
  durationSeconds,
  isMuted,
  captionsEnabled,
  latestUserText,
  interimUserText,
  latestSantaText,
  micNotice,
  errorBanner,
  isTextSheetOpen,
  onToggleMute,
  onToggleCaptions,
  onOpenTextSheet,
  onCloseTextSheet,
  onSubmitTextWish,
  onTapToSpeak,
  onEndCall,
}: ActiveCallScreenProps) {
  const [typedWish, setTypedWish] = useState('');

  const statusText =
    callState === 'SANTA_SPEAKING'
      ? 'सांता बोल रहे हैं...'
      : callState === 'THINKING'
        ? 'सांता सोच रहे हैं...'
        : isMuted
          ? 'माइक म्यूट है'
          : 'सुन रहे हैं...';

  const avatarMode =
    callState === 'SANTA_SPEAKING'
      ? 'speaking'
      : callState === 'THINKING'
        ? 'thinking'
        : 'listening';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = typedWish.trim();
    if (!cleaned) return;
    setTypedWish('');
    onSubmitTextWish(cleaned);
  };

  const displayedUserCaption = interimUserText || latestUserText;

  return (
    <main className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col justify-between px-5 pt-5 pb-6 sm:py-7">
      {/* Header: Caller Name, Live Timer, and Dynamic Status */}
      <header className="flex flex-col items-center text-center gap-1.5 shrink-0">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F5EE]">
          Santa Claus
        </h1>
        <div className="flex items-center gap-2.5 text-sm">
          <span
            aria-label="Call duration"
            className="font-mono-tabular font-medium tracking-wider text-[#E7DFCD]"
          >
            {formatCallDuration(durationSeconds)}
          </span>
          <span aria-hidden="true" className="text-[#D4AF37]/60">
            ·
          </span>
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 font-medium text-[#D4AF37]"
          >
            {callState === 'SANTA_SPEAKING' ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : callState === 'THINKING' ? (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            ) : isMuted ? (
              <MicOff className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            ) : (
              <Mic className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            )}
            <span>{statusText}</span>
          </span>
        </div>
      </header>

      {/* Center Stage: Avatar + Tap to Speak + Live Captions */}
      <section className="flex flex-1 flex-col items-center justify-center gap-4 min-h-0 py-2">
        <SantaAvatar mode={avatarMode} size="md" />

        {/* Friendly Mic Notice or API Error */}
        {(micNotice || errorBanner) && (
          <div
            role="alert"
            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#171B26]/90 px-3.5 py-2 text-center text-xs leading-relaxed text-[#F3DE8A]"
          >
            {errorBanner || micNotice}
          </div>
        )}

        {/* Manual Mic Recovery / Interrupt Pill */}
        <button
          type="button"
          onClick={onTapToSpeak}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#161B28]/90 px-4 py-2 text-xs font-medium text-[#F5E29C] shadow-sm transition-all duration-150 hover:border-[#D4AF37] hover:bg-[#1E2434] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Mic className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          <span>बोलने के लिए टैप करें (Tap to Speak)</span>
        </button>

        {/* Live Frosted-Glass Captions */}
        {captionsEnabled && (
          <div
            aria-label="Live captions"
            className="w-full rounded-2xl border border-[#D4AF37]/20 bg-white/[0.05] px-4 py-3 backdrop-blur-md space-y-2 max-h-[155px] overflow-y-auto"
          >
            {displayedUserCaption && (
              <p className="text-xs sm:text-sm text-[#BFB8A9] leading-relaxed">
                <span className="font-semibold text-[#E8E2D4]">आप: </span>
                <span className={interimUserText ? 'italic opacity-80' : ''}>
                  {displayedUserCaption}
                </span>
              </p>
            )}
            {latestSantaText && (
              <p className="text-sm sm:text-[15px] text-[#F8F5EE] leading-relaxed">
                <span className="font-semibold text-[#D4AF37]">सांता: </span>
                <span>{latestSantaText}</span>
              </p>
            )}
          </div>
        )}
      </section>

      {/* Bottom Native Smartphone Call Controls */}
      <footer className="flex flex-col items-center gap-4 shrink-0 pt-2">
        <div className="grid grid-cols-3 gap-6 sm:gap-8">
          {/* Mute Mic */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute Mic' : 'Mute Mic'}
              aria-pressed={isMuted}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer ${
                isMuted
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : 'border-white/15 bg-white/[0.08] text-[#F8F5EE] hover:bg-white/[0.14]'
              }`}
            >
              {isMuted ? (
                <MicOff className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Mic className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
            <span className="text-[11px] font-medium text-[#C8C1B4] whitespace-nowrap">
              {isMuted ? 'Unmute' : 'Mute Mic'}
            </span>
          </div>

          {/* Captions Toggle */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleCaptions}
              aria-label={captionsEnabled ? 'Hide Captions' : 'Show Captions'}
              aria-pressed={captionsEnabled}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer ${
                captionsEnabled
                  ? 'border-[#D4AF37]/50 bg-[#D4AF37]/20 text-[#F5E29C]'
                  : 'border-white/15 bg-white/[0.08] text-[#F8F5EE] hover:bg-white/[0.14]'
              }`}
            >
              {captionsEnabled ? (
                <Captions className="h-6 w-6" aria-hidden="true" />
              ) : (
                <CaptionsOff className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
            <span className="text-[11px] font-medium text-[#C8C1B4] whitespace-nowrap">
              Captions
            </span>
          </div>

          {/* Type Wish */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenTextSheet}
              aria-label="Type Wish"
              aria-expanded={isTextSheetOpen}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer ${
                isTextSheetOpen
                  ? 'border-[#D4AF37]/60 bg-[#D4AF37]/25 text-[#F5E29C]'
                  : 'border-white/15 bg-white/[0.08] text-[#F8F5EE] hover:bg-white/[0.14]'
              }`}
            >
              <Keyboard className="h-6 w-6" aria-hidden="true" />
            </button>
            <span className="text-[11px] font-medium text-[#C8C1B4] whitespace-nowrap">
              Type Wish
            </span>
          </div>
        </div>

        {/* Large Red End Call Button */}
        <button
          type="button"
          onClick={onEndCall}
          aria-label="End Call"
          className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-[0_10px_28px_rgba(225,29,72,0.45)] transition-transform duration-150 hover:from-rose-400 hover:to-red-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
        >
          <PhoneOff className="h-7 w-7" aria-hidden="true" />
        </button>
      </footer>

      {/* Slide-Up Type Wish Bottom Sheet */}
      {isTextSheetOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-xs"
          onClick={onCloseTextSheet}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="अपनी विश लिखें"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl border-t border-[#D4AF37]/30 bg-[#141824] px-5 pt-3 pb-7 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />

            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5E29C]">
                अपनी विश लिखें (हिंदी या English)
              </h2>
              <button
                type="button"
                onClick={onCloseTextSheet}
                aria-label="Close Type Wish"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#C8C1B4] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Hindi starters for effortless testing / one-tap wish */}
            <div className="mb-3 flex flex-wrap gap-2">
              {QUICK_WISHES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTypedWish(preset)}
                  className="min-h-[36px] rounded-xl border border-[#D4AF37]/25 bg-white/[0.04] px-3 py-1.5 text-left text-xs text-[#DFD8C8] transition-colors hover:border-[#D4AF37]/60 hover:bg-white/[0.08] cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
              <label htmlFor="wish-input" className="sr-only">
                अपनी विश लिखें
              </label>
              <input
                id="wish-input"
                type="text"
                value={typedWish}
                onChange={(e) => setTypedWish(e.target.value)}
                placeholder="यहाँ अपनी विश लिखें..."
                autoFocus
                className="min-h-[48px] flex-1 rounded-2xl border border-[#D4AF37]/30 bg-[#0B0D13] px-4 text-sm text-[#F8F5EE] placeholder-[#7C766A] focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!typedWish.trim()}
                aria-label="Send Wish"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37] text-[#0B0D13] transition-transform hover:bg-[#E5C454] active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
