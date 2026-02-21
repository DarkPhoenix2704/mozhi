import { FlatList, StyleSheet, View, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native';
import { useRef, useEffect, useCallback } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { TranscriptBubble } from './TranscriptBubble';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import type { ConversationMessage } from '@/services/sarvam/types';

interface ConversationListProps {
  messages: ConversationMessage[];
  viewer: 'A' | 'B';
  onPlayAudio?: (base64: string) => void;
  isFlipped?: boolean;
}

export function ConversationList({ messages, viewer, onPlayAudio, isFlipped }: ConversationListProps) {
  const listRef = useRef<FlatList<ConversationMessage>>(null);
  const emptyColor = useThemeColor({ light: '#C0C0C0', dark: '#555' }, 'text');
  const panelBg = useThemeColor({ light: '#FAFAFA', dark: '#0A0A0A' }, 'background');
  const shadowOpacity = useSharedValue(0);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
    }
  }, [messages.length]);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = e.nativeEvent.contentOffset.y;
    shadowOpacity.value = withTiming(offset > 10 ? 1 : 0, { duration: 200 });
  }, [shadowOpacity]);

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: shadowOpacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, messages.length === 0 && styles.emptyList]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => (
          <TranscriptBubble
            message={item}
            showTranslation={item.speaker !== viewer}
            onPlayAudio={onPlayAudio}
            index={index}
            isFlipped={isFlipped}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconSymbol name="mic.fill" size={32} color={emptyColor} />
            <ThemedText style={[styles.emptyText, { color: emptyColor }]}>
              Tap the mic to start talking
            </ThemedText>
          </View>
        }
      />
      {messages.length > 0 && (
        <Animated.View style={[styles.topShadow, shadowStyle]} pointerEvents="none">
          <LinearGradient
            colors={[panelBg, panelBg + '00']}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  list: {
    paddingVertical: 8,
    flexGrow: 1,
  },
  emptyList: {
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 20,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
  },
  topShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 24,
  },
});
