import type { SarvamClient } from './client';
import type { ConversationMessage } from './types';

interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

/**
 * Generate a short title for a conversation using Sarvam-M LLM.
 * Takes the first few messages and asks the model for a concise title.
 */
export async function generateConversationTitle(
  client: SarvamClient,
  messages: ConversationMessage[],
): Promise<string> {
  // Take up to the first 5 messages for context
  const sample = messages.slice(0, 5);
  const transcript = sample
    .map((m) => `[${m.speaker}] ${m.originalText} → ${m.translatedText}`)
    .join('\n');

  const response = await client.post<ChatCompletionResponse>('/chat/completions', {
    model: 'sarvam-m',
    messages: [
      {
        role: 'system',
        content:
          'You generate very short titles (3-6 words, max 40 chars) for translation conversations. Return ONLY the title, no quotes, no explanation. The title should capture the topic or context of the conversation in English.',
      },
      {
        role: 'user',
        content: `Generate a short title for this conversation:\n\n${transcript}`,
      },
    ],
    max_tokens: 30,
    temperature: 0.3,
  });

  const title = response.choices?.[0]?.message?.content?.trim();
  if (!title) {
    // Fallback to first message truncation
    return messages[0].originalText.trim().slice(0, 40);
  }
  // Strip quotes if the model wraps them
  return title.replace(/^["']|["']$/g, '').slice(0, 40);
}
