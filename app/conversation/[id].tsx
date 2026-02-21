import { StyleSheet, View, FlatList, Alert, TextInput, ActivityIndicator } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ContextMenu, Button as SwiftButton, Host } from '@expo/ui/swift-ui';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { useSettings } from '@/hooks/useSettings';
import { getLanguageByCode } from '@/constants/languages';
import { loadConversation, renameConversation, deleteConversation, saveConversation, type SavedConversation } from '@/services/storage';
import { createSarvamClient } from '@/services/sarvam/client';
import { translate } from '@/services/sarvam/translate';
import { ChatBubble } from '@/components/history/ChatBubble';

export default function ConversationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [conversation, setConversation] = useState<SavedConversation | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const audioPlayer = useAudioPlayer();
  const settings = useSettings();

  const colorScheme = useColorScheme();
  const mutedColor = useThemeColor({ light: '#999', dark: '#666' }, 'text');

  useEffect(() => {
    if (id) {
      loadConversation(id).then(setConversation);
    }
  }, [id]);

  const handleEditTitle = useCallback(() => {
    if (!conversation || !id) return;
    Alert.prompt(
      'Edit Title',
      'Enter a new title for this conversation',
      async (text) => {
        if (text !== null && text.trim()) {
          await renameConversation(id, text.trim());
          setConversation((prev) => prev ? { ...prev, title: text.trim() } : prev);
        }
      },
      'plain-text',
      conversation.title ?? '',
    );
  }, [conversation, id]);

  const handleDelete = useCallback(() => {
    if (!id) return;
    Alert.alert(
      'Delete Conversation',
      'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteConversation(id);
            router.back();
          },
        },
      ],
    );
  }, [id]);

  const handleSummarize = useCallback(async () => {
    if (!conversation || !settings.apiKey) return;
    if (conversation.messages.length === 0) {
      Alert.alert('No Messages', 'Nothing to summarize.');
      return;
    }

    setIsSummarizing(true);
    try {
      const client = createSarvamClient(settings.apiKey);
      const allText = conversation.messages
        .map((m) => `${m.speaker}: ${m.originalText}`)
        .join('\n');

      const sourceLang = conversation.langA === 'en-IN' ? conversation.langB : conversation.langA;
      const result = await translate(client, {
        input: allText.slice(0, 1500),
        source_language_code: sourceLang,
        target_language_code: 'en-IN',
      });

      const summary = result.translated_text;
      await saveConversation({ ...conversation, title: summary.slice(0, 80) });
      setConversation((prev) => prev ? { ...prev, title: summary.slice(0, 80) } : prev);
      Alert.alert('Summary', summary);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to summarize';
      Alert.alert('Error', message);
    } finally {
      setIsSummarizing(false);
    }
  }, [conversation, settings.apiKey]);

  if (!conversation) {
    return (
      <ThemedView style={[styles.container, styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="small" color="#8E8E93" />
      </ThemedView>
    );
  }

  const langA = getLanguageByCode(conversation.langA);
  const langB = getLanguageByCode(conversation.langB);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Host style={styles.backHost} colorScheme={colorScheme ?? 'light'}>
          <SwiftButton systemImage="chevron.left" variant="glass" controlSize="small" onPress={() => router.back()} />
        </Host>
        <View style={styles.headerCenter}>
          {conversation.title ? (
            <ThemedText style={styles.headerTitle} numberOfLines={1}>
              {conversation.title}
            </ThemedText>
          ) : null}
          <ThemedText
            style={conversation.title ? [styles.headerSubtitle, { color: mutedColor }] : styles.headerTitle}
            numberOfLines={1}
          >
            {langA?.name ?? conversation.langA} — {langB?.name ?? conversation.langB}
          </ThemedText>
        </View>
        <Host style={styles.menuHost} colorScheme={colorScheme ?? 'light'}>
          <ContextMenu>
            <ContextMenu.Trigger>
              <SwiftButton systemImage="ellipsis.circle" variant="glass" controlSize="small" />
            </ContextMenu.Trigger>
            <ContextMenu.Items>
              <SwiftButton key="edit" systemImage="pencil" onPress={handleEditTitle}>
                Edit Title
              </SwiftButton>
              <SwiftButton key="summarize" systemImage="text.quote" onPress={handleSummarize}>
                {isSummarizing ? 'Summarizing...' : 'Summarize'}
              </SwiftButton>
              <SwiftButton key="delete" systemImage="trash" role="destructive" onPress={handleDelete}>
                Delete Conversation
              </SwiftButton>
            </ContextMenu.Items>
          </ContextMenu>
        </Host>
      </View>

      {/* Messages */}
      <FlatList
        data={conversation.messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ChatBubble
            message={item}
            onPlayAudio={item.ttsAudioBase64 ? audioPlayer.playBase64Audio : undefined}
            playingId={audioPlayer.playingId}
          />
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backHost: {
    width: 36,
    height: 32,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  menuHost: {
    width: 36,
    height: 32,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  list: {
    paddingBottom: 12,
  },
});
