import type { SarvamClient } from './client';
import { SARVAM_STT_MODEL } from '@/constants/sarvam';

export interface STTResponse {
  request_id: string;
  transcript: string;
  language_code: string;
  language_probability?: number;
}

/**
 * Transcribe audio using Sarvam STT REST API.
 * Pass languageCode as "unknown" to auto-detect the spoken language.
 */
export async function transcribeAudio(
  client: SarvamClient,
  audioUri: string,
  languageCode: string = 'unknown',
): Promise<STTResponse> {
  const formData = new FormData();

  formData.append('file', {
    uri: audioUri,
    type: 'audio/x-m4a',
    name: 'recording.m4a',
  } as unknown as Blob);

  formData.append('model', SARVAM_STT_MODEL);
  formData.append('language_code', languageCode);

  return client.postFormData<STTResponse>('/speech-to-text', formData);
}
