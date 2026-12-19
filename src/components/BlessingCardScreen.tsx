import { useEffect, useRef, useState } from 'react';
import { Download, Phone, Share2 } from 'lucide-react';
import type { BlessingCardData } from '../types/call.ts';
import { formatCallDuration } from '../utils/callStateMachine.ts';

interface BlessingCardScreenProps {
  durationSeconds: number;
  blessingData: BlessingCardData;
  isLoadingBlessing: boolean;
  onCallAgain: () => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function renderBlessingCanvas(canvas: HTMLCanvasElement, data: BlessingCardData): void {
  const width = 960;
  const height = 1120;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep midnight luxury background
  const bgGrad = ctx.createRadialGradient(width / 2, height * 0.25, 40, width / 2, height / 2, 740);
  bgGrad.addColorStop(0, '#1B2030');
  bgGrad.addColorStop(0.55, '#10131C');
  bgGrad.addColorStop(1, '#090B10');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative snowfall dots
  ctx.fillStyle = 'rgba(248, 245, 238, 0.25)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 197 + 43) % (width - 80)) + 40;
    const y = ((i * 263 + 29) % (height - 80)) + 40;
    const r = (i % 3) + 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer & Inner Metallic Gold Frame
  const goldGrad = ctx.createLinearGradient(0, 0, width, height);
  goldGrad.addColorStop(0, '#F5E29C');
  goldGrad.addColorStop(0.5, '#D4AF37');
  goldGrad.addColorStop(1, '#9E7B1C');

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, width - 104, height - 104);

  // Top Star & Emblem
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.arc(width / 2, 146, 50, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#121622';
  ctx.beginPath();
  ctx.arc(width / 2, 146, 45, 0, Math.PI * 2);
  ctx.fill();

  // Simple stylized Santa hat emblem inside medallion
  ctx.fillStyle = '#C82333';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 24, 152);
  ctx.quadraticCurveTo(width / 2, 108, width / 2 + 24, 136);
  ctx.lineTo(width / 2 + 20, 152);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F8F5EE';
  ctx.fillRect(width / 2 - 26, 150, 52, 10);
  ctx.beginPath();
  ctx.arc(width / 2 + 25, 136, 6, 0, Math.PI * 2);
  ctx.fill();

  // Header Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText("SANTA'S BLESSING CARD", width / 2, 242);

  // Caller Name
  ctx.fillStyle = '#F8F5EE';
  ctx.font = '700 46px "Playfair Display", "Noto Sans Devanagari", serif';
  ctx.fillText(data.callerName || 'मेरे प्यारे दोस्त', width / 2, 314);

  // Divider line
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 348);
  ctx.lineTo(width / 2 + 140, 348);
  ctx.stroke();

  // Wish Summary Section
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 23px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('आपकी विश', width / 2, 412);

  ctx.fillStyle = '#E7DFCD';
  ctx.font = '500 30px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  const wishLines = wrapCanvasText(ctx, data.wishSummary, width - 190).slice(0, 3);
  let yCursor = 464;
  for (const line of wishLines) {
    ctx.fillText(line, width / 2, yCursor);
    yCursor += 44;
  }

  // Blessing Box
  const boxTop = 620;
  const boxHeight = 320;
  ctx.fillStyle = 'rgba(212, 175, 55, 0.07)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(96, boxTop, width - 192, boxHeight, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5E29C';
  ctx.font = '600 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('सांता का आशीर्वाद', width / 2, boxTop + 56);

  ctx.fillStyle = '#F8F5EE';
  ctx.font = '500 29px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  const blessingLines = wrapCanvasText(ctx, data.blessing, width - 260).slice(0, 5);
  let bCursor = boxTop + 112;
  for (const line of blessingLines) {
    ctx.fillText(line, width / 2, bCursor);
    bCursor += 44;
  }

  // Footer Signature
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 24px "Playfair Display", "Noto Sans Devanagari", serif';
  ctx.fillText('स्नेह सहित, सांता क्लॉस · North Pole', width / 2, 1020);
}

export function BlessingCardScreen({
  durationSeconds,
  blessingData,
  isLoadingBlessing,
  onCallAgain,
}: BlessingCardScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderBlessingCanvas(canvas, blessingData);
  }, [blessingData]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `santa-blessing-${Date.now()}.png`;
    link.click();
  };

  const handleShareWhatsApp = async () => {
    const shareText = `🎅 सांता क्लॉस का खास आशीर्वाद (${blessingData.callerName}):\n"${blessingData.blessing}"\n\nमेरी विश: ${blessingData.wishSummary}`;
    const canvas = canvasRef.current;

    if (navigator.share && canvas) {
      try {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          const file = new File([blob], 'santa-blessing-card.png', { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: "Santa's Blessing Card",
              text: shareText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: "Santa's Blessing Card",
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or file share unsupported; fall back to WhatsApp text share
      }
    }

    try {
      await navigator.clipboard?.writeText(shareText);
      setShareNote('आशीर्वाद संदेश कॉपी हो गया है — WhatsApp में पेस्ट करें।');
    } catch {
      setShareNote('कार्ड डाउनलोड करके WhatsApp पर भेजें।');
    }
  };

  return (
    <main className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col items-center justify-between px-5 py-5 sm:py-6">
      {/* Header Summary */}
      <header className="flex flex-col items-center text-center gap-1 shrink-0">
        <p className="text-xs font-medium tracking-wider text-[#D4AF37] uppercase">
          Call Ended
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F5EE]">
          Santa&apos;s Blessing Card
        </h1>
        <p className="text-xs sm:text-sm text-[#BFB8A9]">
          कॉल अवधि:{' '}
          <span className="font-mono-tabular font-semibold text-[#F8F5EE]">
            {formatCallDuration(durationSeconds)}
          </span>
        </p>
      </header>

      {/* Luxury Canvas Blessing Card */}
      <section className="relative flex flex-1 items-center justify-center w-full min-h-0 py-3">
        <div className="relative flex items-center justify-center h-full max-h-[430px] aspect-[960/1120] rounded-2xl overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.65)] border border-[#D4AF37]/30 bg-[#0D1018]">
          <canvas
            ref={canvasRef}
            data-testid="blessing-card-canvas"
            aria-label={`Santa's Blessing Card for ${blessingData.callerName}`}
            className="h-full w-full object-contain"
          />
          {isLoadingBlessing && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D13]/75 backdrop-blur-xs">
              <p className="text-sm font-medium text-[#F5E29C]">
                सांता आपका कार्ड तैयार कर रहे हैं...
              </p>
            </div>
          )}
        </div>
      </section>

      {shareNote && (
        <p role="status" className="mb-2 text-center text-xs text-[#F5E29C]">
          {shareNote}
        </p>
      )}

      {/* Action Buttons */}
      <footer className="flex w-full flex-col gap-2.5 shrink-0 pb-1">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37] px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#0B0D13] transition-transform duration-150 hover:bg-[#E5C454] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5E29C] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download Card (PNG)</span>
          </button>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/20 px-3 py-2.5 text-xs sm:text-sm font-semibold text-emerald-200 transition-transform duration-150 hover:bg-emerald-600/30 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onCallAgain}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-[#F8F5EE] transition-colors duration-150 hover:bg-white/[0.12] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer whitespace-nowrap"
        >
          <Phone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>Call Again</span>
        </button>
      </footer>
    </main>
  );
}
