import { View, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AdaptiveGlass } from '@/components/ui/GlassView';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getLanguageByCode } from '@/constants/languages';

interface SplitScreenLayoutProps {
  topPanel: React.ReactNode;
  bottomPanel: React.ReactNode;
  langA?: string;
  langB?: string;
  hasMessages?: boolean;
  onNewConversation?: () => void;
}

export function SplitScreenLayout({ topPanel, bottomPanel, langA, langB, hasMessages, onNewConversation }: SplitScreenLayoutProps) {
  const nameA = getLanguageByCode(langA ?? '')?.name;
  const nameB = getLanguageByCode(langB ?? '')?.name;
  const mutedColor = useThemeColor({ light: '#8E8E93', dark: '#636366' }, 'text');

  const handleNewConversation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onNewConversation?.();
  };

  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.container}>
      <View style={styles.topPanel}>{topPanel}</View>

      {/* Glass divider pill */}
      <View style={styles.dividerWrapper}>
        <AdaptiveGlass style={styles.divider} glassStyle="regular">
          {nameA && nameB && (
            <ThemedText style={styles.dividerText}>
              {nameA}  {'↔'}  {nameB}
            </ThemedText>
          )}
        </AdaptiveGlass>
        {hasMessages && onNewConversation && (
          <Pressable
            onPress={handleNewConversation}
            style={({ pressed }) => [pressed && { opacity: 0.5 }]}
            hitSlop={8}
          >
            <AdaptiveGlass style={styles.newBtn} glassStyle="regular" noShadow>
              <IconSymbol name="square.and.pencil" size={14} color={mutedColor} />
            </AdaptiveGlass>
          </Pressable>
        )}
      </View>

      <View style={styles.bottomPanel}>{bottomPanel}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topPanel: {
    flex: 1,
    transform: [{ rotate: '180deg' }],
  },
  bottomPanel: {
    flex: 1,
  },
  dividerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    gap: 8,
    zIndex: 1,
  },
  divider: {
    height: 32,
    paddingHorizontal: 22,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  newBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
