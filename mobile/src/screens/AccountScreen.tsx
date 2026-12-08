import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ReminderSettings } from '../components/account/ReminderSettings';
import { FONT, Text } from '../components/ui/Typography';
import Constants from 'expo-constants';
import { CalendarCheck, CalendarDays, Camera, Check, ChevronRight, Clock, House, LogOut, MapPin, Sun, Pencil, Phone, Plus, ScrollText, ShieldCheck, ShoppingBag, Trash2, Truck, UserRound, Users, Video } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppBackground } from '../components/common/AppBackground';
import { Avatar } from '../components/common/Avatar';
import { ProductImage } from '../components/common/ProductImage';
import { AppHeader, ScreenHeader } from '../components/common/AppHeader';
import { Button, EmptyState, Field, StatusPill } from '../components/ui';
import { KeyboardAwareScrollView } from '../components/ui/KeyboardAwareScrollView';
import { THEME } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAvatarPicker } from '../hooks/useAvatarPicker';
import { api, PaymentRefType } from '../services/api';
import { openPayment } from '../services/payment';
import type { Booking, KundliRequest, Order } from '../types/api';
import { WEBSITE_URL } from '../config/api';
import {
  BOOKING_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatDay,
  formatTime,
  KUNDLI_STATUS_LABELS,
  KUNDLI_TYPE_LABELS,
  MODE_LABELS,
  PAYMENT_STATUS_LABELS,
  rupees,
  STATUS_COLORS,
} from '../utils/format';
import { SwipeBack } from '../components/common/SwipeBack';

export type AccountSection = 'bookings' | 'orders' | 'kundli' | 'family';

interface AccountScreenProps {
  section: AccountSection | null;
  onSectionChange: (section: AccountSection | null) => void;
  onEditProfile: () => void;
  onContactSupport: () => void;
  onNotificationPress?: () => void;
  onBookPuja: () => void;
  onShop: () => void;
}

const SECTIONS: { id: AccountSection; en: string; hi: string; icon: typeof Users; colors: [string, string] }[] = [
  { id: 'bookings', en: 'Bookings', hi: 'बुकिंग', icon: CalendarCheck, colors: ['#FF9F43', '#F76B1C'] },
  { id: 'orders', en: 'Orders', hi: 'ऑर्डर', icon: ShoppingBag, colors: ['#FF7A93', '#E8416B'] },
  { id: 'kundli', en: 'Kundli', hi: 'कुंडली', icon: ScrollText, colors: ['#8E8CF8', '#5B57D9'] },
  { id: 'family', en: 'Family', hi: 'परिवार', icon: Users, colors: ['#34C796', '#12936B'] },
];

const RELATIONS: { value: string; hi: string; colors: [string, string] }[] = [
  { value: 'Wife', hi: 'पत्नी', colors: ['#FF7A93', '#E8416B'] },
  { value: 'Husband', hi: 'पति', colors: ['#5AA9FF', '#2563EB'] },
  { value: 'Son', hi: 'पुत्र', colors: ['#FF9F43', '#F76B1C'] },
  { value: 'Daughter', hi: 'पुत्री', colors: ['#C084FC', '#9333EA'] },
  { value: 'Mother', hi: 'माता', colors: ['#34C796', '#12936B'] },
  { value: 'Father', hi: 'पिता', colors: ['#F6C453', '#D18A0B'] },
];

const relationOf = (value: string) =>
  RELATIONS.find((r) => r.value === value) ?? { value, hi: value, colors: ['#FF9F43', '#F76B1C'] as [string, string] };

const BOOKING_LOOK: Record<Booking['status'], { en: string; hi: string; colors: [string, string] }> = {
  PENDING: { en: 'Awaiting confirmation', hi: 'पुष्टि बाकी', colors: ['#FFB347', '#F7761C'] },
  CONFIRMED: { en: 'Confirmed', hi: 'पक्की', colors: ['#34C796', '#12936B'] },
  COMPLETED: { en: 'Completed', hi: 'पूर्ण', colors: ['#8E8CF8', '#5B57D9'] },
  CANCELLED: { en: 'Cancelled', hi: 'रद्द', colors: ['#B8AEA5', '#8A7D70'] },
};

const MODE_HI: Record<Booking['mode'], string> = {
  ONLINE: 'ऑनलाइन',
  AT_HOME: 'घर पर',
  AT_TEMPLE: 'मंदिर में',
  AUDIO_CALL: 'फ़ोन कॉल',
  VIDEO_CALL: 'वीडियो कॉल',
  IN_PERSON: 'आमने-सामने',
};

const ORDER_LOOK: Record<Order['status'], { en: string; hi: string; colors: [string, string] }> = {
  PLACED: { en: 'Order placed', hi: 'ऑर्डर मिला', colors: ['#FFB347', '#F7761C'] },
  CONFIRMED: { en: 'Confirmed', hi: 'पुष्टि हुई', colors: ['#FF7A93', '#E8416B'] },
  SHIPPED: { en: 'On the way', hi: 'रास्ते में', colors: ['#5AA9FF', '#2563EB'] },
  DELIVERED: { en: 'Delivered', hi: 'पहुँच गया', colors: ['#34C796', '#12936B'] },
  CANCELLED: { en: 'Cancelled', hi: 'रद्द', colors: ['#B8AEA5', '#8A7D70'] },
};

const ORDER_STAGES: { status: Order['status']; en: string; hi: string; icon: typeof Users }[] = [
  { status: 'PLACED', en: 'Placed', hi: 'मिला', icon: ShoppingBag },
  { status: 'CONFIRMED', en: 'Confirmed', hi: 'पुष्टि', icon: Check },
  { status: 'SHIPPED', en: 'Shipped', hi: 'रवाना', icon: Truck },
  { status: 'DELIVERED', en: 'Delivered', hi: 'पहुँचा', icon: House },
];

const MenuRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}> = ({ icon, label, onPress, danger, last }) => (
  <TouchableOpacity style={[styles.menuRow, !last && styles.menuRowBorder]} onPress={onPress} activeOpacity={0.65} accessibilityRole="button">
    <View style={[styles.menuIcon, danger && styles.menuIconDanger]}>{icon}</View>
    <Text style={[styles.menuText, danger && styles.dangerText]}>{label}</Text>
    <ChevronRight size={19} color="#B4A697" />
  </TouchableOpacity>
);

export const AccountScreen: React.FC<AccountScreenProps> = ({
  section,
  onSectionChange,
  onEditProfile,
  onContactSupport,
  onBookPuja,
  onShop,
}) => {
  const { user, logout, deleteAccount, addFamilyMember, removeFamilyMember, refreshUser } = useAuth();
  const { busy: avatarBusy, openMenu } = useAvatarPicker();
  const hi = useLanguage().language === 'hi';
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [kundli, setKundli] = useState<KundliRequest[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [bookingTab, setBookingTab] = useState<'upcoming' | 'past'>('upcoming');
  const [orderTab, setOrderTab] = useState<'active' | 'past'>('active');
  const [member, setMember] = useState({ name: '', relation: 'Wife', gotra: '' });
  const [memberErrors, setMemberErrors] = useState<Record<string, string>>({});
  const [savingMember, setSavingMember] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [b, o, k] = await Promise.allSettled([api.myBookings(), api.myOrders(), api.myKundli(), refreshUser()]);
    if (b.status === 'fulfilled') setBookings(b.value);
    if (o.status === 'fulfilled') setOrders(o.value);
    if (k.status === 'fulfilled') setKundli(k.value);
    const failed = [b, o, k].find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (failed) setError(failed.reason?.message || 'Could not load your data');
    setLoading(false);
  }, [refreshUser]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const payFor = async (type: PaymentRefType, reference: string, url: string | null) => {
    setBusyId(reference);
    try {
      const paymentUrl = url || (await api.payNow(type, reference)).paymentUrl;
      const ok = await openPayment(paymentUrl, type, reference);
      if (ok) Alert.alert('Payment Successful', 'Thank you! Your payment has been received.');
      await loadAll();
    } catch (e) {
      Alert.alert('Payment', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmCancel = (title: string, message: string, action: () => Promise<unknown>, id: string) => {
    Alert.alert(title, message, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel',
        style: 'destructive',
        onPress: async () => {
          setBusyId(id);
          try {
            await action();
            await loadAll();
          } catch (e) {
            Alert.alert('Could not cancel', e instanceof Error ? e.message : 'Please try again.');
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const saveMember = async () => {
    const next: Record<string, string> = {};
    if (member.name.trim().length < 2) next.name = hi ? 'सदस्य का नाम लिखें' : 'Enter member name';
    if (!member.relation.trim()) next.relation = hi ? 'रिश्ता चुनें' : 'Select relation';
    setMemberErrors(next);
    if (Object.keys(next).length) return;
    setSavingMember(true);
    try {
      await addFamilyMember({
        name: member.name.trim(),
        relation: member.relation.trim(),
        gotra: member.gotra.trim() || user?.gotra || '',
        dateOfBirth: '',
        rashi: '',
        nakshatra: '',
      });
      setMember({ name: '', relation: 'Wife', gotra: '' });
    } catch (e) {
      Alert.alert('Could not add', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSavingMember(false);
    }
  };

  const confirmRemoveMember = (id: string, name: string) => {
    Alert.alert('Remove Member?', `Remove ${name} from your family sankalp list?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeFamilyMember(id).catch((e) => Alert.alert('Error', e.message)),
      },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete Account?',
      'Your profile, family members, and puja records will be permanently removed. Upcoming bookings will be cancelled.',
      [
        { text: 'Keep Account', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAccount().catch((e) => Alert.alert('Could not delete', e.message)),
        },
      ]
    );
  };

  const confirmLogout = () => {
    Alert.alert('Logout?', 'You will need to login again to manage your bookings and rituals.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const renderBooking = (b: Booking) => {
    const active = b.status === 'PENDING' || b.status === 'CONFIRMED';
    const unpaid = active && b.paymentStatus !== 'PAID' && b.amount > 0;
    const look = BOOKING_LOOK[b.status];
    const date = formatDay(b.date);
    const ModeIcon = b.mode === 'AT_HOME' ? House : b.mode === 'AUDIO_CALL' ? Phone : b.mode === 'ONLINE' || b.mode === 'VIDEO_CALL' ? Video : MapPin;
    const paid = b.paymentStatus === 'PAID';
    const payment = b.paymentStatus === 'REFUNDED'
      ? hi ? 'पैसा वापस हो गया' : 'Refunded'
      : b.refundStatus
      ? hi ? 'पैसा वापस हो रहा है' : 'Refund in progress'
      : paid
      ? hi ? 'भुगतान हो गया' : 'Paid'
      : b.paymentMethod === 'ONLINE'
      ? hi ? 'भुगतान बाकी' : 'Payment pending'
      : hi ? 'पूजा के बाद भुगतान' : 'Pay after puja';

    return (
      <View key={b.id} style={styles.booking}>
        <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bookingTop}>
          <View style={styles.dateBox}>
            <Text style={[styles.dateDay, { color: look.colors[1] }]}>{date.day}</Text>
            <Text style={styles.dateMonth}>{date.month}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.bookingTime}>{formatTime(b.startTime)}</Text>
            <Text style={styles.bookingWeekday}>{date.weekday} • {formatTime(b.endTime)}</Text>
          </View>
          <View style={styles.statusChip}>
            <Text style={[styles.statusChipText, { color: look.colors[1] }]}>{hi ? look.hi : look.en}</Text>
          </View>
        </LinearGradient>

        <View style={styles.bookingBody}>
          <Text style={styles.bookingTitle}>{b.title}</Text>
          <View style={styles.bookingTags}>
            <View style={styles.bookingTag}>
              <ModeIcon size={13} color="#C2410C" />
              <Text style={styles.bookingTagText}>{hi ? MODE_HI[b.mode] : MODE_LABELS[b.mode]}</Text>
            </View>
            {b.packageName ? (
              <View style={styles.bookingTag}>
                <Text style={styles.bookingTagText}>{b.packageName}</Text>
              </View>
            ) : null}
          </View>

          {b.panditNote ? (
            <View style={styles.panditNoteBox}>
              <Text style={styles.panditNoteText}>{hi ? 'पंडित जी' : 'Pandit Ji'}: {b.panditNote}</Text>
            </View>
          ) : null}
          {b.status === 'CANCELLED' && b.cancelReason ? <Text style={styles.cancelText}>{b.cancelReason}</Text> : null}

          <View style={styles.ticketLine} />

          <View style={styles.bookingMoney}>
            <View style={styles.flex}>
              <Text style={styles.bookingAmount}>{rupees(b.amount)}</Text>
              <Text style={[styles.bookingPay, paid && styles.bookingPaid]}>{payment}</Text>
            </View>
            <Text style={styles.bookingId}>#{b.bookingId}</Text>
          </View>

          {b.meetingLink && active ? (
            <TouchableOpacity style={styles.videoButton} onPress={() => Linking.openURL(b.meetingLink || '')} activeOpacity={0.8} accessibilityRole="button">
              <Video size={16} color="#FFFFFF" />
              <Text style={styles.videoButtonText}>{hi ? 'वीडियो कॉल से जुड़ें' : 'Join video call'}</Text>
            </TouchableOpacity>
          ) : null}

          {active ? (
            <View style={styles.bookingActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={busyId === b.bookingId}
                accessibilityRole="button"
                onPress={() =>
                  confirmCancel('Cancel Booking?', `Cancel "${b.title}" scheduled on ${formatDate(b.date)}?`, () => api.cancelBooking(b.bookingId), b.bookingId)
                }
              >
                <Text style={styles.cancelBtnText}>{hi ? 'रद्द करें' : 'Cancel'}</Text>
              </TouchableOpacity>
              {unpaid ? (
                <TouchableOpacity style={styles.payBtn} onPress={() => payFor('booking', b.bookingId, b.paymentUrl)} disabled={busyId === b.bookingId} activeOpacity={0.88} accessibilityRole="button">
                  <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.payFill}>
                    {busyId === b.bookingId ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.payText}>{hi ? 'भुगतान करें' : 'Pay now'}</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const renderBookings = (all: Booking[]) => {
    const upcomingList = all.filter((b) => b.status === 'PENDING' || b.status === 'CONFIRMED');
    const pastList = all.filter((b) => b.status === 'COMPLETED' || b.status === 'CANCELLED');
    const shown = bookingTab === 'upcoming' ? upcomingList : pastList;
    const tabs = [
      { id: 'upcoming' as const, label: hi ? 'आने वाली' : 'Upcoming', count: upcomingList.length },
      { id: 'past' as const, label: hi ? 'पिछली' : 'Past', count: pastList.length },
    ];

    return (
      <View>
        <View style={styles.tabs}>
          {tabs.map((tab) => {
            const on = bookingTab === tab.id;
            return (
              <TouchableOpacity key={tab.id} style={[styles.tab, on && styles.tabOn]} onPress={() => setBookingTab(tab.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{tab.label} ({tab.count})</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {shown.length ? (
          shown.map(renderBooking)
        ) : (
          <View style={styles.noBooking}>
            <LinearGradient colors={['#FFB347', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.noBookingIcon}>
              <CalendarCheck size={44} color="#FFFFFF" strokeWidth={1.8} />
            </LinearGradient>
            <Text style={styles.noBookingText}>{hi ? 'कोई बुकिंग नहीं' : 'No bookings'}</Text>
            {bookingTab === 'upcoming' ? (
              <TouchableOpacity style={styles.bookNow} onPress={onBookPuja} accessibilityRole="button">
                <Text style={styles.payText}>{hi ? 'पूजा बुक करें' : 'Book a puja'}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </View>
    );
  };

  const renderOrder = (o: Order) => {
    const cancellable = o.status === 'PLACED' || o.status === 'CONFIRMED';
    const look = ORDER_LOOK[o.status];
    const reached = ORDER_STAGES.findIndex((stage) => stage.status === o.status);
    const paid = o.paymentStatus === 'PAID';
    const payment = o.paymentStatus === 'REFUNDED'
      ? hi ? 'पैसा वापस हो गया' : 'Refunded'
      : o.refundStatus
      ? hi ? 'पैसा वापस हो रहा है' : 'Refund in progress'
      : paid
      ? hi ? 'भुगतान हो गया' : 'Paid'
      : o.paymentMethod === 'COD'
      ? hi ? 'डिलीवरी पर भुगतान' : 'Cash on delivery'
      : hi ? 'भुगतान बाकी' : PAYMENT_STATUS_LABELS[o.paymentStatus];
    const count = o.items.reduce((total, item) => total + item.quantity, 0);

    return (
      <View key={o.id} style={styles.booking}>
        <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.orderTop}>
          <View style={styles.flex}>
            <Text style={styles.orderStatus}>{hi ? look.hi : look.en}</Text>
            <Text style={styles.bookingWeekday}>{formatDateTime(o.createdAt)}</Text>
          </View>
          <View style={styles.statusChip}>
            <Text style={[styles.statusChipText, { color: look.colors[1] }]}>#{o.orderId}</Text>
          </View>
        </LinearGradient>

        <View style={styles.bookingBody}>
          {o.status !== 'CANCELLED' ? (
            <View style={styles.track}>
              {ORDER_STAGES.map((stage, index) => {
                const done = index <= reached;
                const Icon = stage.icon;
                return (
                  <View key={stage.status} style={styles.stage}>
                    {index > 0 ? <View style={[styles.stageLine, done && { backgroundColor: look.colors[1] }]} /> : null}
                    <View style={[styles.stageDot, done && { backgroundColor: look.colors[1] }]}>
                      <Icon size={15} color={done ? '#FFFFFF' : '#B4A697'} strokeWidth={2.4} />
                    </View>
                    <Text style={[styles.stageText, done && styles.stageTextDone]}>{hi ? stage.hi : stage.en}</Text>
                  </View>
                );
              })}
            </View>
          ) : o.cancelReason ? (
            <Text style={styles.cancelText}>{o.cancelReason}</Text>
          ) : null}

          {o.items.map((item) => (
            <View key={item.productId} style={styles.orderRow}>
              <ProductImage source={item.imageUrl} categoryKey="OTHER" seed={item.name} style={styles.orderThumb} iconSize={20} />
              <View style={styles.flex}>
                <Text style={styles.orderName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.orderQty}>{hi ? 'मात्रा' : 'Qty'} {item.quantity}</Text>
              </View>
              <Text style={styles.orderPrice}>{rupees(item.totalPrice)}</Text>
            </View>
          ))}

          {o.trackingNumber ? (
            <View style={styles.courier}>
              <Truck size={16} color="#1D4ED8" />
              <Text style={styles.courierText} selectable>
                {o.courierPartner || (hi ? 'कूरियर' : 'Courier')}: {o.trackingNumber}
              </Text>
            </View>
          ) : null}

          <View style={styles.ticketLine} />

          <View style={styles.bookingMoney}>
            <View style={styles.flex}>
              <Text style={styles.bookingAmount}>{rupees(o.totalAmount)}</Text>
              <Text style={[styles.bookingPay, paid && styles.bookingPaid]}>{payment}</Text>
            </View>
            <Text style={styles.bookingId}>{count} {hi ? 'वस्तु' : count === 1 ? 'item' : 'items'}</Text>
          </View>

          {cancellable || o.paymentUrl ? (
            <View style={styles.bookingActions}>
              {cancellable ? (
                <TouchableOpacity
                  style={styles.cancelBtn}
                  disabled={busyId === o.orderId}
                  accessibilityRole="button"
                  onPress={() => confirmCancel('Cancel Order?', `Cancel order #${o.orderId}?`, () => api.cancelOrder(o.orderId), o.orderId)}
                >
                  <Text style={styles.cancelBtnText}>{hi ? 'रद्द करें' : 'Cancel'}</Text>
                </TouchableOpacity>
              ) : null}
              {o.paymentUrl ? (
                <TouchableOpacity style={styles.payBtn} onPress={() => payFor('order', o.orderId, o.paymentUrl)} disabled={busyId === o.orderId} activeOpacity={0.88} accessibilityRole="button">
                  <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.payFill}>
                    {busyId === o.orderId ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.payText}>{hi ? 'भुगतान करें' : 'Pay now'}</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const renderOrders = (all: Order[]) => {
    const activeList = all.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
    const pastList = all.filter((o) => o.status === 'DELIVERED' || o.status === 'CANCELLED');
    const shown = orderTab === 'active' ? activeList : pastList;
    const tabs = [
      { id: 'active' as const, label: hi ? 'चालू' : 'Active', count: activeList.length },
      { id: 'past' as const, label: hi ? 'पिछले' : 'Past', count: pastList.length },
    ];

    return (
      <View>
        <View style={styles.tabs}>
          {tabs.map((tab) => {
            const on = orderTab === tab.id;
            return (
              <TouchableOpacity key={tab.id} style={[styles.tab, on && styles.tabOn]} onPress={() => setOrderTab(tab.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{tab.label} ({tab.count})</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {shown.length ? (
          shown.map(renderOrder)
        ) : (
          <View style={styles.noBooking}>
            <LinearGradient colors={['#FFB347', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.noBookingIcon}>
              <ShoppingBag size={44} color="#FFFFFF" strokeWidth={1.8} />
            </LinearGradient>
            <Text style={styles.noBookingText}>{hi ? 'कोई ऑर्डर नहीं' : 'No orders'}</Text>
            {orderTab === 'active' ? (
              <TouchableOpacity style={styles.bookNow} onPress={onShop} accessibilityRole="button">
                <Text style={styles.payText}>{hi ? 'खरीदारी करें' : 'Shop now'}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </View>
    );
  };

  const renderKundli = (k: KundliRequest) => (
    <View key={k.id} style={styles.flatItemCard}>
      <View style={styles.itemHeader}>
        <View style={styles.flex}>
          <Text style={styles.bookingRef}>Inquiry #{k.requestId}</Text>
          <Text style={styles.itemTitle}>{KUNDLI_TYPE_LABELS[k.type]}</Text>
        </View>
        <StatusPill label={KUNDLI_STATUS_LABELS[k.status]} colors={STATUS_COLORS[k.status]} />
      </View>

      <Text style={styles.itemMetaText}>
        {k.primaryPerson.fullName}
        {k.partnerPerson ? ` & ${k.partnerPerson.fullName}` : ''} • {formatDate(k.primaryPerson.dateOfBirth)}
      </Text>

      <View style={styles.priceStrip}>
        <Text style={styles.priceAmount}>{rupees(k.amount)}</Text>
        <Text style={styles.priceStatus}>{PAYMENT_STATUS_LABELS[k.paymentStatus]}</Text>
      </View>

      {k.questions ? (
        <View style={styles.questionBox}>
          <Text style={styles.questionText}>&ldquo;{k.questions}&rdquo;</Text>
        </View>
      ) : null}

      {k.panditResponse ? (
        <View style={styles.panditResponseCard}>
          <Text style={styles.panditResponseHead}>Pandit Ji&apos;s Guidance:</Text>
          <Text style={styles.panditResponseText}>{k.panditResponse}</Text>
        </View>
      ) : (
        <Text style={styles.awaitingText}>Pandit Ji is analyzing your birth chart.</Text>
      )}

      {k.paymentUrl || (k.paymentStatus !== 'PAID' && k.amount > 0 && k.status !== 'CLOSED') ? (
        <Button
          title="Pay Offering"
          onPress={() => payFor('kundli', k.requestId, k.paymentUrl)}
          loading={busyId === k.requestId}
          style={styles.singleActionBtn}
        />
      ) : null}
    </View>
  );

  const renderFamily = () => (
    <View>
      {user?.familyMembers?.length ? (
        user.familyMembers.map((m) => {
          const relation = relationOf(m.relation);
          const gotra = m.gotra || user.gotra;
          return (
            <View key={m.id} style={styles.memberCard}>
              <LinearGradient colors={relation.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.memberAvatar}>
                <Text style={styles.memberInitial}>{m.name.trim().charAt(0).toUpperCase()}</Text>
              </LinearGradient>
              <View style={styles.flex}>
                <Text style={styles.memberName} numberOfLines={1}>{m.name}</Text>
                <View style={styles.memberTags}>
                  <Text style={[styles.memberTag, { color: relation.colors[1] }]}>{hi ? relation.hi : relation.value}</Text>
                  {gotra ? <Text style={styles.memberMeta} numberOfLines={1}>{gotra}</Text> : null}
                </View>
              </View>
              <TouchableOpacity onPress={() => confirmRemoveMember(m.id, m.name)} accessibilityLabel={`Remove ${m.name}`} style={styles.deleteBtn}>
                <Trash2 size={17} color="#DC2626" />
              </TouchableOpacity>
            </View>
          );
        })
      ) : (
        <View style={styles.familyEmpty}>
          <View style={styles.familyFaces}>
            {[RELATIONS[0], RELATIONS[2], RELATIONS[4]].map((r, index) => (
              <LinearGradient key={r.value} colors={r.colors} style={[styles.face, index === 1 && styles.faceMiddle]}>
                <UserRound size={index === 1 ? 32 : 24} color="#FFFFFF" />
              </LinearGradient>
            ))}
          </View>
          <Text style={styles.familyEmptyText}>{hi ? 'अभी कोई सदस्य नहीं' : 'No family members yet'}</Text>
        </View>
      )}

      <View style={styles.addBox}>
        <Text style={styles.addTitle}>{hi ? 'सदस्य जोड़ें' : 'Add member'}</Text>

        <View style={styles.relations}>
          {RELATIONS.map((r) => {
            const active = member.relation === r.value;
            return (
              <TouchableOpacity
                key={r.value}
                onPress={() => setMember((current) => ({ ...current, relation: r.value }))}
                style={[styles.relation, active && { borderColor: r.colors[1], backgroundColor: '#FFFFFF' }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <LinearGradient colors={r.colors} style={styles.relationIcon}>
                  <UserRound size={18} color="#FFFFFF" />
                </LinearGradient>
                <Text style={[styles.relationText, active && { color: r.colors[1] }]}>{hi ? r.hi : r.value}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Field
          label={hi ? 'पूरा नाम' : 'Full name'}
          required
          value={member.name}
          onChangeText={(v) => setMember((current) => ({ ...current, name: v }))}
          error={memberErrors.name}
        />
        <Field
          label={hi ? 'गोत्र' : 'Gotra'}
          value={member.gotra}
          onChangeText={(v) => setMember((current) => ({ ...current, gotra: v }))}
          placeholder={user?.gotra || ''}
        />

        <TouchableOpacity onPress={saveMember} disabled={savingMember} activeOpacity={0.88} style={styles.addButton} accessibilityRole="button">
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addButtonFill}>
            {savingMember ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Plus size={19} color="#FFFFFF" strokeWidth={2.8} />
                <Text style={styles.addButtonText}>{hi ? 'जोड़ें' : 'Add member'}</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  const list = section === 'bookings' ? bookings : section === 'orders' ? orders : section === 'kundli' ? kundli : null;
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const counts: Record<AccountSection, number | undefined> = {
    bookings: bookings?.length,
    orders: orders?.length,
    kundli: kundli?.length,
    family: user?.familyMembers?.length ?? 0,
  };
  const upcoming = bookings?.find((b) => b.status === 'PENDING' || b.status === 'CONFIRMED');
  const stats = [
    { label: hi ? 'दिन स्ट्रीक' : 'Day streak', value: user?.dailyPujaStreak || 0 },
    { label: hi ? 'मंत्र जाप' : 'Mantra japa', value: user?.totalJapaCount || 0 },
    { label: hi ? 'माला' : 'Malas', value: user?.totalMalasCompleted || 0 },
  ];
  const details = [
    { label: hi ? 'गोत्र' : 'Gotra', value: user?.gotra, icon: Users, bg: '#FFF1E0', fg: '#E8730C' },
    { label: hi ? 'राशि' : 'Rashi', value: user?.rashi, icon: Sun, bg: '#FFECF0', fg: '#E8416B' },
    { label: hi ? 'जन्म तिथि' : 'Birth date', value: user?.dateOfBirth ? formatDate(user.dateOfBirth) : '', icon: CalendarDays, bg: '#EEEDFE', fg: '#5B57D9' },
    { label: hi ? 'जन्म समय' : 'Birth time', value: user?.timeOfBirth ? formatTime(user.timeOfBirth) : '', icon: Clock, bg: '#E7F1FE', fg: '#2563EB' },
    { label: hi ? 'जन्म स्थान' : 'Birth place', value: user?.placeOfBirth, icon: MapPin, bg: '#E4F7EF', fg: '#12936B' },
    { label: hi ? 'शहर' : 'City', value: [user?.city, user?.state].filter(Boolean).join(', '), icon: House, bg: '#FDF3D7', fg: '#B7791F' },
  ];
  const refreshControl = <RefreshControl refreshing={loading && Boolean(bookings)} onRefresh={loadAll} tintColor={C.primarySaffron} />;

  if (section) {
    const current = SECTIONS.find((x) => x.id === section) ?? SECTIONS[0];
    return (
      <AppBackground variant="golden">
        <SwipeBack onBack={() => onSectionChange(null)} enter>
        <ScreenHeader title={hi ? current.hi : current.en} onBack={() => onSectionChange(null)} />
        <KeyboardAwareScrollView
          key={section}
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          <View style={styles.listArea}>
            {error ? <EmptyState title="Could not load data" subtitle={error} action={<Button title="Retry" onPress={loadAll} />} /> : null}
            {!error && loading && !list && section !== 'family' ? <ActivityIndicator color={C.primarySaffron} style={styles.loader} /> : null}
            {!error && section === 'bookings' && bookings ? renderBookings(bookings) : null}
            {!error && section === 'orders' && orders ? renderOrders(orders) : null}
            {!error && section === 'kundli' && kundli ? (kundli.length ? kundli.map(renderKundli) : <EmptyState title="No kundli requests yet" />) : null}
            {section === 'family' ? renderFamily() : null}
          </View>
          <View style={styles.spacer} />
        </KeyboardAwareScrollView>
        </SwipeBack>
      </AppBackground>
    );
  }

  return (
    <AppBackground variant="golden">
      <AppHeader title={hi ? 'प्रोफ़ाइल' : 'Profile'} />
      <KeyboardAwareScrollView key="overview" style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={refreshControl}>
        <LinearGradient colors={['#FFB347', '#FF7A45', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.bubbleLarge} />
          <View style={styles.bubbleSmall} />
          <TouchableOpacity onPress={openMenu} activeOpacity={0.85} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Change photo">
            <View style={styles.avatarRing}>
              <Avatar uri={user?.avatarUrl} name={user?.name} size={84} />
            </View>
            <View style={styles.camera}>
              {avatarBusy ? <ActivityIndicator size="small" color="#E8590C" /> : <Camera size={15} color="#E8590C" />}
            </View>
          </TouchableOpacity>
          <Text style={styles.userName} numberOfLines={1}>{user?.name || 'Devotee'}</Text>
          {user?.phone || user?.email ? <Text style={styles.userMeta} numberOfLines={1}>{user.phone || user.email}</Text> : null}
          <TouchableOpacity style={styles.edit} onPress={onEditProfile} accessibilityRole="button">
            <Pencil size={14} color="#C2410C" />
            <Text style={styles.editText}>{hi ? 'प्रोफ़ाइल बदलें' : 'Edit profile'}</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.stats}>
          {stats.map((item, index) => (
            <View key={item.label} style={[styles.stat, index > 0 && styles.statBorder]}>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.tiles}>
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity key={item.id} style={styles.tile} onPress={() => onSectionChange(item.id)} activeOpacity={0.88} accessibilityRole="button">
                <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tileFill}>
                  <View style={styles.tileGhost}>
                    <Icon size={86} color="rgba(255,255,255,0.18)" strokeWidth={1.4} />
                  </View>
                  <View style={styles.tileIcon}>
                    <Icon size={21} color={item.colors[1]} strokeWidth={2.4} />
                  </View>
                  <View style={styles.tileBottom}>
                    <Text style={styles.tileLabel}>{hi ? item.hi : item.en}</Text>
                    <Text style={styles.tileCount}>{counts[item.id] ?? ''}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>

        {upcoming ? (
          <TouchableOpacity style={styles.upcoming} onPress={() => onSectionChange('bookings')} activeOpacity={0.9} accessibilityRole="button">
            <View style={styles.flex}>
              <Text style={styles.upcomingLabel}>{hi ? 'अगली बुकिंग' : 'Next booking'}</Text>
              <Text style={styles.upcomingTitle} numberOfLines={1}>{upcoming.title}</Text>
              <Text style={styles.upcomingMeta}>{formatDate(upcoming.date)} • {formatTime(upcoming.startTime)}</Text>
            </View>
            <ChevronRight size={22} color={C.primarySaffron} />
          </TouchableOpacity>
        ) : null}

        <View style={styles.sankalpHead}>
          <Text style={styles.sankalpTitle}>{hi ? 'संकल्प विवरण' : 'Sankalp details'}</Text>
          <TouchableOpacity style={styles.sankalpEdit} onPress={onEditProfile} accessibilityRole="button" accessibilityLabel={hi ? 'बदलें' : 'Edit'}>
            <Pencil size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <View style={styles.sankalpGrid}>
          {details.map((item) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity key={item.label} style={[styles.sankalpTile, { backgroundColor: item.bg }]} onPress={onEditProfile} activeOpacity={0.85} accessibilityRole="button">
                <View style={styles.sankalpIcon}>
                  <Icon size={18} color={item.fg} strokeWidth={2.4} />
                </View>
                <Text style={styles.sankalpLabel}>{item.label}</Text>
                {item.value ? (
                  <Text style={styles.sankalpValue} numberOfLines={1}>{item.value}</Text>
                ) : (
                  <Text style={[styles.sankalpValue, { color: item.fg }]}>{hi ? '+ जोड़ें' : '+ Add'}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <ReminderSettings hi={hi} style={styles.group} />

        <View style={styles.group}>
          <MenuRow icon={<Phone size={18} color={C.primarySaffron} />} label={hi ? 'सहायता' : 'Help and support'} onPress={onContactSupport} />
          <MenuRow icon={<ShieldCheck size={18} color={C.primarySaffron} />} label={hi ? 'गोपनीयता नीति' : 'Privacy policy'} onPress={() => Linking.openURL(`${WEBSITE_URL}/privacy-policy`)} />
          <MenuRow icon={<LogOut size={18} color={C.primarySaffron} />} label={hi ? 'लॉगआउट' : 'Logout'} onPress={confirmLogout} last />
        </View>

        <View style={styles.group}>
          <MenuRow icon={<Trash2 size={18} color="#DC2626" />} label={hi ? 'खाता हटाएँ' : 'Delete account'} onPress={confirmDelete} danger last />
        </View>

        <View style={styles.footer}>
          <Text style={styles.version}>VedRit • v{version}</Text>
          <Text style={styles.managed}>Managed by Urbexon Software Solutions LLP</Text>
        </View>
      </KeyboardAwareScrollView>
    </AppBackground>
  );
};

const C = THEME.colors;
const CARD = { backgroundColor: '#FFFFFF', borderRadius: 22 } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16 },
  spacer: { height: 24 },
  hero: { alignItems: 'center', borderRadius: 32, paddingTop: 22, paddingBottom: 46, paddingHorizontal: 18, marginTop: 4, overflow: 'hidden' },
  bubbleLarge: { position: 'absolute', right: -50, top: -60, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.16)' },
  bubbleSmall: { position: 'absolute', left: -30, bottom: -20, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.12)' },
  avatar: { marginBottom: 10 },
  avatarRing: { padding: 4, borderRadius: 50, backgroundColor: '#FFFFFF' },
  camera: { position: 'absolute', right: -2, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', elevation: 3 },
  userName: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  userMeta: { fontSize: 13.5, color: '#FFFFFF', marginTop: 2 },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 18, borderRadius: 19, backgroundColor: '#FFFFFF', marginTop: 12 },
  editText: { fontSize: 13, fontWeight: '800', color: '#C2410C' },
  stats: { ...CARD, flexDirection: 'row', marginHorizontal: 16, marginTop: -28, paddingVertical: 14, elevation: 5, shadowColor: '#B4501C', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  stat: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderLeftColor: '#F3EBE0' },
  statValue: { fontSize: 20, fontWeight: '800', color: '#E8590C' },
  statLabel: { fontSize: 11.5, color: C.mutedText, marginTop: 2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 14 },
  tile: { width: '48.5%', borderRadius: 24, overflow: 'hidden' },
  tileFill: { minHeight: 122, padding: 14, justifyContent: 'space-between' },
  tileGhost: { position: 'absolute', right: -14, top: -10 },
  tileIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  tileBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, marginTop: 14 },
  tileLabel: { flex: 1, fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  tileCount: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF3E8', borderRadius: 22, borderWidth: 1.5, borderColor: '#F3C58F', padding: 16, marginTop: 12 },
  upcomingLabel: { fontSize: 11.5, fontWeight: '700', color: C.primarySaffron },
  upcomingTitle: { fontSize: 15.5, fontWeight: '800', color: C.heading, marginTop: 2 },
  upcomingMeta: { fontSize: 12.5, color: C.mutedText, marginTop: 2 },
  group: { ...CARD, paddingHorizontal: 16, marginTop: 12 },
  sankalpHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  sankalpTitle: { fontSize: 20, lineHeight: 30, fontFamily: FONT.heading, color: C.heading },
  sankalpEdit: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  sankalpGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  sankalpTile: { width: '48.5%', borderRadius: 22, padding: 14 },
  sankalpIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  sankalpLabel: { fontSize: 12, color: '#6E6053' },
  sankalpValue: { fontSize: 15, fontWeight: '800', color: C.heading, marginTop: 2 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F3EBE0' },
  menuIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#FDEBDD', alignItems: 'center', justifyContent: 'center' },
  menuIconDanger: { backgroundColor: '#FEE2E2' },
  menuText: { flex: 1, fontSize: 14.5, fontWeight: '700', color: C.heading },
  dangerText: { color: '#DC2626' },
  footer: { alignItems: 'center', paddingVertical: 24, gap: 2 },
  version: { fontSize: 11.5, fontWeight: '600', color: '#9E9185' },
  managed: { fontSize: 10.5, color: '#9E9185' },

  listArea: { paddingTop: 8 },
  loader: { marginVertical: 24 },
  flatItemCard: { ...CARD, padding: 16, marginBottom: 12 },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  bookingRef: { fontSize: 11.5, fontWeight: '700', color: C.primarySaffron },
  itemTitle: { fontSize: 16, fontWeight: '800', color: C.heading, marginTop: 2 },
  itemMetaText: { fontSize: 12.5, color: C.mutedText, marginTop: 2 },
  priceStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F3EBE0', paddingTop: 10, marginTop: 10 },
  priceAmount: { fontSize: 18, fontWeight: '800', color: C.heading },
  priceStatus: { fontSize: 12, fontWeight: '600', color: C.mutedText },
  panditNoteBox: { backgroundColor: '#FFF3E8', borderRadius: 14, padding: 12, marginTop: 10 },
  panditNoteText: { fontSize: 12.5, lineHeight: 18, color: '#8A4A1C' },
  cancelText: { fontSize: 12, color: '#DC2626', marginTop: 6 },
  videoButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, backgroundColor: '#F4693A', marginTop: 10 },
  videoButtonText: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },
  singleActionBtn: { marginTop: 10, minHeight: 44 },
  questionBox: { backgroundColor: '#FAF6F0', borderRadius: 14, padding: 12, marginTop: 10 },
  questionText: { fontSize: 12.5, lineHeight: 18, color: C.bodyText },
  panditResponseCard: { backgroundColor: '#FFF3E8', borderRadius: 14, padding: 12, marginTop: 10 },
  panditResponseHead: { fontSize: 12.5, fontWeight: '800', color: '#8A4A1C' },
  panditResponseText: { fontSize: 13, lineHeight: 20, color: C.heading, marginTop: 4 },
  awaitingText: { fontSize: 12, color: C.mutedText, marginTop: 8 },

  tabs: { flexDirection: 'row', padding: 4, borderRadius: 22, backgroundColor: '#FFFFFF', marginBottom: 14 },
  tab: { flex: 1, height: 42, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: '#F4693A' },
  tabText: { fontSize: 13.5, fontWeight: '800', color: C.mutedText },
  tabTextOn: { color: '#FFFFFF' },
  booking: { ...CARD, borderRadius: 26, overflow: 'hidden', marginBottom: 14 },
  bookingTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  dateBox: { width: 58, height: 62, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 24, lineHeight: 28, fontWeight: '800' },
  dateMonth: { fontSize: 12, fontWeight: '700', color: C.mutedText },
  bookingTime: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  bookingWeekday: { fontSize: 12.5, color: '#FFFFFF', marginTop: 2 },
  statusChip: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  statusChipText: { fontSize: 11, fontWeight: '800' },
  bookingBody: { padding: 16 },
  bookingTitle: { fontSize: 17, lineHeight: 26, fontFamily: FONT.heading, color: C.heading },
  bookingTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  bookingTag: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFF1E6', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  bookingTagText: { fontSize: 12, fontWeight: '700', color: '#8A4A1C' },
  ticketLine: { borderTopWidth: 1.5, borderColor: '#EADFD1', borderStyle: 'dashed', marginVertical: 14 },
  bookingMoney: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bookingAmount: { fontSize: 22, fontWeight: '800', color: C.heading },
  bookingPay: { fontSize: 12.5, fontWeight: '700', color: '#B45309', marginTop: 1 },
  bookingPaid: { color: '#12936B' },
  bookingId: { fontSize: 11.5, color: C.mutedText },
  bookingActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  cancelBtn: { flex: 1, height: 48, borderRadius: 24, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '800', color: '#DC2626' },
  payBtn: { flex: 1.6, borderRadius: 24, overflow: 'hidden' },
  payFill: { height: 48, alignItems: 'center', justifyContent: 'center' },
  payText: { fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  noBooking: { alignItems: 'center', paddingVertical: 56 },
  noBookingIcon: { width: 104, height: 104, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  noBookingText: { fontSize: 18, lineHeight: 28, fontFamily: FONT.heading, color: C.heading, marginTop: 18 },
  bookNow: { height: 50, paddingHorizontal: 32, borderRadius: 25, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  orderTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  orderStatus: { fontSize: 18, lineHeight: 27, fontFamily: FONT.heading, color: '#FFFFFF' },
  track: { flexDirection: 'row', marginBottom: 16 },
  stage: { flex: 1, alignItems: 'center' },
  stageLine: { position: 'absolute', top: 15, right: '50%', width: '100%', height: 3, backgroundColor: '#F0E7DB' },
  stageDot: { width: 33, height: 33, borderRadius: 17, backgroundColor: '#F0E7DB', alignItems: 'center', justifyContent: 'center' },
  stageText: { fontSize: 11, color: C.mutedText, marginTop: 6 },
  stageTextDone: { fontWeight: '800', color: C.heading },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FAF6F0', borderRadius: 18, padding: 10, marginBottom: 8 },
  orderThumb: { width: 54, height: 54, borderRadius: 14, overflow: 'hidden' },
  orderName: { fontSize: 13.5, fontWeight: '700', color: C.heading },
  orderQty: { fontSize: 12, color: C.mutedText, marginTop: 2 },
  orderPrice: { fontSize: 14, fontWeight: '800', color: C.heading },
  courier: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EAF2FF', borderRadius: 14, padding: 12, marginTop: 2 },
  courierText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: '#1D4ED8' },
  memberCard: { ...CARD, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 10 },
  memberAvatar: { width: 54, height: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  memberInitial: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  memberName: { fontSize: 16, fontWeight: '800', color: C.heading },
  memberTags: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  memberTag: { fontSize: 12.5, fontWeight: '800' },
  memberMeta: { flexShrink: 1, fontSize: 12.5, color: C.mutedText },
  deleteBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  familyEmpty: { alignItems: 'center', paddingVertical: 28 },
  familyFaces: { flexDirection: 'row', alignItems: 'center' },
  face: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  faceMiddle: { width: 76, height: 76, borderRadius: 38, marginHorizontal: -10, zIndex: 2, elevation: 4 },
  familyEmptyText: { fontSize: 14, fontWeight: '700', color: C.mutedText, marginTop: 14 },
  addBox: { ...CARD, borderRadius: 26, padding: 16, marginTop: 4 },
  addTitle: { fontSize: 18, lineHeight: 28, fontFamily: FONT.heading, color: C.heading, marginBottom: 12 },
  relations: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 16 },
  relation: { width: '31.8%', alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#FAF6F0' },
  relationIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  relationText: { fontSize: 13, fontWeight: '800', color: C.heading },
  addButton: { borderRadius: 28, overflow: 'hidden', marginTop: 4 },
  addButtonFill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54 },
  addButtonText: { fontSize: 15.5, fontWeight: '800', color: '#FFFFFF' },
});
