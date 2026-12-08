import React, { useMemo } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { ProductImage } from '../common/ProductImage';
import { THEME } from '../../constants/theme';
import { SPACE } from '../../constants/ui';
import { useAppData } from '../../context/AppDataContext';
import { useLanguage } from '../../context/LanguageContext';
import type { Puja } from '../../data/mockData';
import { rupees } from '../../utils/format';
import { SectionHeader } from './SectionHeader';

interface Props {
  onSelectPuja: (puja: Puja) => void;
  onViewAllPress: () => void;
}

export const PopularPujas: React.FC<Props> = ({ onSelectPuja, onViewAllPress }) => {
  const { pujas } = useAppData();
  const { language } = useLanguage();
  const hi = language === 'hi';
  const list = useMemo(() => {
    const popular = pujas.filter((p) => p.isPopular);
    return (popular.length ? popular : pujas).slice(0, 8);
  }, [pujas]);

  if (!list.length) return null;

  return (
    <View>
      <SectionHeader title={hi ? 'लोकप्रिय पूजा' : 'Popular pujas'} actionLabel={hi ? 'सभी देखें' : 'See all'} onAction={onViewAllPress} />
      <FlatList
        data={list}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ width: SPACE.md }} />}
        renderItem={({ item, index }) => (
          <View>
            <TouchableOpacity activeOpacity={0.9} onPress={() => onSelectPuja(item)} style={styles.card} accessibilityRole="button" accessibilityLabel={`${item.name}, ${rupees(item.startingPrice)}`}>
              <ProductImage source={item.image} categoryKey="PUJA" seed={item.category} style={styles.image} iconSize={64} />
              <LinearGradient colors={['transparent', 'rgba(28,12,6,0.55)', 'rgba(28,12,6,0.94)']} locations={[0.35, 0.65, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.price}>
                <Text style={styles.priceText}>{rupees(item.startingPrice)}</Text>
              </View>
              <View style={styles.body}>
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={3}>{item.name}</Text>
                  <Text style={styles.duration} numberOfLines={1}>{item.duration}</Text>
                </View>
                <View style={styles.go}>
                  <ArrowUpRight size={20} color={THEME.colors.heading} strokeWidth={2.6} />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingHorizontal: SPACE.lg },
  card: { width: 250, height: 310, borderRadius: 30, overflow: 'hidden', backgroundColor: '#C2410C' },
  image: { width: '100%', height: '100%' },
  price: { position: 'absolute', top: 14, left: 14, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  priceText: { fontSize: 14, fontWeight: '800', color: THEME.colors.heading },
  body: { position: 'absolute', left: 16, right: 14, bottom: 16, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  name: { color: '#FFFFFF', fontSize: 20, lineHeight: 26, fontWeight: '800' },
  duration: { color: 'rgba(255,255,255,0.78)', fontSize: 12.5, marginTop: 4 },
  go: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
