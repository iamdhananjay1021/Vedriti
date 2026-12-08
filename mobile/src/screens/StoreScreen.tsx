import React, { useEffect, useMemo, useState } from 'react';
import { trackItem } from '../services/attribution';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/ui/Typography';
import { ArrowRight, ChevronDown, ChevronUp, ShoppingBag, Truck } from 'lucide-react-native';
import { AppBackground } from '../components/common/AppBackground';
import { AppHeader } from '../components/common/AppHeader';
import { PujaSearchBar } from '../components/puja/PujaSearchBar';
import { ProductCard } from '../components/store/ProductCard';
import { ProductSheet } from '../components/store/ProductSheet';
import { Button, EmptyState } from '../components/ui';
import { THEME } from '../constants/theme';
import { SPACE } from '../constants/ui';
import { useAppData } from '../context/AppDataContext';
import { useCart, MAX_QTY_PER_ITEM } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useArt } from '../constants/artwork';
import type { PujaKit } from '../data/mockData';
import { rupees } from '../utils/format';

interface StoreScreenProps {
  onOpenCart: () => void;
  onNotificationPress?: () => void;
  openSlug?: string | null;
  onOpened?: () => void;
}

const GUTTER = 16;
const GAP = 10;

const RASHIS = [
  { key: 'ALL', labelHi: 'सभी राशियां', labelEn: 'All Rashis' },
  { key: 'मेष', labelHi: 'मेष (Aries)', labelEn: 'Aries' },
  { key: 'वृषभ', labelHi: 'वृषभ (Taurus)', labelEn: 'Taurus' },
  { key: 'मिथुन', labelHi: 'मिथुन (Gemini)', labelEn: 'Gemini' },
  { key: 'कर्क', labelHi: 'कर्क (Cancer)', labelEn: 'Cancer' },
  { key: 'सिंह', labelHi: 'सिंह (Leo)', labelEn: 'Leo' },
  { key: 'कन्या', labelHi: 'कन्या (Virgo)', labelEn: 'Virgo' },
  { key: 'तुला', labelHi: 'तुला (Libra)', labelEn: 'Libra' },
  { key: 'वृश्चिक', labelHi: 'वृश्चिक (Scorpio)', labelEn: 'Scorpio' },
  { key: 'धनु', labelHi: 'धनु (Sagittarius)', labelEn: 'Sagittarius' },
  { key: 'मकर', labelHi: 'मकर (Capricorn)', labelEn: 'Capricorn' },
  { key: 'कुम्भ', labelHi: 'कुम्भ (Aquarius)', labelEn: 'Aquarius' },
  { key: 'मीन', labelHi: 'मीन (Pisces)', labelEn: 'Pisces' },
];

