import { Platform, View, StyleSheet, type ViewProps, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import {
  GlassView as NativeGlassView,
  isGlassEffectAPIAvailable,
  type GlassStyle,
} from 'expo-glass-effect';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface AdaptiveGlassProps extends ViewProps {
  /** Glass style: 'regular' (default frosted) or 'clear' (lighter). */
  glassStyle?: GlassStyle;
  /** Optional tint color for the glass effect. */
  tintColor?: string;
  /** Fallback background for non-iOS platforms. */
  fallbackBg?: string;
  /** Disable the outer shadow (useful for inline/nested glass). */
  noShadow?: boolean;
}

/**
 * Adaptive glass wrapper with convincing visual fallbacks:
 * - iOS 26+: Native Liquid Glass via expo-glass-effect
 * - Older iOS: BlurView with glass-like border + shadow treatment
 * - Android/Web: Semi-transparent backdrop with glass-like border + shadow
 */
export function AdaptiveGlass({
  style,
  children,
  glassStyle = 'regular',
  tintColor,
  fallbackBg,
  noShadow,
  ...rest
}: AdaptiveGlassProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // iOS 26+ — native liquid glass
  if (isGlassEffectAPIAvailable()) {
    return (
      <NativeGlassView
        style={style}
        glassEffectStyle={glassStyle}
        tintColor={tintColor}
        {...rest}
      >
        {children}
      </NativeGlassView>
    );
  }

  // Glass visual cues for fallback
  const isRegular = glassStyle === 'regular';

  const borderTop = isDark
    ? 'rgba(255,255,255,0.18)'
    : 'rgba(255,255,255,0.7)';
  const borderOuter = isDark
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(0,0,0,0.06)';

  const bgColor = fallbackBg || (isDark
    ? isRegular ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.04)'
    : isRegular ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.35)');

  const shadowStyle: ViewStyle = noShadow ? {} : {
    shadowColor: isDark ? '#000' : '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.4 : 0.08,
    shadowRadius: 12,
    elevation: 4,
  };

  // Older iOS — BlurView + glass border treatment
  if (Platform.OS === 'ios') {
    return (
      <View
        style={[
          style,
          shadowStyle,
          {
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: borderOuter,
            borderTopColor: borderTop,
          },
        ]}
        {...rest}
      >
        <BlurView
          style={StyleSheet.absoluteFill}
          intensity={isRegular ? 60 : 35}
          tint={isDark ? 'dark' : 'light'}
        />
        {/* Specular highlight along top edge */}
        <View
          style={[
            glassFallbackStyles.highlight,
            { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.4)' },
          ]}
        />
        {children}
      </View>
    );
  }

  // Android / Web — styled semi-transparent view
  return (
    <View
      style={[
        style,
        shadowStyle,
        {
          backgroundColor: bgColor,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: borderOuter,
          borderTopColor: borderTop,
        },
      ]}
      {...rest}
    >
      {/* Specular highlight */}
      <View
        style={[
          glassFallbackStyles.highlight,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.3)' },
        ]}
      />
      {children}
    </View>
  );
}

const glassFallbackStyles = StyleSheet.create({
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
});
