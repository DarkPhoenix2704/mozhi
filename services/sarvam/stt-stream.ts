import { SARVAM_STT_WS_URL, SARVAM_STT_MODEL } from '@/constants/sarvam';

/** Convert Uint8Array to base64 string. */
function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export interface STTStreamCallbacks {
  onTranscript: (text: string, isFinal: boolean, languageCode?: string) => void;
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
}

export interface STTStreamOptions {
  apiKey: string;
  languageCode?: string;
  mode?: 'transcribe' | 'translate' | 'verbatim' | 'codemix' | 'translit';
  sampleRate?: number;
}

/**
 * WebSocket-based streaming STT client for Sarvam AI.
 * Maintains context across the entire session — no more lost context between chunks.
 */
export class SarvamSTTStream {
  private ws: WebSocket | null = null;
  private callbacks: STTStreamCallbacks;
  private isOpen = false;
  private pendingMessages: string[] = [];
  private closePending = false;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: STTStreamOptions, callbacks: STTStreamCallbacks) {
    this.callbacks = callbacks;

    // Use hyphens for query param names (per Sarvam AsyncAPI spec)
    const params = new URLSearchParams({
      'language-code': options.languageCode ?? 'unknown',
      model: SARVAM_STT_MODEL,
      mode: options.mode ?? 'transcribe',
      sample_rate: String(options.sampleRate ?? 16000),
      vad_signals: 'true',
      flush_signal: 'true',
    });

    const url = `${SARVAM_STT_WS_URL}?${params.toString()}`;

    // RN WebSocket supports custom headers via options object (3rd arg)
    // @ts-expect-error — RN extends standard WebSocket with headers option
    const ws = new WebSocket(url, null, {
      headers: { 'Api-Subscription-Key': options.apiKey },
    });
    ws.binaryType = 'arraybuffer';

    ws.onopen = () => {
      this.isOpen = true;
      for (const msg of this.pendingMessages) {
        ws.send(msg);
      }
      this.pendingMessages = [];
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data as string);
        this.handleMessage(data);
      } catch {
        // Binary response or unparseable — ignore
      }
    };

    ws.onerror = (e: Event) => {
      const msg = (e as ErrorEvent)?.message || 'WebSocket connection error';
      this.callbacks.onError?.(new Error(msg));
    };

    ws.onclose = (e: CloseEvent) => {
      this.isOpen = false;
      this.ws = null;
      this.callbacks.onClose?.();
    };

    this.ws = ws;
  }

  private handleMessage(msg: Record<string, unknown>) {
    // Response format: { type: "data"|"error"|"events", data: {...} }
    const type = msg.type as string | undefined;
    const payload = msg.data as Record<string, unknown> | undefined;

    if (type === 'error') {
      const errMsg = (payload?.message as string) ?? (payload?.error as string) ?? 'Unknown STT error';
      if (__DEV__) console.error('STT stream server error:', errMsg);
      this.callbacks.onError?.(new Error(errMsg));
      return;
    }

    if (type === 'events' && payload) {
      const signalType = payload.signal_type as string | undefined;
      if (signalType === 'START_SPEECH') {
        this.callbacks.onSpeechStart?.();
      } else if (signalType === 'END_SPEECH') {
        this.callbacks.onSpeechEnd?.();
      }
      return;
    }

    if (type === 'data' && payload) {
      const transcript = payload.transcript as string | undefined;
      const langCode = payload.language_code as string | undefined;
      if (transcript && transcript.trim().length > 0) {
        // "data" type transcripts are final results
        this.callbacks.onTranscript(transcript, true, langCode);
      }
      // If we're waiting for the final transcript before closing, do it now
      if (this.closePending) {
        this.closePending = false;
        if (this.closeTimer) {
          clearTimeout(this.closeTimer);
          this.closeTimer = null;
        }
        this.close();
      }
      return;
    }

    // Fallback: handle legacy/unexpected formats
    if (msg.transcript) {
      this.callbacks.onTranscript(
        msg.transcript as string,
        true,
        msg.language_code as string | undefined,
      );
    }
  }

  /** Send WAV audio data as base64-encoded JSON (per Sarvam WebSocket protocol). */
  sendAudio(wavData: Uint8Array) {
    const base64 = uint8ToBase64(wavData);
    const message = JSON.stringify({
      audio: {
        data: base64,
        sample_rate: '16000',
        encoding: 'audio/wav',
      },
    });

    if (this.isOpen && this.ws) {
      this.ws.send(message);
    } else {
      this.pendingMessages.push(message);
    }
  }

  /** Send flush signal to finalize current transcription segment. */
  flush() {
    if (this.isOpen && this.ws) {
      this.ws.send(JSON.stringify({ type: 'flush' }));
    }
  }

  /** Flush and close after receiving the final transcript, with a safety timeout. */
  flushAndClose(timeoutMs = 5000) {
    this.flush();
    this.closePending = true;
    // Safety net: close even if no final transcript arrives
    this.closeTimer = setTimeout(() => {
      this.closePending = false;
      this.close();
    }, timeoutMs);
  }

  /** Close the WebSocket connection. */
  close() {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
    this.closePending = false;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Already closed
      }
      this.ws = null;
      this.isOpen = false;
    }
  }

  get connected() {
    return this.isOpen;
  }
}
