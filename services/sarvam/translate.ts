import type { SarvamClient } from './client';
import type { TranslateRequest, TranslateResponse } from './types';
import { SARVAM_TRANSLATE_MODEL } from '@/constants/sarvam';

export async function translate(
  client: SarvamClient,
  request: TranslateRequest,
): Promise<TranslateResponse> {
  return client.post<TranslateResponse>('/translate', {
    ...request,
    model: request.model ?? SARVAM_TRANSLATE_MODEL,
  });
}
