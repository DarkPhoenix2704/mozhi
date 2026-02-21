import { SARVAM_API_BASE } from '@/constants/sarvam';

export function createSarvamClient(apiKey: string) {
  const headers: Record<string, string> = {
    'api-subscription-key': apiKey,
  };

  return {
    post: async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
      const response = await fetch(`${SARVAM_API_BASE}${path}`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Sarvam API error (${response.status}): ${error}`);
      }
      return response.json() as Promise<T>;
    },

    postFormData: async <T>(path: string, formData: FormData): Promise<T> => {
      const response = await fetch(`${SARVAM_API_BASE}${path}`, {
        method: 'POST',
        headers,
        body: formData,
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Sarvam API error (${response.status}): ${error}`);
      }
      return response.json() as Promise<T>;
    },

    apiKey,
  };
}

export type SarvamClient = ReturnType<typeof createSarvamClient>;
