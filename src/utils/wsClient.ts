import type { ChatMessage } from '../types/call.ts';

interface AskCallbacks {
  onDelta: (partialText: string) => void;
  onComplete: (fullText: string) => void;
  onError: (message: string) => void;
}

class SantaWsClient {
  private ws: WebSocket | null = null;
  private activeRequests = new Map<string, AskCallbacks>();
  private connectPromise: Promise<WebSocket | null> | null = null;

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  connect(): Promise<WebSocket | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise((resolve) => {
      try {
        const socket = new WebSocket(this.getWsUrl());
        const timeout = window.setTimeout(() => {
          resolve(null);
          this.connectPromise = null;
        }, 2500);

        socket.onopen = () => {
          window.clearTimeout(timeout);
          this.ws = socket;
          this.connectPromise = null;
          resolve(socket);
        };

        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            const cb = msg.requestId ? this.activeRequests.get(msg.requestId) : undefined;
            if (!cb) return;

            if (msg.type === 'santa:delta' && typeof msg.partialText === 'string') {
              cb.onDelta(msg.partialText);
            } else if (msg.type === 'santa:done' && typeof msg.fullText === 'string') {
              this.activeRequests.delete(msg.requestId);
              cb.onComplete(msg.fullText);
            } else if (msg.type === 'santa:error') {
              this.activeRequests.delete(msg.requestId);
              cb.onError(msg.error || 'सांता से कनेक्शन में समस्या आई।');
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        socket.onerror = () => {
          window.clearTimeout(timeout);
          this.connectPromise = null;
          resolve(null);
        };

        socket.onclose = () => {
          this.ws = null;
          this.connectPromise = null;
          for (const [, cb] of this.activeRequests) {
            cb.onError('कनेक्शन बंद हो गया, कृपया फिर से प्रयास करें।');
          }
          this.activeRequests.clear();
        };
      } catch {
        this.connectPromise = null;
        resolve(null);
      }
    });

    return this.connectPromise;
  }

  async askSanta(messages: ChatMessage[], callbacks: AskCallbacks): Promise<void> {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const socket = await this.connect();

    if (socket && socket.readyState === WebSocket.OPEN) {
      this.activeRequests.set(requestId, callbacks);
      socket.send(
        JSON.stringify({
          type: 'santa:ask',
          requestId,
          messages,
        })
      );
      return;
    }

    // Fallback to HTTP POST /api/santa/reply if WebSocket is unavailable
    try {
      const response = await fetch('/api/santa/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });
      const data = await response.json();
      if (!response.ok || !data.reply) {
        callbacks.onError(data.error || 'सांता से कनेक्शन में समस्या आई।');
        return;
      }
      callbacks.onComplete(data.reply);
    } catch {
      callbacks.onError('नेटवर्क कनेक्शन जांचें और दोबारा प्रयास करें।');
    }
  }

  cancelActive(): void {
    this.activeRequests.clear();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'santa:cancel' }));
    }
  }

  disconnect(): void {
    this.activeRequests.clear();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close error
      }
      this.ws = null;
    }
  }
}

export const santaWsClient = new SantaWsClient();
