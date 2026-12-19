export type CallState =
  | 'IDLE'
  | 'RINGING'
  | 'SANTA_SPEAKING'
  | 'LISTENING'
  | 'THINKING'
  | 'ENDED';

export type CallEvent =
  | 'CALL_INITIATED'
  | 'CALL_CANCELLED'
  | 'CALL_CONNECTED'
  | 'SPEECH_ENDED'
  | 'USER_SPOKE'
  | 'SANTA_REPLY_READY'
  | 'SILENCE_NUDGE'
  | 'CALL_ENDED'
  | 'RESET';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface BlessingCardData {
  callerName: string;
  wishSummary: string;
  blessing: string;
}

export const OPENING_GREETING =
  'हो हो हो! नमस्ते मेरे दोस्त! मैं सांता क्लॉस बोल रहा हूँ। बताओ, इस क्रिसमस तुम्हारी क्या विश है?';

export const SILENCE_NUDGE =
  'अरे मेरे दोस्त, क्या तुम सुन रहे हो? बिना झिझक अपनी विश बताओ...';

export const SANTA_SYSTEM_INSTRUCTION =
  "You are Santa Claus on a live voice phone call. Speak in warm, magical, natural Hindi (using 'हो हो हो!' occasionally). Listen carefully to the caller's wish, remember their name if they share it, validate their feelings, and give them genuine hope, positivity, and encouragement that good things are coming. Never make fake literal promises to deliver physical items; instead, inspire hope and belief. Keep every reply short and conversational (2 to 3 sentences max) so it feels like a real phone call. Never use markdown, bullet points, or emojis in your spoken reply.";
