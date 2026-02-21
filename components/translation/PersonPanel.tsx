import { View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AdaptiveGlass } from '@/components/ui/GlassView';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getLanguageByCode } from '@/constants/languages';
import { ConversationList } from './ConversationList';
import { MicButton } from './PushToTalkButton';
import { LanguagePicker } from './LanguagePicker';
import type { ConversationMessage } from '@/services/sarvam/types';

interface PersonPanelProps {
  speaker: 'A' | 'B';
  languageCode: string;
  detectedLanguage?: string;
  onLanguageChange: (code: string) => void;
  messages: ConversationMessage[];
  onToggleRecording: () => void;
  isRecording: boolean;
  isProcessing: boolean;
  disabled: boolean;
  onPlayAudio?: (base64: string) => void;
  partialTranscript?: string;
  isFlipped?: boolean;
  meterLevel?: number;
}

export function PersonPanel({
  speaker,
  languageCode,
  detectedLanguage,
  onLanguageChange,
  messages,
  onToggleRecording,
  isRecording,
  isProcessing,
  disabled,
  onPlayAudio,
  partialTranscript,
  isFlipped,
  meterLevel,
}: PersonPanelProps) {
  const [pickerVisible, setPickerVisible] = useState(false);

  const accentColor = useThemeColor(
    { light: '#555', dark: '#aaa' },
    'tint',
  );

  const panelBg = useThemeColor(
    { light: '#FAFAFA', dark: '#0A0A0A' },
    'background',
  );

  const mutedColor = useThemeColor(
    { light: '#999', dark: '#666' },
    'text',
  );

  const targetLang = getLanguageByCode(languageCode);
  const detectedLang = detectedLanguage ? getLanguageByCode(detectedLanguage) : null;

  return (
    <View style={[styles.container, { backgroundColor: panelBg }]}>
      {/* Glass header strip */}
      <AdaptiveGlass style={styles.header} glassStyle="clear">
        <View style={styles.headerLeft}>
          {detectedLang && (
            <ThemedText style={[styles.detectedLabel, { color: mutedColor }]}>
              Speaking {detectedLang.name}
            </ThemedText>
          )}
        </View>
        <Pressable
          onPress={() => setPickerVisible(true)}
          style={({ pressed }) => [styles.targetChip, pressed && { opacity: 0.6 }]}
        >
          <IconSymbol name="globe" size={14} color={accentColor} />
          <ThemedText style={[styles.targetLabel, { color: accentColor }]}>
            {targetLang?.nativeName ?? targetLang?.name}
          </ThemedText>
        </Pressable>
      </AdaptiveGlass>

      {/* Messages */}
      <View style={styles.messages}>
        <ConversationList
          messages={messages}
          viewer={speaker}
          onPlayAudio={onPlayAudio}
          isFlipped={isFlipped}
        />
      </View>

      {/* Live partial transcript */}
      {!!partialTranscript && (
        <Animated.View entering={FadeIn} style={styles.partialBar}>
          <ThemedText style={[styles.partialText, { color: mutedColor }]} numberOfLines={2}>
            {partialTranscript}
          </ThemedText>
        </Animated.View>
      )}

      {/* Controls */}
      <View style={styles.controls}>
        {isProcessing && (
          <Animated.View entering={FadeIn} style={styles.processingHint}>
            <ActivityIndicator size="small" color={accentColor} />
            <ThemedText style={[styles.hintText, { color: accentColor }]}>
              Translating...
            </ThemedText>
          </Animated.View>
        )}
        {isRecording && !isProcessing && (
          <Animated.View entering={FadeIn} style={styles.recordingHint}>
            <ThemedText style={[styles.hintText, { color: '#EF4444' }]}>
              Listening...
            </ThemedText>
          </Animated.View>
        )}
        <MicButton
          onPress={onToggleRecording}
          isRecording={isRecording}
          disabled={disabled}
          color={accentColor}
          meterLevel={meterLevel}
        />
      </View>

      <LanguagePicker
        visible={pickerVisible}
        onSelect={onLanguageChange}
        onClose={() => setPickerVisible(false)}
        selectedCode={languageCode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  detectedLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  targetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  targetLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  messages: {
    flex: 1,
  },
  partialBar: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  partialText: {
    fontSize: 13,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  controls: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  processingHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: -4,
  },
  recordingHint: {
    marginBottom: -4,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
