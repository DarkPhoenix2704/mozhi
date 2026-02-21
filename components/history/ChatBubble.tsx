import { View, StyleSheet, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { ContextMenu, Button as SwiftButton, Host } from '@expo/ui/swift-ui';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getLanguageByCode } from '@/constants/languages';
import type { ConversationMessage } from '@/services/sarvam/types';

interface ChatBubbleProps {
  message: ConversationMessage;
  onPlayAudio?: (base64: string, messageId: string) => void;
  playingId?: string | null;
}

export function ChatBubble({ message, onPlayAudio, playingId }: ChatBubbleProps) {
  const isThisPlaying = playingId === message.id;
  const isA = message.speaker === 'A';
  const colorScheme = useColorScheme();

  const bubbleBg = useThemeColor(
    isA
      ? { light: '#F0F0F0', dark: '#1C1C1E' }
      : { light: '#E8E8ED', dark: '#2C2C2E' },
    'background',
  );
  const mutedColor = useThemeColor({ light: '#8E8E93', dark: '#636366' }, 'text');

  const origLang = getLanguageByCode(message.originalLanguage);
  const transLang = getLanguageByCode(message.translatedLanguage);
  const hasDifferentTexts = message.translatedText !== message.originalText;

  const copyText = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <Host
      style={[styles.hostWrapper, { alignSelf: isA ? 'flex-start' : 'flex-end' }]}
      colorScheme={colorScheme ?? 'light'}
    >
      <ContextMenu>
        <ContextMenu.Trigger>
          <View
            style={[
              styles.bubble,
              {
                backgroundColor: bubbleBg,
                borderBottomLeftRadius: isA ? 4 : 20,
                borderBottomRightRadius: isA ? 20 : 4,
              },
            ]}
          >
            {/* Header: speaker + play button */}
            <View style={styles.header}>
              <ThemedText style={styles.speakerLabel}>
                Person {message.speaker}
              </ThemedText>
              {message.ttsAudioBase64 && onPlayAudio && (
                <Pressable
                  onPress={() => onPlayAudio(message.ttsAudioBase64!, message.id)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.5 }]}
                >
                  <IconSymbol
                    name={isThisPlaying ? 'stop.fill' : 'speaker.wave.2.fill'}
                    size={14}
                    color={mutedColor}
                  />
                </Pressable>
              )}
            </View>

            {/* Original text */}
            <View style={styles.textBlock}>
              <ThemedText style={[styles.langHint, { color: mutedColor }]}>
                {origLang?.name ?? message.originalLanguage}
              </ThemedText>
              <ThemedText style={styles.mainText}>{message.originalText}</ThemedText>
            </View>

            {/* Translated text */}
            {hasDifferentTexts && (
              <View style={[styles.textBlock, styles.translationBlock, { borderTopColor: mutedColor + '30' }]}>
                <ThemedText style={[styles.langHint, { color: mutedColor }]}>
                  {transLang?.name ?? message.translatedLanguage}
                </ThemedText>
                <ThemedText style={[styles.translatedText, { color: mutedColor }]}>
                  {message.translatedText}
                </ThemedText>
              </View>
            )}
          </View>
        </ContextMenu.Trigger>
        <ContextMenu.Items>
          <SwiftButton systemImage="doc.on.doc" onPress={() => copyText(message.originalText)}>
            Copy Original
          </SwiftButton>
          {hasDifferentTexts && (
            <SwiftButton systemImage="doc.on.doc" onPress={() => copyText(message.translatedText)}>
              Copy Translation
            </SwiftButton>
          )}
          {hasDifferentTexts && (
            <SwiftButton systemImage="doc.on.doc.fill" onPress={() => copyText(`${message.originalText}\n\n${message.translatedText}`)}>
              Copy Both
            </SwiftButton>
          )}
        </ContextMenu.Items>
      </ContextMenu>
    </Host>
  );
}

const styles = StyleSheet.create({
  hostWrapper: {
    maxWidth: '82%',
    marginVertical: 4,
    marginHorizontal: 14,
  },
  bubble: {
    borderRadius: 20,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  speakerLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    color: '#007AFF',
  },
  playBtn: {
    padding: 4,
  },
  textBlock: {
    gap: 2,
  },
  translationBlock: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  langHint: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  mainText: {
    fontSize: 16,
    lineHeight: 22,
  },
  translatedText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
