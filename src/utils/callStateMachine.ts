import type { BlessingCardData, CallEvent, CallState, ChatMessage } from '../types/call.ts';

const VALID_TRANSITIONS: Record<CallState, Partial<Record<CallEvent, CallState>>> = {
  IDLE: {
    CALL_INITIATED: 'RINGING',
  },
  RINGING: {
    CALL_CANCELLED: 'IDLE',
    CALL_CONNECTED: 'SANTA_SPEAKING',
    CALL_ENDED: 'IDLE',
  },
  SANTA_SPEAKING: {
    SPEECH_ENDED: 'LISTENING',
    USER_SPOKE: 'THINKING',
    CALL_ENDED: 'ENDED',
  },
  LISTENING: {
    USER_SPOKE: 'THINKING',
    SILENCE_NUDGE: 'SANTA_SPEAKING',
    CALL_ENDED: 'ENDED',
  },
  THINKING: {
    SANTA_REPLY_READY: 'SANTA_SPEAKING',
    CALL_ENDED: 'ENDED',
  },
  ENDED: {
    RESET: 'IDLE',
    CALL_INITIATED: 'RINGING',
  },
};

export function transitionCallState(current: CallState, event: CallEvent): CallState {
  const next = VALID_TRANSITIONS[current]?.[event];
  return next ?? current;
}

export function isActiveCallState(state: CallState): boolean {
  return state === 'SANTA_SPEAKING' || state === 'LISTENING' || state === 'THINKING';
}

export function formatCallDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function sanitizeSpokenText(raw: string): string {
  if (!raw) return '';
  return raw
    // Strip markdown formatting symbols
    .replace(/[*_`~#>-]/g, ' ')
    // Strip common emoji / symbol ranges without breaking Devanagari (U+0900-U+097F)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractFallbackBlessing(messages: ChatMessage[]): BlessingCardData {
  const userTurns = messages.filter((m) => m.role === 'user' && m.text.trim().length > 0);
  const combinedUser = userTurns.map((m) => m.text).join(' ');

  let callerName = 'मेरे प्यारे दोस्त';
  const hindiNameMatch = combinedUser.match(
    /(?:मेरा नाम|मैं)\s+([^\s,।.!?]{2,20})(?:\s+हूँ|\s+है|\s+बोल)/u
  );
  const englishNameMatch = combinedUser.match(/(?:my name is|i am|i'm)\s+([a-zA-Z]{2,20})/i);

  if (hindiNameMatch?.[1]) {
    callerName = hindiNameMatch[1];
  } else if (englishNameMatch?.[1]) {
    callerName = englishNameMatch[1];
  }

  const lastWish = userTurns[userTurns.length - 1]?.text.trim() ?? '';
  const wishSummary = lastWish
    ? lastWish.length > 72
      ? `${lastWish.slice(0, 69)}...`
      : lastWish
    : 'दिल से की गई खुशियों और सुकून की दुआ';

  return {
    callerName,
    wishSummary,
    blessing:
      'हो हो हो! तुम्हारे दिल की सच्ची उम्मीद और मुस्कान हमेशा बनी रहे। आने वाला समय तुम्हारे जीवन में नई रोशनी, शांति और ढेर सारी खुशियाँ लेकर आए।',
  };
}
