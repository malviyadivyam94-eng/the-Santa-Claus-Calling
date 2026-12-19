import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveCallScreen } from './components/ActiveCallScreen.tsx';
import { BlessingCardScreen } from './components/BlessingCardScreen.tsx';
import { DialScreen } from './components/DialScreen.tsx';
import { RingingScreen } from './components/RingingScreen.tsx';
import { SnowfallBackground } from './components/SnowfallBackground.tsx';
import type { BlessingCardData, CallState, ChatMessage } from './types/call.ts';
import { OPENING_GREETING, SILENCE_NUDGE } from './types/call.ts';
import { audioEngine } from './utils/audioEngine.ts';
import {
  extractFallbackBlessing,
  isActiveCallState,
  transitionCallState,
} from './utils/callStateMachine.ts';
import {
  cancelSpeech,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  loadBestHindiVoice,
  speakHindi,
  type SpeechRecognitionLike,
} from './utils/speechEngine.ts';
import { santaWsClient } from './utils/wsClient.ts';

const RINGING_DURATION_MS = 2500;
const POST_SPEECH_LISTEN_DELAY_MS = 400;
const SILENCE_NUDGE_TIMEOUT_MS = 8000;

export default function App() {
  const [callState, setCallState] = useState<CallState>('IDLE');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [latestUserText, setLatestUserText] = useState('');
  const [interimUserText, setInterimUserText] = useState('');
  const [latestSantaText, setLatestSantaText] = useState('');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isTextSheetOpen, setIsTextSheetOpen] = useState(false);
  const [isLoadingBlessing, setIsLoadingBlessing] = useState(false);
  const [blessingData, setBlessingData] = useState<BlessingCardData>(() =>
    extractFallbackBlessing([])
  );

  // Refs for strict synchronization across async speech/audio callbacks
  const callStateRef = useRef<CallState>('IDLE');
  const callSessionIdRef = useRef(0);
  const messagesRef = useRef<ChatMessage[]>([]);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isMutedRef = useRef(false);
  const nudgedSinceLastSpeechRef = useRef(false);

  const ringTimerRef = useRef<number | null>(null);
  const callDurationTimerRef = useRef<number | null>(null);
  const listenDelayTimerRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<number | null>(null);

  const updateState = useCallback((next: CallState) => {
    callStateRef.current = next;
    setCallState(next);
    if (typeof document !== 'undefined') {
      document.body.dataset.callState = next;
    }
  }, []);

  const clearTimer = (ref: { current: number | null }) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const stopListening = useCallback(() => {
    clearTimer(listenDelayTimerRef);
    clearTimer(silenceTimerRef);
    setInterimUserText('');

    const rec = recognitionRef.current;
    if (rec) {
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.onstart = null;
      try {
        rec.abort();
      } catch {
        // Ignore if recognition already stopped
      }
    }
  }, []);

  const stopCallDurationTimer = useCallback(() => {
    if (callDurationTimerRef.current !== null) {
      window.clearInterval(callDurationTimerRef.current);
      callDurationTimerRef.current = null;
    }
  }, []);

  // Forward ref to allow speakAndResumeListening <-> startListeningCycle mutual recursion safely
  const startListeningCycleRef = useRef<() => void>(() => {});
  const processUserUtteranceRef = useRef<(transcript: string) => void>(() => {});

  const speakAndResumeListening = useCallback(
    (text: string, sessionId: number) => {
      if (callSessionIdRef.current !== sessionId) return;

      // Echo & mic-loop protection: NEVER run SpeechRecognition alongside speechSynthesis
      stopListening();
      setErrorBanner(null);
      setLatestSantaText(text);
      updateState('SANTA_SPEAKING');

      speakHindi(text, voiceRef.current, {
        onEnd: () => {
          if (callSessionIdRef.current !== sessionId) return;
          if (callStateRef.current !== 'SANTA_SPEAKING') return;

          const next = transitionCallState(callStateRef.current, 'SPEECH_ENDED');
          updateState(next);

          // Strict 400ms echo guard before starting microphone recognition
          clearTimer(listenDelayTimerRef);
          listenDelayTimerRef.current = window.setTimeout(() => {
            if (callSessionIdRef.current !== sessionId) return;
            if (callStateRef.current !== 'LISTENING') return;
            startListeningCycleRef.current();
          }, POST_SPEECH_LISTEN_DELAY_MS);
        },
        onError: () => {
          if (callSessionIdRef.current !== sessionId) return;
          if (callStateRef.current !== 'SANTA_SPEAKING') return;

          updateState(transitionCallState(callStateRef.current, 'SPEECH_ENDED'));
          clearTimer(listenDelayTimerRef);
          listenDelayTimerRef.current = window.setTimeout(() => {
            if (callSessionIdRef.current !== sessionId) return;
            if (callStateRef.current === 'LISTENING') {
              startListeningCycleRef.current();
            }
          }, POST_SPEECH_LISTEN_DELAY_MS);
        },
      });
    },
    [stopListening, updateState]
  );

  const scheduleSilenceNudge = useCallback(
    (sessionId: number) => {
      clearTimer(silenceTimerRef);
      if (nudgedSinceLastSpeechRef.current) return;

      silenceTimerRef.current = window.setTimeout(() => {
        if (callSessionIdRef.current !== sessionId) return;
        if (callStateRef.current !== 'LISTENING') return;
        if (nudgedSinceLastSpeechRef.current) return;

        nudgedSinceLastSpeechRef.current = true;
        stopListening();
        updateState(transitionCallState(callStateRef.current, 'SILENCE_NUDGE'));
        speakAndResumeListening(SILENCE_NUDGE, sessionId);
      }, SILENCE_NUDGE_TIMEOUT_MS);
    },
    [speakAndResumeListening, stopListening, updateState]
  );

  const startListeningCycle = useCallback(() => {
    const sessionId = callSessionIdRef.current;
    if (callStateRef.current !== 'LISTENING') return;

    stopListening();

    if (isMutedRef.current) {
      return;
    }

    // Schedule 8-second silence auto-nudge (fires once if no speech detected)
    scheduleSilenceNudge(sessionId);

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setMicNotice('इस ब्राउज़र में माइक्रोफ़ोन सपोर्ट उपलब्ध नहीं है — नीचे टाइप करके अपनी विश बताएं।');
      setIsTextSheetOpen(true);
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'hi-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let finalTranscript = '';
      let handledFinal = false;

      recognition.onresult = (event) => {
        if (callSessionIdRef.current !== sessionId) return;
        if (callStateRef.current !== 'LISTENING') return;

        // Speech detected — cancel silence nudge timer
        clearTimer(silenceTimerRef);
        nudgedSinceLastSpeechRef.current = false;

        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalTranscript += ` ${text}`;
          } else {
            interim += text;
          }
        }

        if (interim.trim()) {
          setInterimUserText(interim.trim());
        }

        const cleanedFinal = finalTranscript.trim();
        if (cleanedFinal && !handledFinal) {
          handledFinal = true;
          setInterimUserText('');
          processUserUtteranceRef.current(cleanedFinal);
        }
      };

      recognition.onerror = (event) => {
        if (callSessionIdRef.current !== sessionId) return;

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicNotice('माइक्रोफ़ोन की अनुमति नहीं मिली — नीचे टाइप करके अपनी विश बताएं।');
          setIsTextSheetOpen(true);
          stopListening();
          return;
        }

        if (event.error === 'audio-capture') {
          setMicNotice('माइक्रोफ़ोन उपलब्ध नहीं है — आप अपनी विश लिखकर भेज सकते हैं।');
          setIsTextSheetOpen(true);
          stopListening();
          return;
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        setInterimUserText('');

        const cleanedFinal = finalTranscript.trim();
        if (cleanedFinal && !handledFinal && callSessionIdRef.current === sessionId) {
          handledFinal = true;
          processUserUtteranceRef.current(cleanedFinal);
        }
      };

      recognition.start();
    } catch {
      // Recognition start failed; manual Tap to Speak & Type Wish remain ready
    }
  }, [scheduleSilenceNudge, stopListening]);

  startListeningCycleRef.current = startListeningCycle;

  const processUserUtterance = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      if (!isActiveCallState(callStateRef.current)) return;

      const sessionId = callSessionIdRef.current;
      nudgedSinceLastSpeechRef.current = false;

      // Immediately halt recognition & any current Santa speech before thinking
      stopListening();
      cancelSpeech();
      santaWsClient.cancelActive();

      setLatestUserText(cleaned);
      setErrorBanner(null);

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: cleaned,
        timestamp: Date.now(),
      };
      messagesRef.current = [...messagesRef.current, userMsg];

      updateState('THINKING');

      void santaWsClient.askSanta(messagesRef.current, {
        onDelta: (partialText) => {
          if (callSessionIdRef.current !== sessionId) return;
          if (callStateRef.current !== 'THINKING') return;
          if (partialText) {
            setLatestSantaText(partialText);
          }
        },
        onComplete: (fullText) => {
          if (callSessionIdRef.current !== sessionId) return;
          if (callStateRef.current !== 'THINKING') return;

          const modelMsg: ChatMessage = {
            id: `m_${Date.now()}`,
            role: 'model',
            text: fullText,
            timestamp: Date.now(),
          };
          messagesRef.current = [...messagesRef.current, modelMsg];

          updateState(transitionCallState(callStateRef.current, 'SANTA_REPLY_READY'));
          speakAndResumeListening(fullText, sessionId);
        },
        onError: (message) => {
          if (callSessionIdRef.current !== sessionId) return;
          if (!isActiveCallState(callStateRef.current)) return;

          setErrorBanner(message);
          updateState('LISTENING');
          startListeningCycleRef.current();
        },
      });
    },
    [speakAndResumeListening, stopListening, updateState]
  );

  processUserUtteranceRef.current = processUserUtterance;

  const connectCallNow = useCallback(
    (sessionId: number) => {
      if (callSessionIdRef.current !== sessionId) return;
      if (callStateRef.current !== 'RINGING') return;

      audioEngine.playJingleConnectChime();
      setDurationSeconds(0);
      nudgedSinceLastSpeechRef.current = false;

      stopCallDurationTimer();
      callDurationTimerRef.current = window.setInterval(() => {
        if (callSessionIdRef.current === sessionId && isActiveCallState(callStateRef.current)) {
          setDurationSeconds((prev) => prev + 1);
        }
      }, 1000);

      if (!isSpeechRecognitionSupported()) {
        setMicNotice('इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है — आप अपनी विश लिखकर भेज सकते हैं।');
      }

      const greetingMsg: ChatMessage = {
        id: `m_greeting_${Date.now()}`,
        role: 'model',
        text: OPENING_GREETING,
        timestamp: Date.now(),
      };
      messagesRef.current = [greetingMsg];

      updateState(transitionCallState('RINGING', 'CALL_CONNECTED'));
      speakAndResumeListening(OPENING_GREETING, sessionId);
    },
    [speakAndResumeListening, stopCallDurationTimer, updateState]
  );

  const handleCallSanta = useCallback(() => {
    // CRITICAL: Unlock Web Audio & SpeechSynthesis synchronously inside onClick
    audioEngine.unlockOnUserGesture();

    const nextSessionId = ++callSessionIdRef.current;
    messagesRef.current = [];
    setLatestUserText('');
    setInterimUserText('');
    setLatestSantaText('');
    setMicNotice(null);
    setErrorBanner(null);
    setIsMuted(false);
    isMutedRef.current = false;
    setIsTextSheetOpen(false);
    setDurationSeconds(0);
    nudgedSinceLastSpeechRef.current = false;

    updateState(transitionCallState(callStateRef.current, 'CALL_INITIATED'));

    // Pre-warm Hindi voices and WebSocket connection during the 2.5s ringing window
    void loadBestHindiVoice().then((v) => {
      voiceRef.current = v;
    });
    void santaWsClient.connect();

    audioEngine.startRingtone();
    clearTimer(ringTimerRef);
    ringTimerRef.current = window.setTimeout(() => {
      ringTimerRef.current = null;
      connectCallNow(nextSessionId);
    }, RINGING_DURATION_MS);
  }, [connectCallNow, updateState]);

  const handleCancelRinging = useCallback(() => {
    callSessionIdRef.current += 1;
    clearTimer(ringTimerRef);
    audioEngine.stopAll();
    cancelSpeech();
    stopListening();
    santaWsClient.disconnect();
    updateState(transitionCallState(callStateRef.current, 'CALL_CANCELLED'));
  }, [stopListening, updateState]);

  const handleEndCall = useCallback(() => {
    callSessionIdRef.current += 1;
    clearTimer(ringTimerRef);
    stopCallDurationTimer();
    cancelSpeech();
    stopListening();
    audioEngine.stopAll();
    santaWsClient.cancelActive();
    santaWsClient.disconnect();
    setIsTextSheetOpen(false);

    const historySnapshot = [...messagesRef.current];
    const fallback = extractFallbackBlessing(historySnapshot);
    setBlessingData(fallback);

    updateState(transitionCallState(callStateRef.current, 'CALL_ENDED'));

    const hasUserSpeech = historySnapshot.some((m) => m.role === 'user' && m.text.trim().length > 0);
    if (hasUserSpeech) {
      setIsLoadingBlessing(true);
      void fetch('/api/santa/blessing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historySnapshot }),
      })
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as BlessingCardData;
        })
        .then((data) => {
          if (data && data.blessing) {
            setBlessingData(data);
          }
        })
        .catch(() => {
          // Keep deterministic fallback card
        })
        .finally(() => {
          setIsLoadingBlessing(false);
        });
    }
  }, [stopCallDurationTimer, stopListening, updateState]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      if (next) {
        stopListening();
      } else if (callStateRef.current === 'LISTENING') {
        startListeningCycleRef.current();
      }
      return next;
    });
  }, [stopListening]);

  const handleToggleCaptions = useCallback(() => {
    setCaptionsEnabled((prev) => !prev);
  }, []);

  const handleTapToSpeak = useCallback(() => {
    if (!isActiveCallState(callStateRef.current)) return;

    // Allow user to interrupt Santa or restart microphone immediately
    cancelSpeech();
    santaWsClient.cancelActive();
    setErrorBanner(null);
    nudgedSinceLastSpeechRef.current = false;

    if (isMutedRef.current) {
      isMutedRef.current = false;
      setIsMuted(false);
    }

    updateState('LISTENING');
    if (!isSpeechRecognitionSupported()) {
      setIsTextSheetOpen(true);
    } else {
      startListeningCycleRef.current();
    }
  }, [updateState]);

  const handleSubmitTextWish = useCallback(
    (text: string) => {
      setIsTextSheetOpen(false);
      processUserUtterance(text);
    },
    [processUserUtterance]
  );

  const handleCallAgain = useCallback(() => {
    callSessionIdRef.current += 1;
    messagesRef.current = [];
    setDurationSeconds(0);
    setLatestUserText('');
    setInterimUserText('');
    setLatestSantaText('');
    setMicNotice(null);
    setErrorBanner(null);
    updateState(transitionCallState(callStateRef.current, 'RESET'));
  }, [updateState]);

  // Support ?autostart=1 for automated verification journeys & clean unmount teardown
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.callState = callStateRef.current;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && callStateRef.current === 'IDLE') {
      const sessionId = ++callSessionIdRef.current;
      updateState('RINGING');
      void loadBestHindiVoice().then((v) => {
        voiceRef.current = v;
      });
      void santaWsClient.connect();
      ringTimerRef.current = window.setTimeout(() => {
        connectCallNow(sessionId);
      }, 300);
    }

    return () => {
      clearTimer(ringTimerRef);
      stopCallDurationTimer();
      cancelSpeech();
      stopListening();
      audioEngine.stopAll();
      santaWsClient.disconnect();
    };
  }, [connectCallNow, stopCallDurationTimer, stopListening, updateState]);

  return (
    <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#0B0D13]">
      <SnowfallBackground />

      {/* On mobile: full 100dvh edge-to-edge. On desktop: centered luxury call frame inside snowy midnight backdrop */}
      <div className="relative z-10 h-full w-full lg:h-[min(840px,calc(100dvh-2.5rem))] lg:max-w-[460px] lg:rounded-[40px] lg:border lg:border-[#D4AF37]/20 lg:bg-[#0D1018]/75 lg:shadow-[0_24px_80px_rgba(0,0,0,0.78)] lg:backdrop-blur-md lg:overflow-hidden">
        {callState === 'IDLE' && <DialScreen onCallSanta={handleCallSanta} />}

        {callState === 'RINGING' && <RingingScreen onCancel={handleCancelRinging} />}

        {(callState === 'SANTA_SPEAKING' ||
          callState === 'LISTENING' ||
          callState === 'THINKING') && (
          <ActiveCallScreen
            callState={callState}
            durationSeconds={durationSeconds}
            isMuted={isMuted}
            captionsEnabled={captionsEnabled}
            latestUserText={latestUserText}
            interimUserText={interimUserText}
            latestSantaText={latestSantaText}
            micNotice={micNotice}
            errorBanner={errorBanner}
            isTextSheetOpen={isTextSheetOpen}
            onToggleMute={handleToggleMute}
            onToggleCaptions={handleToggleCaptions}
            onOpenTextSheet={() => setIsTextSheetOpen(true)}
            onCloseTextSheet={() => setIsTextSheetOpen(false)}
            onSubmitTextWish={handleSubmitTextWish}
            onTapToSpeak={handleTapToSpeak}
            onEndCall={handleEndCall}
          />
        )}

        {callState === 'ENDED' && (
          <BlessingCardScreen
            durationSeconds={durationSeconds}
            blessingData={blessingData}
            isLoadingBlessing={isLoadingBlessing}
            onCallAgain={handleCallAgain}
          />
        )}
      </div>
    </div>
  );
}
