import React, { useEffect, useRef } from 'react';
import { Linking, Modal, ScrollView, Share, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, BadgeCheck, Check, Compass, Gem, MapPin, Minus, Orbit, Plus, Scale, Sun, Truck } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { BackButton, HeaderIconButton } from '../common/AppHeader';
import { ProductImage } from '../common/ProductImage';
import { PhotoCarousel } from '../common/PhotoCarousel';
import { useAppData } from '../../context/AppDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { APP_SHARE_URL } from '../../config/api';
import { THEME } from '../../constants/theme';
import type { PujaKit } from '../../data/mockData';
import { rupees } from '../../utils/format';
import { ShareIcon } from '../common/AppIcons';
import { SwipeBack } from '../common/SwipeBack';

const ACCENT: [string, string] = ['#FF8A3D', '#F2546A'];

interface Props {
  kit: PujaKit | null;
  quantity: number;
  onClose: () => void;
  onAdd: (kit: PujaKit) => void;
  onOpenCart: () => void;
  onChangeQuantity: (kit: PujaKit, quantity: number) => void;
  onSelect: (kit: PujaKit) => void;
}

export const ProductSheet: React.FC<Props> = ({ kit, quantity, onClose, onAdd, onOpenCart, onChangeQuantity, onSelect }) => {
  const { width } = useWindowDimensions();
  const { kits, settings } = useAppData();
  const hi = useLanguage().language === 'hi';
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [kit?.id]);

  if (!kit) return null;

  const discount = kit.originalPrice > kit.price ? Math.round(((kit.originalPrice - kit.price) / kit.originalPrice) * 100) : 0;
  const maxQty = Math.min(20, kit.stockQuantity);
  const certificate = kit.labCertificateUrl?.trim() ?? '';
  const certificateIsLink = /^https?:\/\//i.test(certificate);
  const similar = kits.filter((k) => k.id !== kit.id && k.categoryKey === kit.categoryKey && k.inStock).slice(0, 6);
  const delivery = settings
    ? settings.deliveryCharge === 0
      ? hi ? 'मुफ्त डिलीवरी' : 'Free delivery'
      : hi
      ? `${rupees(settings.freeDeliveryAbove)} से ऊपर मुफ्त डिलीवरी`
      : `Free delivery above ${rupees(settings.freeDeliveryAbove)}`
    : '';

  const facts = [
    { label: hi ? 'राशि' : 'Rashi', value: kit.rashi?.join(', '), Icon: Sun, bg: '#FFF1E0', fg: '#E8730C' },
    { label: hi ? 'ग्रह' : 'Planet', value: kit.planet, Icon: Orbit, bg: '#EEEDFF', fg: '#5B57D9' },
    { label: hi ? 'देव' : 'Deity', value: kit.deity, Icon: Gem, bg: '#FFE9EE', fg: '#E8416B' },
    { label: hi ? 'उत्पत्ति' : 'Origin', value: kit.origin, Icon: MapPin, bg: '#E3F7EF', fg: '#12936B' },
    { label: hi ? 'वजन' : 'Weight', value: kit.carats ? `${kit.carats} ${hi ? 'रत्ती' : 'Ratti'}` : '', Icon: Scale, bg: '#E5F2FF', fg: '#1D74D0' },
  ].filter((f) => f.value);
  const wearing = [
    { label: hi ? 'दिन व समय' : 'Day and time', value: [kit.wearingVidhi?.day, kit.wearingVidhi?.time].filter(Boolean).join(' ') },
    { label: hi ? 'धारण स्थान' : 'Where to wear', value: kit.wearingVidhi?.finger },
  ].filter((f) => f.value);

  const share = () => {
    Share.share({ message: `${kit.name}\n${rupees(kit.price)}\n\nVedRit: ${APP_SHARE_URL}` }).catch(() => {});
  };

  const openCart = () => {
    onClose();
    onOpenCart();
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <SwipeBack onBack={onClose}>
        <View style={styles.flex}>
          <ScrollView ref={scroll} showsVerticalScrollIndicator={false}>
            <View style={[styles.media, { height: Math.min(width, 440) }]}>
              {kit.photos.length > 1 ? (
                <PhotoCarousel key={kit.id} photos={kit.photos} />
              ) : (
                <ProductImage source={kit.image} categoryKey={kit.categoryKey} style={StyleSheet.absoluteFill} iconSize={96} />
              )}
              {discount > 0 ? (
                <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.discount}>
                  <Text style={styles.discountText}>{discount}% {hi ? 'छूट' : 'OFF'}</Text>
                </LinearGradient>
              ) : null}
            </View>

            <View style={styles.body}>
              {kit.category ? (
                <View style={styles.categoryPill}>
                  <Text style={styles.categoryText}>{kit.category}</Text>
                </View>
              ) : null}
              <Text style={styles.name}>{kit.name}</Text>
              {kit.tagline ? <Text style={styles.tagline}>{kit.tagline}</Text> : null}

              <View style={styles.priceRow}>
                <Text style={styles.price}>{rupees(kit.price)}</Text>
                {discount > 0 ? (
                  <>
                    <Text style={styles.strike}>{rupees(kit.originalPrice)}</Text>
                    <Text style={styles.save}>{hi ? `${rupees(kit.originalPrice - kit.price)} बचत` : `Save ${rupees(kit.originalPrice - kit.price)}`}</Text>
                  </>
                ) : null}
              </View>

              {delivery ? (
                <View style={[styles.banner, styles.delivery]}>
                  <Truck size={20} color="#E8590C" />
                  <Text style={styles.deliveryText}>{delivery}</Text>
                </View>
              ) : null}

              {certificate ? (
                <TouchableOpacity
                  style={[styles.banner, styles.certificate]}
                  disabled={!certificateIsLink}
                  onPress={() => Linking.openURL(certificate).catch(() => {})}
                  accessibilityRole={certificateIsLink ? 'link' : 'text'}
                >
                  <BadgeCheck size={20} color="#12936B" />
                  <Text style={styles.certificateText}>
                    {certificateIsLink ? (hi ? 'लैब प्रमाणपत्र देखें' : 'View lab certificate') : `${hi ? 'प्रमाणपत्र' : 'Certificate'}: ${certificate}`}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {facts.length ? (
                <View style={styles.facts}>
                  {facts.map(({ label, value, Icon, bg, fg }) => (
                    <View key={label} style={[styles.fact, { backgroundColor: bg }]}>
                      <Icon size={20} color={fg} />
                      <Text style={[styles.factLabel, { color: fg }]}>{label}</Text>
                      <Text style={styles.factValue}>{value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {wearing.length || kit.wearingVidhi?.mantra ? (
                <View style={styles.card}>
                  <View style={styles.headRow}>
                    <Compass size={19} color="#E8590C" />
                    <Text style={styles.heading}>{hi ? 'धारण विधि' : 'How to wear'}</Text>
                  </View>
                  {wearing.map((row) => (
                    <View key={row.label} style={styles.wearRow}>
                      <Text style={styles.wearLabel}>{row.label}</Text>
                      <Text style={styles.wearValue}>{row.value}</Text>
                    </View>
                  ))}
                  {kit.wearingVidhi?.mantra ? (
                    <View style={styles.mantraBox}>
                      <Text style={styles.mantra}>{kit.wearingVidhi.mantra}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {kit.description ? (
                <View style={styles.card}>
                  <Text style={[styles.heading, styles.gapBelow]}>{hi ? 'विवरण' : 'Description'}</Text>
                  <Text style={styles.description}>{kit.description}</Text>
                </View>
              ) : null}

              {kit.itemsIncluded?.length ? (
                <View style={styles.card}>
                  <Text style={[styles.heading, styles.gapBelow]}>{hi ? 'क्या मिलेगा' : "What's included"}</Text>
                  {kit.itemsIncluded.map((item) => (
                    <View key={item} style={styles.itemRow}>
                      <View style={styles.tick}>
                        <Check size={13} color="#FFFFFF" strokeWidth={3.4} />
                      </View>
                      <Text style={styles.itemText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {similar.length ? (
                <View>
                  <Text style={[styles.heading, styles.similarHeading]}>{hi ? 'ऐसे और उत्पाद' : 'You may also like'}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.similar}>
                    {similar.map((item) => (
                      <TouchableOpacity key={item.id} style={styles.similarCard} onPress={() => onSelect(item)} activeOpacity={0.9} accessibilityRole="button">
                        <ProductImage source={item.image} categoryKey={item.categoryKey} style={styles.similarImage} iconSize={34} />
                        <Text style={styles.similarName} numberOfLines={2}>{item.name}</Text>
                        <Text style={styles.similarPrice}>{rupees(item.price)}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          </ScrollView>
          <View style={styles.topBar}>
            <BackButton onPress={onClose} />
            <HeaderIconButton onPress={share} label="Share">
              <ShareIcon size={19} color={THEME.colors.heading} />
            </HeaderIconButton>
          </View>
        </View>

        <View style={styles.footer}>
          {quantity > 0 ? (
            <View style={styles.stepper}>
              <TouchableOpacity style={styles.step} onPress={() => onChangeQuantity(kit, quantity - 1)} accessibilityLabel="Decrease quantity">
                <Minus size={18} color="#E8590C" strokeWidth={3} />
              </TouchableOpacity>
              <Text style={styles.quantity}>{quantity}</Text>
              <TouchableOpacity
                style={[styles.step, quantity >= maxQty && styles.disabled]}
                disabled={quantity >= maxQty}
                onPress={() => onChangeQuantity(kit, quantity + 1)}
                accessibilityLabel="Increase quantity"
              >
                <Plus size={18} color="#E8590C" strokeWidth={3} />
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={styles.footerPrice}>{rupees(kit.price)}</Text>
              {discount > 0 ? <Text style={styles.footerStrike}>{rupees(kit.originalPrice)}</Text> : null}
            </View>
          )}
          <TouchableOpacity
            style={[styles.flex, !kit.inStock && styles.disabled]}
            disabled={!kit.inStock}
            onPress={quantity > 0 ? openCart : () => onAdd(kit)}
            activeOpacity={0.88}
            accessibilityRole="button"
          >
            <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
              <Text style={styles.ctaText}>
                {!kit.inStock
                  ? hi ? 'स्टॉक समाप्त' : 'Sold out'
                  : quantity > 0
                    ? hi ? 'कार्ट देखें' : 'View cart'
                    : hi ? 'कार्ट में जोड़ें' : 'Add to cart'}
              </Text>
              <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.6} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
        </SwipeBack>
      </SafeAreaView>
    </Modal>
  );
};

const C = THEME.colors;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FFF9F4' },
  media: { width: '100%' },
  topBar: { position: 'absolute', top: 12, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  discount: { position: 'absolute', left: 16, bottom: 42, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  discountText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  body: { marginTop: -28, backgroundColor: '#FFF9F4', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 18, gap: 12 },
  categoryPill: { alignSelf: 'flex-start', backgroundColor: '#FFEBDD', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  categoryText: { fontSize: 12, fontWeight: '800', color: '#E8590C' },
  name: { fontSize: 23, lineHeight: 30, fontWeight: '800', color: C.heading },
  tagline: { fontSize: 13.5, lineHeight: 20, color: C.mutedText, marginTop: -6 },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  price: { fontSize: 30, fontWeight: '800', color: C.heading },
  strike: { fontSize: 16, color: C.mutedText, textDecorationLine: 'line-through' },
  save: { fontSize: 13, fontWeight: '800', color: '#12936B' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 14 },
  delivery: { backgroundColor: '#FFF1E6' },
  deliveryText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: '#C2410C' },
  certificate: { backgroundColor: '#E3F7EF' },
  certificateText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: '#12936B' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fact: { flexGrow: 1, flexBasis: '45%', borderRadius: 22, padding: 14, gap: 4 },
  factLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  factValue: { fontSize: 14, fontWeight: '800', color: C.heading },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  heading: { fontSize: 17, fontWeight: '800', color: C.heading },
  gapBelow: { marginBottom: 10 },
  wearRow: { paddingVertical: 6 },
  wearLabel: { fontSize: 12, color: C.mutedText },
  wearValue: { fontSize: 14.5, fontWeight: '700', color: C.heading, marginTop: 2 },
  mantraBox: { backgroundColor: '#FFF1E6', borderRadius: 18, padding: 16, marginTop: 8 },
  mantra: { fontSize: 16, lineHeight: 28, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  description: { fontSize: 14, lineHeight: 22, color: C.bodyText },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  tick: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#16A571', alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, fontSize: 13.5, color: C.heading },
  similarHeading: { marginTop: 8, marginBottom: 12 },
  similar: { gap: 10 },
  similarCard: { width: 150, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 8 },
  similarImage: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  similarName: { fontSize: 12.5, lineHeight: 17, minHeight: 34, fontWeight: '600', color: C.heading, marginTop: 8 },
  similarPrice: { fontSize: 15, fontWeight: '800', color: '#E8590C', marginTop: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 12 },
  footerPrice: { fontSize: 22, fontWeight: '800', color: C.heading },
  footerStrike: { fontSize: 12, color: C.mutedText, textDecorationLine: 'line-through' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingHorizontal: 6, borderRadius: 27, backgroundColor: '#FFF1E6' },
  step: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  quantity: { minWidth: 24, textAlign: 'center', fontSize: 17, fontWeight: '800', color: C.heading },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54, borderRadius: 27 },
  ctaText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  disabled: { opacity: 0.45 },
});