export const StoreScreen: React.FC<StoreScreenProps> = ({ onOpenCart, onNotificationPress, openSlug, onOpened }) => {
  const { kits, loading, error, refresh, settings } = useAppData();
  const cart = useCart();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { width } = useWindowDimensions();

  const [category, setCategory] = useState('ALL');
  const [selectedRashi, setSelectedRashi] = useState('ALL');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PujaKit | null>(null);
  const [rashiOpen, setRashiOpen] = useState(false);

  useEffect(() => {
    if (!openSlug || !kits.length) return;
    const kit = kits.find((k) => k.slug === openSlug);
    if (kit) {
      setCategory('ALL');
      setSelected(kit);
    }
    onOpened?.();
  }, [openSlug, kits, onOpened]);

  const viewedSlug = selected?.slug;
  useEffect(() => {
    if (viewedSlug) trackItem('product_view', 'product', viewedSlug);
  }, [viewedSlug]);

  const columns = width >= 900 ? 4 : width >= 640 ? 3 : 2;
  const cardWidth = Math.floor((width - GUTTER * 2 - GAP * (columns - 1)) / columns);

  const art = useArt();

  const CATEGORY_TABS = useMemo(() => [
    { key: 'ALL', label: isHi ? 'सभी' : 'All', art: 'store.all' },
    { key: 'GEMSTONE', label: isHi ? 'रत्न' : 'Gems', art: 'store.gemstone' },
    { key: 'RUDRAKSHA', label: isHi ? 'रुद्राक्ष' : 'Rudraksha', art: 'store.rudraksha' },
    { key: 'YANTRA', label: isHi ? 'यंत्र' : 'Yantra', art: 'store.yantra' },
    { key: 'BRACELET', label: isHi ? 'ब्रेसलेट' : 'Bracelets', art: 'store.bracelet' },
    { key: 'PUJA_KIT', label: isHi ? 'पूजा किट' : 'Puja kits', art: 'store.puja-kit' },
    { key: 'SAMAGRI', label: isHi ? 'सामग्री' : 'Samagri', art: 'store.samagri' },
  ], [isHi]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return kits.filter((k) => {
      // Category filter
      if (category !== 'ALL') {
        if (category === 'SAMAGRI') {
          if (!['SAMAGRI', 'DHOOP', 'OTHER'].includes(k.categoryKey)) return false;
        } else if (k.categoryKey !== category) {
          return false;
        }
      }

      // Rashi filter
      if (selectedRashi !== 'ALL') {
        const matchesRashi =
          !k.rashi?.length ||
          k.rashi.some((r) => r.includes(selectedRashi) || r.toLowerCase().includes(selectedRashi.toLowerCase()) || r.includes('सभी'));
        if (!matchesRashi) return false;
      }

      // Search query
      if (!q) return true;
      return [
        k.name,
        k.tagline,
        k.category,
        k.description,
        k.planet,
        k.deity,
        ...(k.rashi || []),
      ].some((v) => v?.toLowerCase().includes(q));
    });
  }, [kits, category, selectedRashi, query]);

  const quantityOf = (id: string) => cart.lines.find((l) => l.kit.id === id)?.quantity ?? 0;

  const add = (kit: PujaKit) => {
    if (!cart.add(kit)) {
      Alert.alert(
        isHi ? 'अधिकतम सीमा' : 'Limit reached',
        isHi
          ? `आप इस उत्पाद की अधिकतम ${Math.min(MAX_QTY_PER_ITEM, kit.stockQuantity)} इकाइयां जोड़ सकते हैं।`
          : `You can order up to ${Math.min(MAX_QTY_PER_ITEM, kit.stockQuantity)} of this item.`
      );
    }
  };

  const changeQuantity = (kit: PujaKit, quantity: number) => cart.setQuantity(kit.id, quantity);

  const deliveryNote = settings
    ? settings.deliveryCharge === 0
      ? isHi ? 'सभी ऑर्डर पर मुफ्त डिलीवरी' : 'Free delivery on all orders'
      : isHi
      ? `${rupees(settings.freeDeliveryAbove)} से ऊपर मुफ्त डिलीवरी`
      : `Free delivery above ${rupees(settings.freeDeliveryAbove)}`
    : '';

  const rashi = RASHIS.find((r) => r.key === selectedRashi) ?? RASHIS[0];

  const header = (
    <View style={styles.headerBox}>
      <View style={styles.bleed}>
        <PujaSearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder={isHi ? 'रत्न, रुद्राक्ष, यंत्र खोजें' : 'Search gemstones, rudraksha, yantras'}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.categories}>
        {CATEGORY_TABS.map(({ key, label, art: picture }) => {
          const active = category === key;
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.8}
              onPress={() => setCategory(key)}
              style={styles.category}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <View style={[styles.categoryIcon, active && styles.categoryIconActive]}>
                <Image source={art(picture)} style={styles.categoryImage} resizeMode="cover" />
              </View>
              <Text style={[styles.categoryText, active && styles.categoryTextActive]} numberOfLines={1}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {deliveryNote ? (
        <View style={styles.delivery}>
          <Truck size={18} color="#E8590C" />
          <Text style={styles.deliveryText}>{deliveryNote}</Text>
        </View>
      ) : null}

      <View style={styles.filterRow}>
        <Text style={styles.count}>
          {filtered.length} {isHi ? 'उत्पाद' : filtered.length === 1 ? 'item' : 'items'}
        </Text>
        <TouchableOpacity
          style={[styles.rashiButton, selectedRashi !== 'ALL' && styles.rashiButtonActive]}
          onPress={() => setRashiOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: rashiOpen }}
        >
          <Text style={[styles.rashiButtonText, selectedRashi !== 'ALL' && styles.light]}>
            {selectedRashi === 'ALL' ? (isHi ? 'राशि चुनें' : 'Your rashi') : isHi ? rashi.key : rashi.labelEn}
          </Text>
          {rashiOpen ? (
            <ChevronUp size={16} color={selectedRashi !== 'ALL' ? '#FFFFFF' : THEME.colors.heading} />
          ) : (
            <ChevronDown size={16} color={selectedRashi !== 'ALL' ? '#FFFFFF' : THEME.colors.heading} />
          )}
        </TouchableOpacity>
      </View>

      {rashiOpen ? (
        <View style={styles.rashiGrid}>
          {RASHIS.map((r) => {
            const active = selectedRashi === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedRashi(r.key);
                  setRashiOpen(false);
                }}
                style={[styles.rashiChip, active && styles.rashiChipActive]}
              >
                <Text style={[styles.rashiChipText, active && styles.light]}>
                  {r.key === 'ALL' ? (isHi ? 'सभी' : 'All') : isHi ? r.key : r.labelEn}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  const empty = loading && !kits.length ? (
    <ActivityIndicator color={THEME.colors.primarySaffron} style={styles.loader} />
  ) : error && !kits.length ? (
    <EmptyState
      title={isHi ? 'स्टोर लोड नहीं हो सका' : 'Could not load the store'}
      subtitle={error}
      action={<Button title={isHi ? 'पुनः प्रयास करें' : 'Retry'} onPress={refresh} />}
    />
  ) : (
    <EmptyState
      title={isHi ? 'कोई उत्पाद नहीं मिला' : 'No items found'}
      subtitle={isHi ? 'कृपया अन्य श्रेणी अथवा खोज शब्द चुनें।' : 'Try another search keyword or category.'}
    />
  );

  return (
    <AppBackground variant="golden">
      <AppHeader
        title={isHi ? 'स्टोर' : 'Store'}
        onNotificationPress={onNotificationPress}
      />
      <FlatList
        key={columns}
        data={filtered}
        keyExtractor={(k) => k.id}
        numColumns={columns}
        columnWrapperStyle={styles.column}
        contentContainerStyle={[styles.list, cart.count > 0 && styles.listWithCart]}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading && kits.length > 0} onRefresh={refresh} />}
        renderItem={({ item, index }) => (
          <ProductCard
            kit={item}
            index={index}
            width={cardWidth}
            quantity={quantityOf(item.id)}
            onOpen={setSelected}
            onAdd={add}
            onChangeQuantity={changeQuantity}
          />
        )}
      />

      {cart.count > 0 ? (
        <TouchableOpacity style={styles.cartBar} activeOpacity={0.9} onPress={onOpenCart} accessibilityRole="button" accessibilityLabel="View cart">
          <View style={styles.cartIcon}>
            <ShoppingBag size={19} color="#FFFFFF" />
          </View>
          <View style={styles.cartText}>
            <Text style={styles.cartTotal}>{rupees(cart.subtotal)}</Text>
            <Text style={styles.cartCount}>
              {cart.count} {isHi ? 'वस्तु' : cart.count === 1 ? 'item' : 'items'}
            </Text>
          </View>
          <View style={styles.cartButton}>
            <Text style={styles.cartCta}>{isHi ? 'कार्ट देखें' : 'View cart'}</Text>
            <ArrowRight size={18} color="#C2410C" strokeWidth={2.6} />
          </View>
        </TouchableOpacity>
      ) : null}

      <ProductSheet
        kit={selected}
        quantity={selected ? quantityOf(selected.id) : 0}
        onClose={() => setSelected(null)}
        onAdd={add}
        onOpenCart={onOpenCart}
        onChangeQuantity={changeQuantity}
        onSelect={setSelected}
      />
    </AppBackground>
  );
};

const styles = StyleSheet.create({
  list: { paddingHorizontal: GUTTER, paddingBottom: SPACE.xxl },
  listWithCart: { paddingBottom: 100 },
  column: { gap: GAP },
  headerBox: { marginBottom: 12 },
  bleed: { marginHorizontal: -GUTTER },
  categories: { paddingHorizontal: GUTTER, paddingVertical: 8, gap: 12 },
  category: { width: 76, alignItems: 'center', gap: 6 },
  categoryIcon: { width: 70, height: 70, borderRadius: 26, borderWidth: 2.5, borderColor: 'transparent', padding: 2 },
  categoryIconActive: { borderColor: '#F4693A' },
  categoryImage: { width: '100%', height: '100%', borderRadius: 22, backgroundColor: '#FFF1E6' },
  categoryText: { fontSize: 11.5, fontWeight: '600', color: THEME.colors.mutedText },
  categoryTextActive: { fontWeight: '800', color: THEME.colors.heading },
  delivery: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF1E6', borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, marginTop: 6 },
  deliveryText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: '#C2410C' },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  count: { fontSize: 18, fontWeight: '800', color: THEME.colors.heading },
  rashiButton: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#FFFFFF' },
  rashiButtonActive: { backgroundColor: '#FF7A45' },
  rashiButtonText: { fontSize: 13, fontWeight: '700', color: THEME.colors.heading },
  light: { color: '#FFFFFF' },
  rashiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 14, marginTop: 10 },
  rashiChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#F8F1E8' },
  rashiChipActive: { backgroundColor: '#FF7A45' },
  rashiChipText: { fontSize: 12.5, fontWeight: '600', color: THEME.colors.heading },
  loader: { marginTop: 48 },
  cartBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F2546A',
    borderRadius: 34,
    padding: 7,
    elevation: 8,
  },
  cartIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  cartText: { flex: 1 },
  cartTotal: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  cartCount: { color: '#FFFFFF', fontSize: 11.5 },
  cartButton: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 20, borderRadius: 24, backgroundColor: '#FFFFFF' },
  cartCta: { color: '#C2410C', fontSize: 14, fontWeight: '800' },
});
