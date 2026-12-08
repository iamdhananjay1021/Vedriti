import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { BadgeCheck, Minus, Plus } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { ProductImage } from '../common/ProductImage';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';
import type { PujaKit } from '../../data/mockData';
import { rupees } from '../../utils/format';

interface Props {
  kit: PujaKit;
  width: number;
  index: number;
  quantity: number;
  onOpen: (kit: PujaKit) => void;
  onAdd: (kit: PujaKit) => void;
  onChangeQuantity: (kit: PujaKit, quantity: number) => void;
}

export const ProductCard: React.FC<Props> = ({ kit, width, index, quantity, onOpen, onAdd, onChangeQuantity }) => {
  const hi = useLanguage().language === 'hi';
  const discount = kit.originalPrice > kit.price ? Math.round(((kit.originalPrice - kit.price) / kit.originalPrice) * 100) : 0;
  const maxQty = Math.min(20, kit.stockQuantity);

  return (
    <View style={[styles.card, { width }]}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => onOpen(kit)} accessibilityRole="button" accessibilityLabel={`${kit.name}, ${rupees(kit.price)}`}>
        <View style={styles.media}>
          <ProductImage source={kit.image} categoryKey={kit.categoryKey} style={StyleSheet.absoluteFill} iconSize={46} />
          {discount > 0 ? (
            <View style={styles.discount}>
              <Text style={styles.discountText}>{discount}% {hi ? 'छूट' : 'off'}</Text>
            </View>
          ) : null}
          {kit.labCertificateUrl ? (
            <View style={styles.certified}>
              <BadgeCheck size={16} color="#15803D" />
            </View>
          ) : null}
          {!kit.inStock ? (
            <View style={styles.soldOut}>
              <Text style={styles.soldOutText}>{hi ? 'स्टॉक समाप्त' : 'Sold out'}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.name} numberOfLines={2}>{kit.name}</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <View style={styles.flex}>
          <Text style={styles.price} numberOfLines={1}>{rupees(kit.price)}</Text>
          {discount > 0 ? <Text style={styles.strike}>{rupees(kit.originalPrice)}</Text> : null}
        </View>
        {quantity > 0 ? null : (
          <TouchableOpacity
            style={[styles.add, !kit.inStock && styles.disabled]}
            disabled={!kit.inStock}
            onPress={() => onAdd(kit)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Add ${kit.name} to cart`}
          >
            <Plus size={20} color="#FFFFFF" strokeWidth={3} />
          </TouchableOpacity>
        )}
      </View>

      {quantity > 0 ? (
        <View style={styles.stepper}>
          <TouchableOpacity style={styles.step} onPress={() => onChangeQuantity(kit, quantity - 1)} accessibilityLabel="Decrease quantity" hitSlop={6}>
            <Minus size={16} color="#FFFFFF" strokeWidth={3} />
          </TouchableOpacity>
          <Text style={styles.quantity}>{quantity}</Text>
          <TouchableOpacity
            style={[styles.step, quantity >= maxQty && styles.disabled]}
            disabled={quantity >= maxQty}
            onPress={() => onChangeQuantity(kit, quantity + 1)}
            accessibilityLabel="Increase quantity"
            hitSlop={6}
          >
            <Plus size={16} color="#FFFFFF" strokeWidth={3} />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, padding: 7, marginBottom: 10, justifyContent: 'space-between' },
  media: { width: '100%', aspectRatio: 1, borderRadius: 20, overflow: 'hidden' },
  discount: { position: 'absolute', top: 8, left: 8, backgroundColor: '#F2546A', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  discountText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  certified: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  soldOut: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center' },
  soldOutText: { fontSize: 13, fontWeight: '800', color: THEME.colors.heading },
  name: { fontSize: 13.5, lineHeight: 18, minHeight: 38, fontWeight: '600', color: THEME.colors.heading, paddingHorizontal: 6, marginTop: 9 },
  footer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 3, minHeight: 48 },
  price: { fontSize: 17, fontWeight: '800', color: THEME.colors.heading },
  strike: { fontSize: 11, color: THEME.colors.mutedText, textDecorationLine: 'line-through' },
  add: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FF7A45', alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FF7A45', borderRadius: 20, height: 40, paddingHorizontal: 5, marginTop: 4 },
  step: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  quantity: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  disabled: { opacity: 0.4 },
});
