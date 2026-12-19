// SpeechSynthesis & SpeechRecognition wrapper with Hindi voice prioritization,
// asynchronous voice loading fallback, and strict echo-prevention lifecycle.

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function pickBestHindiVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const hiInVoices = voices.filter((v) => v.lang.toLowerCase() === 'hi-in');
  if (hiInVoices.length > 0) {
    // Prefer natural/neural/Google/Microsoft voices when available
    const preferred = hiInVoices.find((v) =>
      /google|microsoft|natural|lekha|kalpana|madhur|swara/i.test(v.name)
    );
    return preferred || hiInVoices[0];
  }

  const hiAny = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
  if (hiAny) return hiAny;

  const enIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (enIn) return enIn;

  return voices.find((v) => v.default) || voices[0];
}

export function loadBestHindiVoice(): Promise<SpeechSynthesisVoice | null> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve(null);
  }

  const synth = window.speechSynthesis;
  const existing = synth.getVoices();
  if (existing.length > 0) {
    return Promise.resolve(pickBestHindiVoice(existing));
  }

  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.('voiceschanged', onVoicesChanged);
      resolve(pickBestHindiVoice(synth.getVoices()));
    };

    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) {
        finish();
      }
    };

    synth.addEventListener?.('voiceschanged', onVoicesChanged);
    window.setTimeout(finish, 500);
  });
}

let activeUtteranceSafetyTimer: ReturnType<typeof setTimeout> | null = null;

export function cancelSpeech(): void {
  if (activeUtteranceSafetyTimer !== null) {
    clearTimeout(activeUtteranceSafetyTimer);
    activeUtteranceSafetyTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakHindi(
  text: string,
  voice: SpeechSynthesisVoice | null,
  callbacks: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks.onStart?.();
    const fallbackDuration = Math.min(4500, Math.max(1500, text.length * 45));
    activeUtteranceSafetyTimer = globalThis.setTimeout(() => {
      activeUtteranceSafetyTimer = null;
      callbacks.onEnd?.();
    }, fallbackDuration);
    return;
  }

  cancelSpeech();

  const utterance = new SpeechSynthesisUtterance(text);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'hi-IN';
  }
  utterance.pitch = 0.85;
  utterance.rate = 0.95;
  utterance.volume = 1;

  let finished = false;
  const complete = (isError = false) => {
    if (finished) return;
    finished = true;
    if (activeUtteranceSafetyTimer !== null) {
      clearTimeout(activeUtteranceSafetyTimer);
      activeUtteranceSafetyTimer = null;
    }
    if (isError) {
      callbacks.onError?.();
    } else {
      callbacks.onEnd?.();
    }
  };

  utterance.onstart = () => {
    callbacks.onStart?.();
  };
  utterance.onend = () => {
    complete(false);
  };
  utterance.onerror = () => {
    complete(false);
  };

  // Safety timeout in case headless or mobile browser speechSynthesis stalls without firing onend
  const estimatedMs = Math.min(14000, Math.max(2200, text.length * 85));
  activeUtteranceSafetyTimer = globalThis.setTimeout(() => {
    complete(false);
  }, estimatedMs);

  try {
    callbacks.onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    complete(true);
  }
}
