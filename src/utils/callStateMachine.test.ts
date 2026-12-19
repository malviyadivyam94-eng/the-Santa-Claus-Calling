import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFallbackBlessing,
  formatCallDuration,
  isActiveCallState,
  sanitizeSpokenText,
  transitionCallState,
} from './callStateMachine.ts';

test('strict call state machine follows valid lifecycle transitions', () => {
  let state = transitionCallState('IDLE', 'CALL_INITIATED');
  assert.equal(state, 'RINGING');

  state = transitionCallState(state, 'CALL_CONNECTED');
  assert.equal(state, 'SANTA_SPEAKING');
  assert.equal(isActiveCallState(state), true);

  state = transitionCallState(state, 'SPEECH_ENDED');
  assert.equal(state, 'LISTENING');

  state = transitionCallState(state, 'USER_SPOKE');
  assert.equal(state, 'THINKING');

  state = transitionCallState(state, 'SANTA_REPLY_READY');
  assert.equal(state, 'SANTA_SPEAKING');

  state = transitionCallState(state, 'CALL_ENDED');
  assert.equal(state, 'ENDED');
  assert.equal(isActiveCallState(state), false);

  state = transitionCallState(state, 'RESET');
  assert.equal(state, 'IDLE');
});

test('ringing cancel returns to IDLE and silence nudge returns to SANTA_SPEAKING', () => {
  assert.equal(transitionCallState('RINGING', 'CALL_CANCELLED'), 'IDLE');
  assert.equal(transitionCallState('LISTENING', 'SILENCE_NUDGE'), 'SANTA_SPEAKING');
  // Invalid transition keeps current state intact
  assert.equal(transitionCallState('IDLE', 'USER_SPOKE'), 'IDLE');
  assert.equal(transitionCallState('ENDED', 'SPEECH_ENDED'), 'ENDED');
});

test('formatCallDuration pads minutes and seconds cleanly', () => {
  assert.equal(formatCallDuration(0), '00:00');
  assert.equal(formatCallDuration(9), '00:09');
  assert.equal(formatCallDuration(65), '01:05');
  assert.equal(formatCallDuration(-4), '00:00');
});

test('sanitizeSpokenText removes markdown and emojis while preserving Devanagari', () => {
  const input = 'हो हो हो! **मेरे प्यारे दोस्त** 🎅✨ खुश रहो!';
  assert.equal(sanitizeSpokenText(input), 'हो हो हो! मेरे प्यारे दोस्त खुश रहो!');
});

test('extractFallbackBlessing extracts Hindi name and wish summary', () => {
  const result = extractFallbackBlessing([
    {
      id: '1',
      role: 'model',
      text: 'नमस्ते!',
      timestamp: 1,
    },
    {
      id: '2',
      role: 'user',
      text: 'मेरा नाम आरव है और मुझे नए साल में शांति और अच्छी सेहत चाहिए',
      timestamp: 2,
    },
  ]);

  assert.equal(result.callerName, 'आरव');
  assert.match(result.wishSummary, /शांति/);
  assert.ok(result.blessing.length > 20);
});
