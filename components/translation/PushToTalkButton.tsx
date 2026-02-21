import { Pressable, StyleSheet, Platform } from 'react-native';
import { useCallback, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import {
  GlassView as NativeGlassView,
  isGlassEffectAPIAvailable,
} from 'expo-glass-effect';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface MicButtonProps {
  onPress: () => void;
  isRecording: boolean;
  disabled?: boolean;
  color: string;
  meterLevel?: number; // 0-1 normalized audio level
}

export function MicButton({
  onPress,
  isRecording,
  disabled,
  color,
  meterLevel = 0,
}: MicButtonProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const scale = useSharedValue(1);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring3 = useSharedValue(0);
  const glow = useSharedValue(0);
  const meter = useSharedValue(0);

  useEffect(() => {
    if (isRecording) {
      scale.value = withSpring(1.1, { damping: 8, stiffness: 200 });
      glow.value = withTiming(1, { duration: 300 });
      ring1.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }),
        ),
        -1,
      );
      ring2.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withDelay(450, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) })),
        ),
        -1,
      );
      ring3.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withDelay(900, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) })),
        ),
        -1,
      );
    } else {
      scale.value = withSpring(1, { damping: 12, stiffness: 200 });
      glow.value = withTiming(0, { duration: 250 });
      ring1.value = withTiming(0, { duration: 250 });
      ring2.value = withTiming(0, { duration: 250 });
      ring3.value = withTiming(0, { duration: 250 });
    }
  }, [isRecording, scale, glow, ring1, ring2, ring3]);

  // Drive meter ring from audio level
  useEffect(() => {
    if (isRecording) {
      meter.value = withTiming(meterLevel, { duration: 100 });
    } else {
      meter.value = withTiming(0, { duration: 200 });
    }
  }, [meterLevel, isRecording, meter]);

  const meterStyle = useAnimatedStyle(() => ({
    opacity: meter.value * 0.5,
    transform: [{ scale: 1 + meter.value * 0.6 }],
  }));

  const handlePress = useCallback(() => {
    Haptics.impactAsync(
      isRecording ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy,
    );
    onPress();
  }, [onPress, isRecording]);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.25,
    transform: [{ scale: 1 + glow.value * 0.4 }],
  }));

  const makeRingStyle = (ringValue: { value: number }) =>
    useAnimatedStyle(() => ({
      opacity: (1 - ringValue.value) * 0.6,
      transform: [{ scale: 1 + ringValue.value * 1.8 }],
    }));

  const ring1Style = makeRingStyle(ring1);
  const ring2Style = makeRingStyle(ring2);
  const ring3Style = makeRingStyle(ring3);

  const iconColor = isRecording ? '#fff' : (isDark ? '#fff' : '#333');

  const renderGlassButton = () => {
    // Native liquid glass on iOS 26+
    if (isGlassEffectAPIAvailable()) {
      return (
        <Animated.View style={[styles.buttonOuter, buttonStyle]}>
          <NativeGlassView
            style={styles.glassButton}
            glassEffectStyle="regular"
          >
            <IconSymbol
              name={isRecording ? 'mic.slash.fill' : 'mic.fill'}
              size={28}
              color={iconColor}
            />
          </NativeGlassView>
        </Animated.View>
      );
    }

    // BlurView fallback on older iOS
    if (Platform.OS === 'ios') {
      return (
        <Animated.View style={[styles.buttonOuter, styles.glassShadow, buttonStyle]}>
          <BlurView
            style={styles.glassButton}
            intensity={50}
            tint={isDark ? 'dark' : 'light'}
          >
            <IconSymbol
              name={isRecording ? 'mic.slash.fill' : 'mic.fill'}
              size={28}
              color={iconColor}
            />
          </BlurView>
        </Animated.View>
      );
    }

    // Android/Web fallback
    return (
      <Animated.View
        style={[
          styles.buttonOuter,
          styles.glassButton,
          styles.glassShadow,
          {
            backgroundColor: isDark
              ? 'rgba(255,255,255,0.12)'
              : 'rgba(255,255,255,0.7)',
          },
          buttonStyle,
        ]}
      >
        <IconSymbol
          name={isRecording ? 'mic.slash.fill' : 'mic.fill'}
          size={28}
          color={iconColor}
        />
      </Animated.View>
    );
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      style={[styles.wrapper, disabled && styles.disabled]}
    >
      {/* Voice level meter ring — reacts to mic input */}
      <Animated.View
        style={[styles.meterRing, { backgroundColor: '#EF4444' }, meterStyle]}
      />

      {/* Recording effects — only visible when recording */}
      <Animated.View
        style={[styles.glow, { backgroundColor: '#EF4444' }, glowStyle]}
      />
      <Animated.View style={[styles.ring, { borderColor: '#EF4444' }, ring1Style]} />
      <Animated.View style={[styles.ring, { borderColor: '#EF4444' }, ring2Style]} />
      <Animated.View style={[styles.ring, { borderColor: '#EF4444' }, ring3Style]} />

      {isRecording ? (
        <Animated.View
          style={[
            styles.buttonOuter,
            styles.recordingButton,
            buttonStyle,
          ]}
        >
          <IconSymbol name="mic.slash.fill" size={28} color="#fff" />
        </Animated.View>
      ) : (
        renderGlassButton()
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 100,
    height: 100,
  },
  disabled: {
    opacity: 0.3,
  },
  meterRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  glow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  ring: {
    position: 'absolute',
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
  },
  buttonOuter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    overflow: 'hidden',
  },
  glassButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glassShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  recordingButton: {
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
