import React from 'react';
import { Pressable, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown, ZoomIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from '../common/BrandLogo';
import { FONT, Text } from '../ui/Typography';
import { THEME } from '../../constants/theme';

export const WelcomeView: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const { width: w, height: h } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shape = `M0 ${h * 0.5} L${w * 0.25} ${h * 0.69} Q${w * 0.35} ${h * 0.755} ${w * 0.45} ${h * 0.69} L${w} ${h * 0.37} L${w} ${h} L0 ${h} Z`;

  return (
    <Pressable style={styles.root} onPress={onStart} accessible={false}>
      <Animated.View entering={SlideInDown.duration(750)} style={StyleSheet.absoluteFill}>
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id="wave" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.35" stopColor="#F7A94E" />
              <Stop offset="0.68" stopColor="#D9601F" />
              <Stop offset="1" stopColor="#8E2F12" />
            </LinearGradient>
          </Defs>
          <Path d={shape} fill="url(#wave)" />
        </Svg>
      </Animated.View>

      <View style={[styles.brand, { paddingTop: h * 0.13 }]}>
        <Animated.View entering={ZoomIn.delay(350).duration(500)}>
          <BrandMark size={112} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(550).duration(450)} style={styles.names}>
          <Text style={styles.name}>VEDRIT</Text>
          <Text style={styles.tag}>{THEME.brand.subTagline}</Text>
        </Animated.View>
      </View>

      <Animated.View entering={FadeIn.delay(850).duration(450)} style={[styles.startWrap, { bottom: insets.bottom + 28 }]}>
        <TouchableOpacity onPress={onStart} style={styles.start} activeOpacity={0.7} accessibilityRole="button">
          <Text style={styles.startText}>Start</Text>
          <View style={styles.startBar} />
        </TouchableOpacity>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  brand: { alignItems: 'center' },
  names: { alignItems: 'center', marginTop: 22 },
  name: { fontSize: 32, fontFamily: FONT.brand, color: THEME.colors.deepTerracotta, letterSpacing: -0.6 },
  tag: { fontSize: 14, color: THEME.colors.mutedText, marginTop: 8 },
  startWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  start: { alignItems: 'center', paddingHorizontal: 60, paddingVertical: 10 },
  startText: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  startBar: { width: 150, height: 5, borderRadius: 3, backgroundColor: '#FFFFFF', marginTop: 18 },
});
