import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import type { BlessingCardData, ChatMessage } from './src/types/call.ts';
import { SANTA_SYSTEM_INSTRUCTION } from './src/types/call.ts';
import { extractFallbackBlessing, sanitizeSpokenText } from './src/utils/callStateMachine.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

type InteractionStep =
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> };

function buildInteractionSteps(messages: ChatMessage[]): InteractionStep[] {
  const cleaned = messages
    .filter((m) => m && typeof m.text === 'string' && m.text.trim().length > 0)
    .map((m) => ({
      role: m.role === 'model' ? ('model' as const) : ('user' as const),
      text: m.text.trim(),
    }));

  const steps: InteractionStep[] = [];

  for (const item of cleaned) {
    const targetType = item.role === 'model' ? 'model_output' : 'user_input';

    if (steps.length === 0 && targetType === 'model_output') {
      steps.push({
        type: 'user_input',
        content: [{ type: 'text', text: '(कॉल अभी कनेक्ट हुई है)' }],
      });
    }

    const last = steps[steps.length - 1];
    if (last && last.type === targetType) {
      last.content[0].text = `${last.content[0].text}\n${item.text}`;
    } else {
      steps.push({
        type: targetType,
        content: [{ type: 'text', text: item.text }],
      });
    }
  }

  if (steps.length === 0 || steps[steps.length - 1].type !== 'user_input') {
    steps.push({
      type: 'user_input',
      content: [{ type: 'text', text: 'नमस्ते सांता!' }],
    });
  }

  return steps;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 500,
      message: 'API key सेट नहीं है। कृपया Settings > Secrets में GEMINI_API_KEY जांचें।',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'अभी बहुत सारे लोग सांता को कॉल कर रहे हैं। कृपया कुछ पल बाद प्रयास करें।',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API key मान्य नहीं है। कृपया Settings > Secrets में अपनी key जांचें।',
    };
  }
  return {
    status: 502,
    message: 'सांता से कनेक्शन में थोड़ी रुकावट आई है। कृपया दोबारा बोलें।',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/santa/reply', async (req, res) => {
    try {
      const messages = Array.isArray(req.body?.messages) ? (req.body.messages as ChatMessage[]) : [];
      const ai = getAiClient();
      const input = buildInteractionSteps(messages);

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input,
        system_instruction: SANTA_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const reply = sanitizeSpokenText(interaction.output_text ?? '');
      if (!reply) {
        res.status(502).json({ error: 'सांता की आवाज़ साफ नहीं आई, कृपया फिर से कहें।' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const formatted = formatGeminiError(err);
      console.error('[Santa API error]', err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/santa/blessing', async (req, res) => {
    const messages = Array.isArray(req.body?.messages) ? (req.body.messages as ChatMessage[]) : [];
    const hasUserSpeech = messages.some((m) => m.role === 'user' && m.text.trim().length > 0);

    if (!hasUserSpeech) {
      res.json(extractFallbackBlessing(messages));
      return;
    }

    try {
      const ai = getAiClient();
      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Caller' : 'Santa'}: ${m.text}`)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input: `Extract the blessing card details in warm natural Hindi from this Santa phone call transcript:\n\n${transcript}\n\nRules:\n- callerName: The caller's name if they mentioned it (in Devanagari or their chosen script), otherwise "मेरे प्यारे दोस्त".\n- wishSummary: A concise 1-line summary of their wish in warm Hindi (max 14 words, no emojis or markdown).\n- blessing: A heartfelt 1 to 2 sentence personalized Christmas blessing from Santa in warm Hindi (may include "हो हो हो!", no emojis or markdown).`,
        system_instruction:
          'You extract structured Hindi Christmas blessing card data from a Santa call transcript. Respond strictly in JSON matching the requested schema.',
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              callerName: { type: 'string' },
              wishSummary: { type: 'string' },
              blessing: { type: 'string' },
            },
            required: ['callerName', 'wishSummary', 'blessing'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '';
      const parsed = JSON.parse(raw) as Partial<BlessingCardData>;
      const fallback = extractFallbackBlessing(messages);

      res.json({
        callerName: sanitizeSpokenText(parsed.callerName || '') || fallback.callerName,
        wishSummary: sanitizeSpokenText(parsed.wishSummary || '') || fallback.wishSummary,
        blessing: sanitizeSpokenText(parsed.blessing || '') || fallback.blessing,
      });
    } catch (err) {
      console.error('[Santa Blessing error]', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    let activeAbort: AbortController | null = null;

    ws.on('message', async (rawData) => {
      let payload: { type?: string; requestId?: string; messages?: ChatMessage[] };
      try {
        payload = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      if (payload.type === 'ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
        return;
      }

      if (payload.type === 'santa:cancel') {
        activeAbort?.abort();
        activeAbort = null;
        return;
      }

      if (payload.type === 'santa:ask') {
        const requestId = payload.requestId || String(Date.now());
        const messages = Array.isArray(payload.messages) ? payload.messages : [];

        activeAbort?.abort();
        const controller = new AbortController();
        activeAbort = controller;

        try {
          const ai = getAiClient();
          const input = buildInteractionSteps(messages);

          const stream = await ai.interactions.create({
            model: MODEL_ID,
            input,
            system_instruction: SANTA_SYSTEM_INSTRUCTION,
            generation_config: {
              thinking_level: 'minimal',
            },
            stream: true,
            store: false,
          });

          let accumulated = '';

          for await (const event of stream) {
            if (controller.signal.aborted || ws.readyState !== WebSocket.OPEN) {
              break;
            }
            if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
              accumulated += event.delta.text;
              ws.send(
                JSON.stringify({
                  type: 'santa:delta',
                  requestId,
                  delta: event.delta.text,
                  partialText: sanitizeSpokenText(accumulated),
                })
              );
            }
          }

          if (!controller.signal.aborted && ws.readyState === WebSocket.OPEN) {
            const fullText = sanitizeSpokenText(accumulated);
            if (!fullText) {
              ws.send(
                JSON.stringify({
                  type: 'santa:error',
                  requestId,
                  error: 'सांता की आवाज़ साफ नहीं आई, कृपया फिर से कहें।',
                })
              );
            } else {
              ws.send(
                JSON.stringify({
                  type: 'santa:done',
                  requestId,
                  fullText,
                })
              );
            }
          }
        } catch (err) {
          if (controller.signal.aborted) {
            return;
          }
          console.error('[Santa WS error]', err);
          const formatted = formatGeminiError(err);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'santa:error',
                requestId,
                error: formatted.message,
              })
            );
          }
        } finally {
          if (activeAbort === controller) {
            activeAbort = null;
          }
        }
      }
    });

    ws.on('close', () => {
      activeAbort?.abort();
      activeAbort = null;
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Santa Claus Calling Bot server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
