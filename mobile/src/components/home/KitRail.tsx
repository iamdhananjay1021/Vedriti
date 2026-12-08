import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Check, Plus } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { THEME } from '../../constants/theme';
import { SPACE } from '../../constants/ui';
import { useAppData } from '../../context/AppDataContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { ProductImage } from '../common/ProductImage';
import { rupees } from '../../utils/format';
import { SectionHeader } from './SectionHeader';

export const KitRail: React.FC<{ onViewAll: () => void }> = ({ onViewAll }) => {
  const { kits } = useAppData();
  const cart = useCart();
  const { language } = useLanguage();
  const hi = language === 'hi';
  const list = kits.filter((k) => k.inStock).slice(0, 4);
  if (!list.length) return null;

  return (
    <View>
      <SectionHeader title={hi ? 'पूजा स्टोर' : 'Shop'} actionLabel={hi ? 'सभी देखें' : 'See all'} onAction={onViewAll} />
      <View style={styles.grid}>
        {list.map((item, index) => {
          const inCart = cart.lines.some((l) => l.kit.id === item.id);
          return (
            <View key={item.id} style={styles.cell}>
              <TouchableOpacity activeOpacity={0.9} onPress={onViewAll} style={styles.card} accessibilityRole="button" accessibilityLabel={`${item.name}, ${rupees(item.price)}`}>
                <ProductImage source={item.image} categoryKey={item.categoryKey} style={styles.image} iconSize={48} />
                <View style={styles.body}>
                  <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                  <View style={styles.bottom}>
                    <View style={styles.flex}>
                      <Text style={styles.price}>{rupees(item.price)}</Text>
                      {item.originalPrice > item.price ? <Text style={styles.strike}>{rupees(item.originalPrice)}</Text> : null}
                    </View>
                    <TouchableOpacity
                      onPress={() => cart.add(item)}
                      hitSlop={6}
                      style={[styles.add, inCart && styles.addDone]}
                      accessibilityRole="button"
                      accessibilityLabel={hi ? 'कार्ट में जोड़ें' : 'Add to cart'}
                    >
                      {inCart ? <Check size={18} color="#FFFFFF" strokeWidth={3} /> : <Plus size={20} color="#FFFFFF" strokeWidth={3} />}
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: SPACE.lg, rowGap: 10 },
  cell: { width: '48.5%' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, padding: 7 },
  image: { width: '100%', aspectRatio: 1, borderRadius: 20 },
  body: { paddingHorizontal: 6, paddingTop: 9, paddingBottom: 4 },
  name: { fontSize: 13.5, fontWeight: '600', lineHeight: 18, minHeight: 38, color: THEME.colors.heading },
  bottom: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  price: { fontSize: 17, fontWeight: '800', color: THEME.colors.heading },
  strike: { fontSize: 11, color: THEME.colors.mutedText, textDecorationLine: 'line-through' },
  add: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  addDone: { backgroundColor: '#15803D' },
});
