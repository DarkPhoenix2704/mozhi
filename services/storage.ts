import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ConversationMessage } from '@/services/sarvam/types';

const CONVERSATIONS_INDEX_KEY = 'mozhi_conversations';

export interface SavedConversation {
  id: string;
  createdAt: number;
  updatedAt: number;
  langA: string;
  langB: string;
  title?: string;
  messages: ConversationMessage[];
}

export interface ConversationSummary {
  id: string;
  createdAt: number;
  updatedAt: number;
  langA: string;
  langB: string;
  title?: string;
  messageCount: number;
  lastMessage?: string;
}

/** Get list of conversation summaries (newest first). */
export async function getConversationList(): Promise<ConversationSummary[]> {
  const raw = await AsyncStorage.getItem(CONVERSATIONS_INDEX_KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as ConversationSummary[];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

/** Load a full conversation by ID. */
export async function loadConversation(id: string): Promise<SavedConversation | null> {
  const raw = await AsyncStorage.getItem(`mozhi_conv_${id}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SavedConversation;
  } catch {
    return null;
  }
}

/** Save a conversation (creates or updates). */
export async function saveConversation(conv: SavedConversation): Promise<void> {
  // Save the full conversation
  await AsyncStorage.setItem(`mozhi_conv_${conv.id}`, JSON.stringify(conv));

  // Update the index
  const list = await getConversationList();
  const lastMsg = conv.messages[conv.messages.length - 1];
  const summary: ConversationSummary = {
    id: conv.id,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    langA: conv.langA,
    langB: conv.langB,
    title: conv.title,
    messageCount: conv.messages.length,
    lastMessage: lastMsg?.translatedText || lastMsg?.originalText,
  };

  const idx = list.findIndex((c) => c.id === conv.id);
  if (idx >= 0) {
    list[idx] = summary;
  } else {
    list.unshift(summary);
  }

  await AsyncStorage.setItem(CONVERSATIONS_INDEX_KEY, JSON.stringify(list));
}

/** Rename a conversation. */
export async function renameConversation(id: string, title: string): Promise<void> {
  const conv = await loadConversation(id);
  if (!conv) return;
  await saveConversation({ ...conv, title: title.trim() });
}

/** Delete a conversation. */
export async function deleteConversation(id: string): Promise<void> {
  await AsyncStorage.removeItem(`mozhi_conv_${id}`);
  const list = await getConversationList();
  const filtered = list.filter((c) => c.id !== id);
  await AsyncStorage.setItem(CONVERSATIONS_INDEX_KEY, JSON.stringify(filtered));
}

/** Delete all conversations. */
export async function clearAllConversations(): Promise<void> {
  const list = await getConversationList();
  const keys = list.map((c) => `mozhi_conv_${c.id}`);
  keys.push(CONVERSATIONS_INDEX_KEY);
  await AsyncStorage.multiRemove(keys);
}
