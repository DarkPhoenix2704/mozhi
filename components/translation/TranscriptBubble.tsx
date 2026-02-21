import { View, StyleSheet, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { ContextMenu, Button as SwiftButton, Host } from '@expo/ui/swift-ui';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ConversationMessage } from '@/services/sarvam/types';
import { getLanguageByCode } from '@/constants/languages';

interface TranscriptBubbleProps {
  message: ConversationMessage;
  showTranslation: boolean;
  onPlayAudio?: (base64: string) => void;
  index: number;
  isFlipped?: boolean;
}

export function TranscriptBubble({
  message,
  showTranslation,
  onPlayAudio,
  index,
  isFlipped,
}: TranscriptBubbleProps) {
  const isSender = !showTranslation;
  const colorScheme = useColorScheme();

  const senderBg = useThemeColor(
    { light: '#E8E8ED', dark: '#2C2C2E' },
    'background',
  );
  const receiverBg = useThemeColor(
    { light: '#F0F0F0', dark: '#1C1C1E' },
    'background',
  );
  const mutedColor = useThemeColor(
    { light: '#8E8E93', dark: '#636366' },
    'text',
  );

  const primaryText = showTranslation ? message.translatedText : message.originalText;
  const secondaryText = showTranslation ? message.originalText : message.translatedText;
  const primaryLang = showTranslation
    ? getLanguageByCode(message.translatedLanguage)
    : getLanguageByCode(message.originalLanguage);

  const hasAudio = showTranslation && message.ttsAudioBase64;
  const entering = isFlipped ? FadeInDown.delay(index * 50).springify() : FadeInUp.delay(index * 50).springify();

  const copyText = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const hasDifferentTexts = secondaryText !== primaryText;

  return (
    <Animated.View entering={entering}>
      <Host style={styles.hostWrapper} colorScheme={colorScheme ?? 'light'}>
        <ContextMenu>
          <ContextMenu.Trigger>
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: isSender ? senderBg : receiverBg,
                  borderBottomRightRadius: isSender ? 4 : 20,
                  borderBottomLeftRadius: isSender ? 20 : 4,
                },
              ]}
            >
              <View style={styles.header}>
                <ThemedText style={[styles.langLabel, { color: '#007AFF' }]}>
                  {primaryLang?.nativeName ?? primaryLang?.name}
                </ThemedText>
                {hasAudio && onPlayAudio && (
                  <Pressable
                    onPress={() => onPlayAudio(message.ttsAudioBase64!)}
                    hitSlop={8}
                    style={({ pressed }) => [styles.playButton, pressed && { opacity: 0.5 }]}
                  >
                    <IconSymbol name="speaker.wave.2.fill" size={14} color={mutedColor} />
                  </Pressable>
                )}
              </View>
              <ThemedText style={styles.primaryText}>{primaryText}</ThemedText>
              {hasDifferentTexts && (
                <View style={[styles.secondaryBlock, { borderTopColor: mutedColor + '30' }]}>
                  <ThemedText style={[styles.secondaryText, { color: mutedColor }]}>
                    {secondaryText}
                  </ThemedText>
                </View>
              )}
            </View>
          </ContextMenu.Trigger>
          <ContextMenu.Items>
            <SwiftButton systemImage="doc.on.doc" onPress={() => copyText(primaryText)}>
              Copy
            </SwiftButton>
            {hasDifferentTexts && (
              <SwiftButton systemImage="doc.on.doc" onPress={() => copyText(secondaryText)}>
                Copy Translation
              </SwiftButton>
            )}
            {hasDifferentTexts && (
              <SwiftButton systemImage="doc.on.doc.fill" onPress={() => copyText(`${primaryText}\n\n${secondaryText}`)}>
                Copy Both
              </SwiftButton>
            )}
          </ContextMenu.Items>
        </ContextMenu>
      </Host>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hostWrapper: {
    alignSelf: 'stretch',
    marginVertical: 4,
    marginHorizontal: 14,
  },
  bubble: {
    borderRadius: 20,
    padding: 14,
    maxWidth: '82%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  langLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  playButton: {
    padding: 4,
  },
  primaryText: {
    fontSize: 16,
    lineHeight: 22,
  },
  secondaryBlock: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  secondaryText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
