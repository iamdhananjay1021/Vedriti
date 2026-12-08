import React, { useEffect, useMemo, useState, useRef } from 'react';
import { ScreenHeader } from '../common/AppHeader';
import { KeyboardAwareScrollView } from '../ui/KeyboardAwareScrollView';
import { ActivityIndicator, Alert, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../ui/Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Banknote, Check, CreditCard, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../../constants/theme';
import { Button, Field } from '../ui';
import { ProductImage } from '../common/ProductImage';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { api, ApiError } from '../../services/api';
import { openPayment } from '../../services/payment';
import type { Order } from '../../types/api';
import { isValidPhone, isValidPin, localPhone, rupees } from '../../utils/format';
import { StepProgress } from '../common/StepProgress';
import { SwipeBack } from '../common/SwipeBack';

interface Props {
  visible: boolean;
  onClose: () => void;
  onViewOrders: () => void;
}

type Step = 'cart' | 'address' | 'done';

const ACCENT: [string, string] = ['#FF8A3D', '#F2546A'];

export const CartModal: React.FC<Props> = ({ visible, onClose, onViewOrders }) => {
  const cart = useCart();
  const { user } = useAuth();
  const { settings, refresh } = useAppData();
  const hi = useLanguage().language === 'hi';
  const [step, setStep] = useState<Step>('cart');
  const [form, setForm] = useState({ name: '', phone: '', address: '', city: '', state: '', pinCode: '' });
  const [sankalp, setSankalp] = useState({ name: '', gotra: '', rashi: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [picked, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE');
  const online = settings?.onlinePayment !== false;
  const checkout = useRef({ signature: '', key: '' });
  const paymentMethod = online ? picked : 'COD';
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [paid, setPaid] = useState(false);

  const hasAstroProduct = useMemo(
    () => cart.lines.some((l) => l.kit.isAstroProduct || ['GEMSTONE', 'RUDRAKSHA', 'YANTRA', 'BRACELET'].includes(l.kit.categoryKey)),
    [cart.lines]
  );

  useEffect(() => {
    if (!visible) return;
    setStep('cart');
    setOrder(null);
    setPaid(false);
    setErrors({});
    setForm({
      name: user?.name || '',
      phone: localPhone(user?.phone || ''),
      address: user?.address || '',
      city: user?.city || '',
      state: user?.state || '',
      pinCode: user?.pinCode || '',
    });
    setSankalp({
      name: user?.name || '',
      gotra: user?.gotra || '',
      rashi: user?.rashi || '',
    });
  }, [visible]);

  const delivery = useMemo(() => {
    if (!settings) return 0;
    return cart.subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge;
  }, [settings, cart.subtotal]);
  const total = cart.subtotal + delivery;

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = hi ? 'नाम लिखें' : 'Name is required';
    if (!isValidPhone(form.phone)) next.phone = hi ? '10 अंकों का मोबाइल नंबर लिखें' : 'Enter a valid 10-digit mobile number';
    if (form.address.trim().length < 5) next.address = hi ? 'पूरा पता लिखें' : 'Full address is required';
    if (form.city.trim().length < 2) next.city = hi ? 'शहर लिखें' : 'City is required';
    if (form.state.trim().length < 2) next.state = hi ? 'राज्य लिखें' : 'State is required';
    if (!isValidPin(form.pinCode)) next.pinCode = hi ? '6 अंकों का पिन कोड लिखें' : 'Enter a valid 6-digit PIN code';
    setErrors(next);
    return !Object.keys(next).length;
  };

  const pay = async (target: Order) => {
    const url = target.paymentUrl || (await api.payNow('order', target.orderId)).paymentUrl;
    const ok = await openPayment(url, 'order', target.orderId);
    setPaid(ok);
    return ok;
  };

  const placeOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    const items = cart.lines.map((l) => ({ productId: l.kit.id, quantity: l.quantity }));
    const signature = JSON.stringify([items, paymentMethod, form]);
    if (checkout.current.signature !== signature) {
      checkout.current = { signature, key: `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` };
    }
    try {
      const created = await api.createOrder({
        items,
        requestKey: checkout.current.key,
        name: form.name.trim(),
        phone: form.phone,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        paymentMethod,
        sankalpName: sankalp.name.trim() || undefined,
        sankalpGotra: sankalp.gotra.trim() || undefined,
        sankalpRashi: sankalp.rashi.trim() || undefined,
      });
      checkout.current = { signature: '', key: '' };
      cart.clear();
      setOrder(created);
      setStep('done');
      refresh();
      if (created.paymentMethod === 'ONLINE') await pay(created);
    } catch (e) {
      const err = e as ApiError;
      Alert.alert(hi ? 'ऑर्डर नहीं हो सका' : 'Could not place order', err.message);
      if (err.status === 409 || err.status === 404) {
        await refresh();
        setStep('cart');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const retryPay = async () => {
    if (!order) return;
    setSubmitting(true);
    try {
      await pay(order);
    } catch (e: any) {
      Alert.alert('Payment', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const back = () => {
    if (step === 'address') setStep('cart');
    else onClose();
  };

  const savings = cart.lines.reduce((sum, l) => sum + Math.max(0, l.kit.originalPrice - l.kit.price) * l.quantity, 0);
  const freeAbove = settings?.freeDeliveryAbove ?? 0;
  const progress = freeAbove > 0 ? Math.min(1, cart.subtotal / freeAbove) : 1;
  const freeLabel = hi ? 'मुफ्त' : 'Free';

  const bill = (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{hi ? 'बिल विवरण' : 'Bill details'}</Text>
      <Row label={`${hi ? 'सामान' : 'Items'} (${cart.count})`} value={rupees(cart.subtotal)} />
      <Row label={hi ? 'डिलीवरी' : 'Delivery'} value={delivery ? rupees(delivery) : freeLabel} good={!delivery} />
      <View style={styles.divider} />
      <Row label={hi ? 'कुल भुगतान' : 'To pay'} value={rupees(total)} bold />
      {savings > 0 ? (
        <View style={styles.savings}>
          <Text style={styles.savingsText}>{hi ? `आप ${rupees(savings)} बचा रहे हैं` : `You save ${rupees(savings)} on this order`}</Text>
        </View>
      ) : null}
    </View>
  );

  const renderCart = () =>
    cart.lines.length ? (
      <>
        {settings ? (
          <View style={styles.card}>
            <View style={styles.deliveryRow}>
              <View style={[styles.deliveryIcon, !delivery && styles.deliveryIconDone]}>
                <Truck size={20} color={delivery ? '#E8590C' : '#FFFFFF'} />
              </View>
              <Text style={styles.deliveryText}>
                {delivery
                  ? hi
                    ? `${rupees(freeAbove - cart.subtotal)} का और सामान, डिलीवरी मुफ्त`
                    : `Add ${rupees(freeAbove - cart.subtotal)} more for free delivery`
                  : hi ? 'डिलीवरी मुफ्त है' : 'You get free delivery'}
              </Text>
            </View>
            {delivery ? (
              <View style={styles.track}>
                <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
            ) : null}
          </View>
        ) : null}

        {cart.lines.map(({ kit, quantity }) => {
          const atLimit = quantity >= Math.min(20, kit.stockQuantity);
          return (
            <View key={kit.id} style={[styles.card, styles.line]}>
              <ProductImage source={kit.image} categoryKey={kit.categoryKey} style={styles.thumb} iconSize={30} />
              <View style={styles.flex}>
                <Text style={styles.lineTitle} numberOfLines={2}>{kit.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.lineTotal}>{rupees(kit.price * quantity)}</Text>
                  {kit.originalPrice > kit.price ? <Text style={styles.strike}>{rupees(kit.originalPrice * quantity)}</Text> : null}
                </View>
                <View style={styles.stepper}>
                  <TouchableOpacity style={styles.step} onPress={() => cart.setQuantity(kit.id, quantity - 1)} accessibilityLabel="Decrease quantity" hitSlop={6}>
                    {quantity === 1 ? <Trash2 size={15} color="#E11D48" /> : <Minus size={16} color="#E8590C" strokeWidth={3} />}
                  </TouchableOpacity>
                  <Text style={styles.quantity}>{quantity}</Text>
                  <TouchableOpacity
                    style={[styles.step, atLimit && styles.disabled]}
                    disabled={atLimit}
                    onPress={() => cart.setQuantity(kit.id, quantity + 1)}
                    accessibilityLabel="Increase quantity"
                    hitSlop={6}
                  >
                    <Plus size={16} color="#E8590C" strokeWidth={3} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        <TouchableOpacity style={styles.more} onPress={onClose} accessibilityRole="button">
          <Plus size={17} color="#E8590C" strokeWidth={2.6} />
          <Text style={styles.moreText}>{hi ? 'और सामान जोड़ें' : 'Add more items'}</Text>
        </TouchableOpacity>

        {bill}
      </>
    ) : (
      <View style={styles.empty}>
        <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIcon}>
          <ShoppingBag size={42} color="#FFFFFF" />
        </LinearGradient>
        <Text style={styles.emptyTitle}>{hi ? 'आपका कार्ट खाली है' : 'Your cart is empty'}</Text>
        <Button title={hi ? 'खरीदारी करें' : 'Start shopping'} onPress={onClose} style={styles.stretch} />
      </View>
    );

  const methods = [
    {
      value: 'ONLINE' as const,
      label: online ? (hi ? 'ऑनलाइन' : 'Pay online') : hi ? 'ऑनलाइन • जल्द' : 'Online • Coming soon',
      Icon: CreditCard,
      disabled: !online,
    },
    ...(settings?.allowCod ? [{ value: 'COD' as const, label: hi ? 'कैश ऑन डिलीवरी' : 'Cash on delivery', Icon: Banknote, disabled: false }] : []),
  ];

  const renderAddress = () => (
    <>
      <View style={[styles.card, styles.formCard]}>
        <Text style={styles.cardTitle}>{hi ? 'डिलीवरी पता' : 'Delivery address'}</Text>
        <Field label={hi ? 'नाम' : 'Name'} required value={form.name} onChangeText={set('name')} error={errors.name} />
        <Field
          label={hi ? 'मोबाइल' : 'Mobile'}
          required
          prefix="+91"
          value={form.phone}
          onChangeText={(v) => set('phone')(v.replace(/\D/g, '').slice(0, 10))}
          keyboardType="phone-pad"
          maxLength={10}
          error={errors.phone}
        />
        <Field label={hi ? 'पता' : 'Address'} required value={form.address} onChangeText={set('address')} error={errors.address} multiline style={styles.multiline} />
        <View style={styles.split}>
          <View style={styles.flex}>
            <Field label={hi ? 'शहर' : 'City'} required value={form.city} onChangeText={set('city')} error={errors.city} />
          </View>
          <View style={styles.flex}>
            <Field
              label={hi ? 'पिन कोड' : 'PIN code'}
              required
              value={form.pinCode}
              onChangeText={(v) => set('pinCode')(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              error={errors.pinCode}
            />
          </View>
        </View>
        <Field label={hi ? 'राज्य' : 'State'} required value={form.state} onChangeText={set('state')} error={errors.state} />
      </View>

      {hasAstroProduct ? (
        <View style={[styles.card, styles.formCard]}>
          <Text style={styles.cardTitle}>{hi ? 'संकल्प विवरण' : 'Sankalp details'}</Text>
          <Field label={hi ? 'नाम' : 'Name'} value={sankalp.name} onChangeText={(v) => setSankalp((c) => ({ ...c, name: v }))} />
          <View style={styles.split}>
            <View style={styles.flex}>
              <Field label={hi ? 'गोत्र' : 'Gotra'} value={sankalp.gotra} onChangeText={(v) => setSankalp((c) => ({ ...c, gotra: v }))} />
            </View>
            <View style={styles.flex}>
              <Field label={hi ? 'राशि' : 'Rashi'} value={sankalp.rashi} onChangeText={(v) => setSankalp((c) => ({ ...c, rashi: v }))} />
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{hi ? 'भुगतान का तरीका' : 'Payment method'}</Text>
        <View style={styles.split}>
          {methods.map(({ value, label, Icon, disabled }) => {
            const active = paymentMethod === value;
            return (
              <TouchableOpacity
                key={value}
                style={[styles.method, active && styles.methodActive, disabled && styles.methodDisabled]}
                onPress={() => setPaymentMethod(value)}
                disabled={disabled}
                activeOpacity={0.85}
                accessibilityRole="radio"
                accessibilityState={{ selected: active, disabled }}
              >
                <Icon size={24} color={active ? '#E8590C' : C.mutedText} />
                <Text style={[styles.methodText, active && styles.methodTextActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {bill}
    </>
  );

  const renderDone = () => {
    if (!order) return null;
    const pending = order.paymentMethod === 'ONLINE' && !paid;
    return (
      <View style={styles.empty}>
        <LinearGradient colors={pending ? ACCENT : ['#34C796', '#12936B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIcon}>
          {pending ? <CreditCard size={42} color="#FFFFFF" /> : <Check size={46} color="#FFFFFF" strokeWidth={3} />}
        </LinearGradient>
        <Text style={styles.emptyTitle}>
          {pending ? (hi ? 'भुगतान पूरा करें' : 'Complete your payment') : hi ? 'ऑर्डर हो गया' : 'Order placed!'}
        </Text>
        <Text style={styles.doneText}>
          {pending
            ? hi ? 'आपका ऑर्डर 30 मिनट के लिए रोका गया है।' : 'Your order is reserved for 30 minutes.'
            : order.paymentMethod === 'COD'
            ? hi ? 'डिलीवरी पर नकद भुगतान करें।' : 'Pay in cash when your order is delivered.'
            : hi ? 'भुगतान मिल गया।' : 'Payment received.'}
        </Text>
        <View style={[styles.card, styles.stretch]}>
          <Row label={hi ? 'ऑर्डर आईडी' : 'Order ID'} value={order.orderId} bold />
          <Row label={hi ? 'कुल' : 'Total'} value={rupees(order.totalAmount)} />
        </View>
        {pending ? <Button title={hi ? 'अभी भुगतान करें' : 'Pay now'} onPress={retryPay} loading={submitting} style={styles.stretch} /> : null}
        <Button
          title={hi ? 'मेरे ऑर्डर' : 'View my orders'}
          variant={pending ? 'outline' : 'primary'}
          onPress={() => {
            onClose();
            onViewOrders();
          }}
          style={styles.stretch}
        />
      </View>
    );
  };

  const showBar = step !== 'done' && cart.lines.length > 0;
  const barLabel =
    step === 'cart'
      ? hi ? 'आगे बढ़ें' : 'Checkout'
      : paymentMethod === 'ONLINE'
      ? hi ? 'भुगतान करें' : 'Pay now'
      : hi ? 'ऑर्डर करें' : 'Place order';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={back}>
      <SafeAreaView style={styles.flexBg} edges={['top', 'bottom', 'left', 'right']}>
        <SwipeBack onBack={back}>
        <ScreenHeader
          title={step === 'cart' ? (hi ? 'मेरा कार्ट' : 'My cart') : step === 'address' ? (hi ? 'चेकआउट' : 'Checkout') : hi ? 'ऑर्डर' : 'Order status'}
          onBack={back}
        />
        {showBar ? (
          <StepProgress step={step === 'address' ? 2 : 1} total={2} />
        ) : null}
        <View style={styles.flex}>
          <KeyboardAwareScrollView key={step} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {step === 'cart' && renderCart()}
            {step === 'address' && renderAddress()}
            {step === 'done' && renderDone()}
            <View style={styles.spacer} />
          </KeyboardAwareScrollView>
        </View>
        {showBar ? (
          <View style={styles.footer}>
            <View>
              <Text style={styles.footerTotal}>{rupees(total)}</Text>
              <Text style={styles.footerNote}>
                {cart.count} {hi ? 'सामान' : cart.count === 1 ? 'item' : 'items'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.flex, submitting && styles.disabled]}
              onPress={step === 'cart' ? () => setStep('address') : placeOrder}
              disabled={submitting}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityState={{ busy: submitting }}
            >
              <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.ctaText}>{barLabel}</Text>
                    <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.6} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : null}
        </SwipeBack>
      </SafeAreaView>
    </Modal>
  );
};

const Row: React.FC<{ label: string; value: string; bold?: boolean; good?: boolean }> = ({ label, value, bold, good }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, bold && styles.bold]}>{label}</Text>
    <Text style={[styles.rowValue, bold && styles.bold, good && styles.good]}>{value}</Text>
  </View>
);

const C = THEME.colors;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexBg: { flex: 1, backgroundColor: C.primaryBg },
  body: { padding: 16 },
  spacer: { height: 16 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 4 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#EFE2D1' },
  segmentDone: { backgroundColor: '#FF7A45' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, marginBottom: 12 },
  formCard: { paddingBottom: 2 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.heading, marginBottom: 12 },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deliveryIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#FFEBDD', alignItems: 'center', justifyContent: 'center' },
  deliveryIconDone: { backgroundColor: '#16A571' },
  deliveryText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.heading },
  track: { height: 8, borderRadius: 4, backgroundColor: '#F6EADB', marginTop: 12, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  line: { flexDirection: 'row', gap: 14, padding: 12 },
  thumb: { width: 96, height: 96, borderRadius: 18 },
  lineTitle: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: C.heading },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  lineTotal: { fontSize: 17, fontWeight: '800', color: C.heading },
  strike: { fontSize: 12, color: C.mutedText, textDecorationLine: 'line-through' },
  stepper: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 4, borderRadius: 19, backgroundColor: '#FFF1E6', marginTop: 8 },
  step: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  quantity: { minWidth: 24, textAlign: 'center', fontSize: 15, fontWeight: '800', color: C.heading },
  disabled: { opacity: 0.4 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#FFB27F', marginBottom: 12 },
  moreText: { fontSize: 14, fontWeight: '800', color: '#E8590C' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 },
  rowLabel: { fontSize: 14, color: C.mutedText },
  rowValue: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: C.heading, textAlign: 'right' },
  bold: { fontSize: 17, fontWeight: '800', color: C.heading },
  good: { color: '#12936B' },
  divider: { height: 1, backgroundColor: '#F3EBE0', marginVertical: 8 },
  savings: { backgroundColor: '#E4F7EE', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, marginTop: 10 },
  savingsText: { fontSize: 13, fontWeight: '800', color: '#12936B', textAlign: 'center' },
  multiline: { minHeight: 70, textAlignVertical: 'top' },
  split: { flexDirection: 'row', gap: 10 },
  methodDisabled: { opacity: 0.5 },
  method: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 88, padding: 10, borderRadius: 18, borderWidth: 2, borderColor: '#F1E6D8' },
  methodActive: { borderColor: '#FF7A45', backgroundColor: '#FFF3EA' },
  methodText: { fontSize: 12.5, fontWeight: '700', color: C.mutedText, textAlign: 'center' },
  methodTextActive: { color: C.heading },
  empty: { alignItems: 'center', paddingTop: 48, gap: 12 },
  emptyIcon: { width: 104, height: 104, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 21, fontWeight: '800', color: C.heading, textAlign: 'center' },
  doneText: { fontSize: 14, lineHeight: 20, color: C.mutedText, textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 12 },
  footerTotal: { fontSize: 22, fontWeight: '800', color: C.heading },
  footerNote: { fontSize: 12, color: C.mutedText },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54, borderRadius: 27 },
  ctaText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
});
