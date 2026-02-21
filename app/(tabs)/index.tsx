import { StyleSheet, Alert } from 'react-native';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { SplitScreenLayout } from '@/components/translation/SplitScreenLayout';
import { PersonPanel } from '@/components/translation/PersonPanel';
import { useConversation } from '@/hooks/useConversation';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { useSettings } from '@/hooks/useSettings';

export default function ConversationScreen() {
  const settings = useSettings();
  const conversation = useConversation({
    apiKey: settings.apiKey,
    initialLangA: settings.personALang,
    initialLangB: settings.personBLang,
    onLangAChange: settings.setPersonALang,
    onLangBChange: settings.setPersonBLang,
    translateMode: settings.translateMode,
    ttsGender: settings.ttsGender,
  });
  const audioPlayer = useAudioPlayer();
  const insets = useSafeAreaInsets();

  if (!settings.apiKey) {
    return (
      <ThemedView style={[styles.empty, { paddingTop: insets.top }]}>
        <IconSymbol name="globe" size={48} color="#8E8E93" />
        <ThemedText type="title" style={styles.title}>mozhi</ThemedText>
        <ThemedText style={styles.hint}>
          Go to Settings and add your Sarvam AI API key to start translating.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 50 }]}>
      <SplitScreenLayout
        langA={conversation.personADetected || conversation.personATarget}
        langB={conversation.personBDetected || conversation.personBTarget}
        hasMessages={conversation.messages.length > 0}
        onNewConversation={conversation.resetConversation}
        topPanel={
          <PersonPanel
            speaker="B"
            languageCode={conversation.personBTarget}
            detectedLanguage={conversation.personBDetected}
            onLanguageChange={conversation.setPersonBTarget}
            messages={conversation.messages}
            onToggleRecording={conversation.toggleSpeakerB}
            isRecording={conversation.recorderB.isListening}
            isProcessing={conversation.isProcessingB}
            disabled={conversation.recorderA.isListening}
            onPlayAudio={audioPlayer.playBase64Audio}
            partialTranscript={conversation.partialTranscriptB}
            meterLevel={conversation.meterLevelB}
            isFlipped
          />
        }
        bottomPanel={
          <PersonPanel
            speaker="A"
            languageCode={conversation.personATarget}
            detectedLanguage={conversation.personADetected}
            onLanguageChange={conversation.setPersonATarget}
            messages={conversation.messages}
            onToggleRecording={conversation.toggleSpeakerA}
            isRecording={conversation.recorderA.isListening}
            isProcessing={conversation.isProcessingA}
            disabled={conversation.recorderB.isListening}
            onPlayAudio={audioPlayer.playBase64Audio}
            partialTranscript={conversation.partialTranscriptA}
            meterLevel={conversation.meterLevelA}
          />
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  hint: {
    textAlign: 'center',
    opacity: 0.5,
    fontSize: 16,
    lineHeight: 22,
  },
});
