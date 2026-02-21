import { ScrollView, TextInput, StyleSheet, View, Pressable, Alert, ActivityIndicator, Linking, useColorScheme } from 'react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { ContextMenu, Button as SwiftButton, Host } from '@expo/ui/swift-ui';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSettings, type TranslateMode, type TTSGender } from '@/hooks/useSettings';
import { createSarvamClient } from '@/services/sarvam/client';
import { translate } from '@/services/sarvam/translate';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

const TRANSLATE_MODES: { key: TranslateMode; label: string }[] = [
  { key: 'formal', label: 'Formal' },
  { key: 'modern-colloquial', label: 'Modern Colloquial' },
  { key: 'classic-colloquial', label: 'Classic Colloquial' },
  { key: 'code-mixed', label: 'Code-Mixed' },
];

const TTS_GENDERS: { key: TTSGender; label: string }[] = [
  { key: 'Male', label: 'Male' },
  { key: 'Female', label: 'Female' },
];

export default function SettingsScreen() {
  const { apiKey, setApiKey, translateMode, setTranslateMode, ttsGender, setTTSGender } = useSettings();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const inputColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({ light: '#8E8E93', dark: '#636366' }, 'text');
  const [isTesting, setIsTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      Alert.alert('No API Key', 'Enter an API key first.');
      return;
    }
    setIsTesting(true);
    try {
      const client = createSarvamClient(apiKey);
      await translate(client, {
        input: 'Hello',
        source_language_code: 'en-IN',
        target_language_code: 'hi-IN',
      });
      Alert.alert('Success', 'Your API key is valid.');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Could not validate the API key.';
      Alert.alert('Invalid Key', message);
    } finally {
      setIsTesting(false);
    }
  };

  const currentModeLabel = TRANSLATE_MODES.find((m) => m.key === translateMode)?.label ?? 'Formal';

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title" style={styles.title}>Settings</ThemedText>

        {/* API Key Section */}
        <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
          Sarvam AI API Key
        </ThemedText>
        <View style={[
          styles.inputWrapper,
          {
            backgroundColor: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.04)',
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
          },
        ]}>
          <TextInput
            style={[styles.input, { color: inputColor }]}
            value={apiKey}
            onChangeText={setApiKey}
            placeholder="Enter your API key"
            placeholderTextColor={isDark ? '#555' : '#aaa'}
            secureTextEntry={!showKey}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable onPress={() => setShowKey((v) => !v)} style={styles.eyeBtn} hitSlop={8}>
            <IconSymbol name={showKey ? 'eye.slash.fill' : 'eye.fill'} size={18} color={mutedColor} />
          </Pressable>
        </View>
        <ThemedText style={[styles.hint, { color: mutedColor }]}>
          Stored locally on your device.
        </ThemedText>

        {/* Action buttons */}
        <View style={styles.actions}>
          <Pressable
            onPress={handleTestKey}
            disabled={isTesting}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            {isTesting ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <IconSymbol name="checkmark" size={16} color="#007AFF" />
            )}
            <ThemedText style={styles.actionLabel}>
              {isTesting ? 'Testing...' : 'Test API Key'}
            </ThemedText>
          </Pressable>

          <Pressable
            onPress={() => Linking.openURL('https://www.sarvam.ai')}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            <IconSymbol name="globe" size={16} color="#007AFF" />
            <ThemedText style={styles.actionLabel}>Get API Key</ThemedText>
          </Pressable>
        </View>

        {/* Translation Settings */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
            Translation
          </ThemedText>

          {/* Translation Mode */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <ThemedText style={styles.settingTitle}>Translation Mode</ThemedText>
              <ThemedText style={[styles.settingHint, { color: mutedColor }]}>
                Non-formal modes use the Mayura model
              </ThemedText>
            </View>
            <Host style={styles.pickerHost} colorScheme={colorScheme ?? 'light'}>
              <ContextMenu activationMethod="singlePress">
                <ContextMenu.Trigger>
                  <SwiftButton variant="glass" controlSize="small">
                    {currentModeLabel}
                  </SwiftButton>
                </ContextMenu.Trigger>
                <ContextMenu.Items>
                  {TRANSLATE_MODES.map((mode) => (
                    <SwiftButton
                      key={mode.key}
                      systemImage={translateMode === mode.key ? 'checkmark' : undefined}
                      onPress={() => setTranslateMode(mode.key)}
                    >
                      {mode.label}
                    </SwiftButton>
                  ))}
                </ContextMenu.Items>
              </ContextMenu>
            </Host>
          </View>

          {/* TTS Gender */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <ThemedText style={styles.settingTitle}>Voice Gender</ThemedText>
              <ThemedText style={[styles.settingHint, { color: mutedColor }]}>
                Text-to-speech voice for translations
              </ThemedText>
            </View>
            <Host style={styles.pickerHost} colorScheme={colorScheme ?? 'light'}>
              <ContextMenu activationMethod="singlePress">
                <ContextMenu.Trigger>
                  <SwiftButton variant="glass" controlSize="small">
                    {ttsGender}
                  </SwiftButton>
                </ContextMenu.Trigger>
                <ContextMenu.Items>
                  {TTS_GENDERS.map((g) => (
                    <SwiftButton
                      key={g.key}
                      systemImage={ttsGender === g.key ? 'checkmark' : undefined}
                      onPress={() => setTTSGender(g.key)}
                    >
                      {g.label}
                    </SwiftButton>
                  ))}
                </ContextMenu.Items>
              </ContextMenu>
            </Host>
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
            About
          </ThemedText>
          <View style={styles.aboutContent}>
            <ThemedText style={styles.aboutName}>mozhi</ThemedText>
            <ThemedText style={[styles.aboutDesc, { color: mutedColor }]}>
              Real-time voice translation for Indian languages.
              Powered by Sarvam AI.
            </ThemedText>
            <ThemedText style={[styles.version, { color: mutedColor }]}>
              Version {APP_VERSION}
            </ThemedText>
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    marginBottom: 28,
  },
  sectionLabel: {
    marginBottom: 8,
    marginLeft: 4,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
  },
  eyeBtn: {
    paddingHorizontal: 12,
  },
  hint: {
    fontSize: 13,
    marginTop: 8,
    marginLeft: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    marginTop: 32,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  settingInfo: {
    flex: 1,
    gap: 2,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  settingHint: {
    fontSize: 12,
  },
  pickerHost: {
    height: 32,
    minWidth: 120,
  },
  aboutContent: {
    gap: 6,
    marginLeft: 4,
  },
  aboutName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  aboutDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  version: {
    fontSize: 12,
    marginTop: 4,
  },
});
