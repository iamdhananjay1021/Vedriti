import React, { useState } from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useArt } from '../../constants/artwork';

const PRODUCT_ART: Record<string, string> = {
  GEMSTONE: 'store.gemstone',
  RUDRAKSHA: 'store.rudraksha',
  YANTRA: 'store.yantra',
  BRACELET: 'store.bracelet',
  PUJA_KIT: 'store.puja-kit',
  SAMAGRI: 'store.samagri',
  DHOOP: 'store.samagri',
};

const PUJA_ART: [RegExp, string][] = [
  [/ganesh/i, 'deity.ganesha'],
  [/shiv|rudra|mahadev/i, 'deity.shiva'],
  [/satyanarayan|vishnu|krishna/i, 'deity.krishna'],
  [/lakshmi|laxmi/i, 'deity.lakshmi'],
  [/durga|devi/i, 'deity.durga'],
  [/hanuman/i, 'deity.hanuman'],
];

interface Props {
  source?: any;
  categoryKey?: string;
  seed?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  iconSize?: number;
}

export const ProductImage: React.FC<Props> = ({ source, categoryKey = 'OTHER', seed = '', style, imageStyle }) => {
  const art = useArt();
  const [failed, setFailed] = useState(false);
  const fallbackKey = categoryKey === 'PUJA' ? PUJA_ART.find(([pattern]) => pattern.test(seed))?.[1] ?? 'tile.puja' : PRODUCT_ART[categoryKey] ?? 'store.all';
  const given = typeof source === 'string' ? (source ? { uri: source } : null) : source;
  const shown = given && !failed ? given : art(fallbackKey);

  return (
    <View style={[styles.box, style]}>
      <Image source={shown} style={[styles.image, imageStyle]} resizeMode="cover" onError={() => setFailed(true)} fadeDuration={0} />
    </View>
  );
};

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: '#FFEDE4' },
  image: { width: '100%', height: '100%' },
});
