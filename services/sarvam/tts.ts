import type { SarvamClient } from './client';
import type { TTSRequest, TTSResponse } from './types';
import { SARVAM_TTS_MODEL, SARVAM_TTS_DEFAULT_SPEAKER } from '@/constants/sarvam';

export async function textToSpeech(
  client: SarvamClient,
  request: TTSRequest,
): Promise<TTSResponse> {
  return client.post<TTSResponse>('/text-to-speech', {
    ...request,
    model: request.model ?? SARVAM_TTS_MODEL,
    speaker: request.speaker ?? SARVAM_TTS_DEFAULT_SPEAKER,
  });
}
