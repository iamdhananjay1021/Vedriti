import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { FONT, Text } from '../ui/Typography';

export const BrandMark: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <Image
    source={size > 60 ? require('../../../assets/images/brand-mark-large.png') : require('../../../assets/images/brand-mark.png')}
    style={{ width: size, height: size }}
    resizeMode="contain"
    resizeMethod="resize"
    fadeDuration={0}
    accessibilityLabel="Om"
  />
);

export const BrandLogo: React.FC<{ size?: number }> = ({ size = 40 }) => {
  const word = { fontSize: Math.round(size * 0.6), lineHeight: Math.round(size * 0.82) };
  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="VedRit">
      <BrandMark size={size} />
      <Text style={[styles.wordmark, word]} numberOfLines={1}>
        Ved<Text style={[styles.wordmark, word, styles.accent]}>Rit</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wordmark: { fontFamily: FONT.brand, color: '#24130B', letterSpacing: -0.4, includeFontPadding: false },
  accent: { color: '#F4593F' },
});
