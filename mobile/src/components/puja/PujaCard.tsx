import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ArrowUpRight, Clock, Star } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { ProductImage } from '../common/ProductImage';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';
import { SHADOW, SPACE } from '../../constants/ui';
import type { Puja } from '../../data/mockData';
import { rupees } from '../../utils/format';

const MODES: Record<string, { en: string; hi: string }> = {
  ONLINE: { en: 'Online', hi: 'ऑनलाइन' },
  AT_HOME: { en: 'At home', hi: 'घर पर' },
  AT_TEMPLE: { en: 'Temple', hi: 'मंदिर' },
};

interface Props {
  puja: Puja;
  index?: number;
  onPress: (puja: Puja) => void;
}

export const PujaCard: React.FC<Props> = ({ puja, index = 0, onPress }) => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const hasReviews = (puja.reviewsCount ?? 0) > 0;

  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPress(puja)}
        style={styles.card}
        accessibilityRole="button"
        accessibilityLabel={`${puja.name}, from ${rupees(puja.startingPrice)}`}
      >
        <View style={styles.media}>
          <ProductImage source={puja.image} categoryKey="PUJA" seed={puja.category} style={StyleSheet.absoluteFill} iconSize={48} />
          <View style={styles.category}>
            <Text style={styles.categoryText} numberOfLines={1}>{puja.category}</Text>
          </View>
          {hasReviews ? (
            <View style={styles.rating}>
              <Star size={12} color="#F5B301" fill="#F5B301" />
              <Text style={styles.ratingText}>{puja.rating}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={2}>{puja.name}</Text>
          <View style={styles.chips}>
            <View style={styles.chip}>
              <Clock size={12} color={THEME.colors.deepTerracotta} />
              <Text style={styles.chipText}>{puja.duration}</Text>
            </View>
            {puja.modes.map((m) => (
              <View key={m} style={styles.chip}>
                <Text style={styles.chipText}>{MODES[m]?.[language] ?? m}</Text>
              </View>
            ))}
          </View>
          <View style={styles.footer}>
            <View>
              <Text style={styles.from}>{hi ? 'शुरुआती' : 'From'}</Text>
              <Text style={styles.price}>{rupees(puja.startingPrice)}</Text>
            </View>
            <View style={styles.cta}>
              <Text style={styles.ctaText}>{hi ? 'बुक करें' : 'Book'}</Text>
              <View style={styles.ctaIcon}>
                <ArrowUpRight size={18} color={THEME.colors.heading} strokeWidth={2.6} />
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACE.lg, marginBottom: SPACE.lg },
  card: { backgroundColor: '#FFFFFF', borderRadius: 30, padding: 8, ...SHADOW },
  media: { width: '100%', aspectRatio: 16 / 10, borderRadius: 24, overflow: 'hidden' },
  category: { position: 'absolute', top: 12, left: 12, maxWidth: '70%', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  categoryText: { fontSize: 12, fontWeight: '700', color: THEME.colors.deepTerracotta },
  rating: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  ratingText: { fontSize: 12, fontWeight: '800', color: THEME.colors.heading },
  body: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 6 },
  name: { fontSize: 19, lineHeight: 25, fontWeight: '800', color: THEME.colors.heading },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F8F1E8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontSize: 12, fontWeight: '600', color: THEME.colors.heading },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  from: { fontSize: 11, color: THEME.colors.mutedText },
  price: { fontSize: 22, fontWeight: '800', color: THEME.colors.heading },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F4693A', borderRadius: 999, paddingLeft: 20, paddingRight: 5, paddingVertical: 5 },
  ctaText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  ctaIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
