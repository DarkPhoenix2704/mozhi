export interface TranslateRequest {
  input: string;
  source_language_code: string;
  target_language_code: string;
  model?: string;
  mode?: string;
}

export interface TranslateResponse {
  request_id: string;
  translated_text: string;
  source_language_code: string;
}

export interface TTSRequest {
  text: string;
  target_language_code: string;
  model?: string;
  speaker?: string;
  pace?: number;
}

export interface TTSResponse {
  request_id: string;
  audios: string[]; // base64-encoded WAV
}

// WebSocket STT stream message types
export interface STTTranscriptMessage {
  type: 'transcript';
  transcript?: string;
  text?: string;
  is_final?: boolean;
  language_code?: string;
}

export interface STTSignalMessage {
  type: 'speech_start' | 'speech_end';
}

export type STTStreamMessage = STTTranscriptMessage | STTSignalMessage;

export interface ConversationMessage {
  id: string;
  speaker: 'A' | 'B';
  originalText: string;
  originalLanguage: string;
  translatedText: string;
  translatedLanguage: string;
  ttsAudioBase64?: string;
  timestamp: number;
}
