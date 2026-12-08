import React from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../ui/Typography';
import { LinearGradient } from 'expo-linear-gradient';
import { CircleDot, Flame, Gem, Package, Sparkles, Triangle } from 'lucide-react-native';
import { THEME } from '../../constants/theme';

const ICONS: Record<string, React.ElementType> = {
  PUJA_KIT: Package,
  GEMSTONE: Gem,
  RUDRAKSHA: CircleDot,
  YANTRA: Triangle,
  BRACELET: CircleDot,
  SAMAGRI: Package,
  DHOOP: Package,
  OTHER: Package,
};

const PALETTES: readonly [string, string][] = [
  ['#FFF5E9', '#FBE5C8'], // Warm Sandalwood / Pukhraj
  ['#FEECE8', '#FAC8BF'], // Coral Moonga / Terracotta
  ['#EFF9F0', '#CFECD3'], // Emerald Panna / Bilva Leaf
  ['#F3EEFD', '#D9C8F5'], // Rudraksha / Sapphire Amethyst
  ['#FFFBEA', '#FEEBA2'], // Sacred Gold Shree Yantra
];

const paletteFor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTES[hash % PALETTES.length];
};

interface Props {
  source?: any;
  categoryKey?: string;
  seed?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  iconSize?: number;
}

export const ProductImage: React.FC<Props> = ({ source, categoryKey = 'OTHER', seed = '', style, imageStyle, iconSize = 34 }) => {
  const isPuja = categoryKey === 'PUJA';
  const Icon = ICONS[categoryKey] ?? Package;
  const colors = isPuja
    ? paletteFor(seed)
    : categoryKey === 'GEMSTONE'
    ? PALETTES[0]
    : categoryKey === 'RUDRAKSHA'
    ? PALETTES[3]
    : categoryKey === 'YANTRA'
    ? PALETTES[4]
    : categoryKey === 'BRACELET'
    ? PALETTES[1]
    : PALETTES[2];

  return (
    <View style={[styles.box, style]}>
      {source ? (
        <Image source={source} style={[StyleSheet.absoluteFill, imageStyle]} resizeMode="cover" />
      ) : (
        <LinearGradient colors={colors} style={styles.placeholder}>
          {isPuja ? (
            <Text style={[styles.om, { fontSize: iconSize * 1.6, lineHeight: iconSize * 2.1 }]}>ॐ</Text>
          ) : (
            <Icon size={iconSize} color={THEME.colors.deepTerracotta} strokeWidth={1.6} />
          )}
        </LinearGradient>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: '#F6EBDD' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  om: { color: THEME.colors.deepTerracotta, opacity: 0.85, includeFontPadding: false },
});
