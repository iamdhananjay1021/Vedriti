import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScreenHeader } from '../common/AppHeader';
import { KeyboardAwareScrollView } from '../ui/KeyboardAwareScrollView';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { FONT, Text } from '../ui/Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Banknote, Check, Clock, CreditCard, Home, Landmark, MapPin, Moon, Phone, Sun, Sunrise, Video } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../../constants/theme';
import { Button, Field } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { api, ApiError } from '../../services/api';
import { openPayment } from '../../services/payment';
import type { Puja } from '../../data/content';
import type { Booking, BookingMode, CalendarDay, DaySlots, PackageType } from '../../types/api';
import {
  formatDate,
  formatDay,
  formatDuration,
  formatTime,
  isValidPhone,
  isValidPin,
  localPhone,
  MODE_HINTS,
  MODE_LABELS,
  rupees,
} from '../../utils/format';
import { StepProgress } from '../common/StepProgress';
import { SwipeBack } from '../common/SwipeBack';

export type BookingRequest =
  | { serviceType: 'PUJA'; puja: Puja; packageType?: PackageType }
  | { serviceType: 'CONSULTATION' };

interface Props {
  request: BookingRequest | null;
  onClose: () => void;
  onViewBookings: () => void;
}

type Step = 'details' | 'slot' | 'sankalp' | 'review' | 'done';
const STEPS: Step[] = ['details', 'slot', 'sankalp', 'review'];
const STEP_TITLES: Record<Step, { en: string; hi: string }> = {
  details: { en: 'Book your puja', hi: 'पूजा बुक करें' },
  slot: { en: 'Date and time', hi: 'तारीख व समय' },
  sankalp: { en: 'Sankalp details', hi: 'संकल्प विवरण' },
  review: { en: 'Review and pay', hi: 'जाँचें और भुगतान करें' },
  done: { en: 'Booking status', hi: 'बुकिंग स्थिति' },
};

const ACCENT: [string, string] = ['#FF8A3D', '#F2546A'];

const MODE_ICONS: Record<string, typeof Home> = {
  ONLINE: Video,
  AT_HOME: Home,
  AT_TEMPLE: Landmark,
  AUDIO_CALL: Phone,
  VIDEO_CALL: Video,
  IN_PERSON: MapPin,
};

const MODE_HI: Record<string, string> = {
  ONLINE: 'ऑनलाइन (वीडियो)',
  AT_HOME: 'मेरे घर पर',
  AT_TEMPLE: 'मंदिर में',
  AUDIO_CALL: 'फ़ोन कॉल',
  VIDEO_CALL: 'वीडियो कॉल',
  IN_PERSON: 'आमने-सामने',
};

export const BookingModal: React.FC<Props> = ({ request, onClose, onViewBookings }) => {
  const { user } = useAuth();
  const { settings } = useAppData();
  const hi = useLanguage().language === 'hi';
  const visible = Boolean(request);
  const isPuja = request?.serviceType === 'PUJA';
  const puja = request?.serviceType === 'PUJA' ? request.puja : null;

  const [step, setStep] = useState<Step>('details');
  const [packageType, setPackageType] = useState<PackageType | null>(null);
  const [mode, setMode] = useState<BookingMode | null>(null);
  const [calendar, setCalendar] = useState<CalendarDay[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [daySlots, setDaySlots] = useState<DaySlots | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<string | null>(null);

  const [devoteeName, setDevoteeName] = useState('');
  const [phone, setPhone] = useState('');
  const [gotra, setGotra] = useState('');
  const [selectedFamily, setSelectedFamily] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [picked, setPaymentMethod] = useState<'ONLINE' | 'PAY_LATER'>('ONLINE');
  const online = settings?.onlinePayment !== false;
  const paymentMethod = online ? picked : 'PAY_LATER';
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [paid, setPaid] = useState(false);

  const modeOptions: BookingMode[] = useMemo(() => {
    if (puja) return puja.modes;
    return settings?.consultation.modes ?? [];
  }, [puja, settings]);

  const packages = useMemo(() => {
    if (!puja) return [];
    return [
      { type: 'PANDIT_ONLY' as PackageType, pkg: puja.packages.panditOnly },
      { type: 'WITH_SAMAGRI' as PackageType, pkg: puja.packages.panditWithSamagri },
    ].filter((p) => p.pkg.enabled);
  }, [puja]);

  const amount = useMemo(() => {
    if (!isPuja) return settings?.consultation.fee ?? 0;
    return packages.find((p) => p.type === packageType)?.pkg.price ?? 0;
  }, [isPuja, packages, packageType, settings]);

  const title = puja ? puja.name : settings?.consultation.title || 'Consultation with Pandit Ji';
  const duration = puja ? puja.durationMinutes : settings?.consultation.durationMinutes ?? 30;
  const needsAddress = mode === 'AT_HOME';

  useEffect(() => {
    if (!request) return;
    setStep('details');
    setPackageType(
      request.serviceType === 'PUJA'
        ? request.packageType && packages.some((p) => p.type === request.packageType)
          ? request.packageType
          : packages[0]?.type ?? null
        : null
    );
    setMode(modeOptions.length === 1 ? modeOptions[0] : null);
    setDate(null);
    setStartTime(null);
    setDaySlots(null);
    setCalendar([]);
    setDevoteeName(user?.name || '');
    setPhone(localPhone(user?.phone || ''));
    setGotra(user?.gotra || '');
    setSelectedFamily([]);
    setNote('');
    setAddress(user?.address || '');
    setCity(user?.city || '');
    setPinCode(user?.pinCode || '');
    setErrors({});
    setPaymentMethod('ONLINE');
    setBooking(null);
    setPaid(false);
  }, [request]);

  const slotParams = useMemo(
    () => (puja ? { serviceType: 'PUJA' as const, pujaId: puja.id } : { serviceType: 'CONSULTATION' as const }),
    [puja]
  );

  const loadCalendar = useCallback(async () => {
    setCalendarLoading(true);
    setSlotError(null);
    try {
      const days = await api.calendar({ ...slotParams, days: settings?.bookingWindowDays ?? 30 });
      setCalendar(days);
      const first = days.find((d) => d.available);
      if (first && !date) setDate(first.date);
      if (!first) setSlotError(hi ? 'अभी कोई समय खाली नहीं है।' : 'No slots are open right now. Please contact Pandit Ji.');
    } catch (e: any) {
      setSlotError(e.message);
    } finally {
      setCalendarLoading(false);
    }
  }, [slotParams, settings, date]);

  const loadSlots = useCallback(
    async (d: string) => {
      setSlotsLoading(true);
      setSlotError(null);
      try {
        setDaySlots(await api.slots({ ...slotParams, date: d }));
      } catch (e: any) {
        setSlotError(e.message);
        setDaySlots(null);
      } finally {
        setSlotsLoading(false);
      }
    },
    [slotParams]
  );

  useEffect(() => {
    if (step === 'slot' && !calendar.length) loadCalendar();
  }, [step]);

  useEffect(() => {
    if (date && step === 'slot') {
      setStartTime(null);
      loadSlots(date);
    }
  }, [date]);

  const goBack = () => {
    const index = STEPS.indexOf(step);
    if (index <= 0 || step === 'done') onClose();
    else setStep(STEPS[index - 1]);
  };

  const nextFromDetails = () => {
    if (isPuja && !packageType) return Alert.alert(hi ? 'पैकेज चुनें' : 'Select a package');
    if (!mode) return Alert.alert(hi ? 'तरीका चुनें' : 'Select how you want it');
    setStep('slot');
  };

  const nextFromSlot = () => {
    if (!date || !startTime) return Alert.alert(hi ? 'तारीख व समय चुनें' : 'Select a date and time');
    setStep('sankalp');
  };

  const nextFromSankalp = () => {
    const next: Record<string, string> = {};
    if (devoteeName.trim().length < 2) next.devoteeName = hi ? 'नाम लिखें' : 'Name is required';
    if (!isValidPhone(phone)) next.phone = hi ? '10 अंकों का मोबाइल नंबर लिखें' : 'Enter a valid 10-digit mobile number';
    if (needsAddress) {
      if (address.trim().length < 5) next.address = hi ? 'पूरा पता लिखें' : 'Full address is required for puja at home';
      if (!isValidPin(pinCode)) next.pinCode = hi ? '6 अंकों का पिन कोड लिखें' : 'Enter a valid 6-digit PIN code';
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setStep('review');
  };

  const pay = async (target: Booking) => {
    const url = target.paymentUrl || (await api.payNow('booking', target.bookingId)).paymentUrl;
    const success = await openPayment(url, 'booking', target.bookingId);
    setPaid(success);
    if (success) setBooking(await api.booking(target.bookingId).catch(() => target));
    return success;
  };

  const submit = async () => {
    if (!date || !startTime || !mode) return;
    setSubmitting(true);
    try {
      const created = await api.createBooking({
        serviceType: isPuja ? 'PUJA' : 'CONSULTATION',
        pujaId: puja?.id,
        packageType: packageType ?? undefined,
        mode,
        date,
        startTime,
        devoteeName: devoteeName.trim(),
        phone,
        gotra: gotra.trim(),
        familyMembers: selectedFamily,
        sankalpNote: note.trim(),
        address: needsAddress || mode === 'IN_PERSON' ? address.trim() : '',
        city: city.trim(),
        pinCode: needsAddress ? pinCode.trim() : '',
        paymentMethod,
      });
      setBooking(created);
      setStep('done');
      setPaid(created.paymentStatus === 'PAID');
      if (created.paymentMethod === 'ONLINE' && created.paymentStatus !== 'PAID') {
        await pay(created);
      }
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 409) {
        Alert.alert('Slot not available', err.message);
        setStep('slot');
        setStartTime(null);
        if (date) loadSlots(date);
      } else {
        Alert.alert('Booking failed', err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const retryPayment = async () => {
    if (!booking) return;
    setSubmitting(true);
    try {
      await pay(booking);
    } catch (e: any) {
      Alert.alert('Payment', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const familyNames = (user?.familyMembers ?? []).map((m) => `${m.name} (${m.relation})`);

  const modeLabel = (m: BookingMode) => (hi ? MODE_HI[m] ?? MODE_LABELS[m] : MODE_LABELS[m]);
  const packageName = packages.find((p) => p.type === packageType)?.pkg.name || '';
  const modeHint = mode === 'IN_PERSON' && settings?.templeAddress ? settings.templeAddress : mode && !hi ? MODE_HINTS[mode] : '';

  const choice = (key: string, selected: boolean, onPress: () => void, Icon: typeof Home, label: string, disabled = false) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.88}
      style={[styles.tile, selected && styles.optionActive, disabled && styles.tileDisabled]}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
    >
      <View style={[styles.tileIcon, selected && styles.tileIconActive]}>
        <Icon size={24} color={selected ? '#FFFFFF' : '#E8590C'} />
      </View>
      <Text style={styles.tileText}>{label}</Text>
    </TouchableOpacity>
  );

  const renderDetails = () => (
    <>
      <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroOm}>ॐ</Text>
        <Text style={styles.heroTitle}>{title}</Text>
        <View style={styles.heroChip}>
          <Clock size={14} color="#C2410C" />
          <Text style={styles.heroChipText}>{formatDuration(duration)}</Text>
        </View>
      </LinearGradient>

      {isPuja ? (
        <>
          <Text style={styles.heading}>{hi ? 'पैकेज' : 'Package'}</Text>
          {packages.map(({ type, pkg }) => {
            const active = packageType === type;
            return (
              <TouchableOpacity
                key={type}
                onPress={() => setPackageType(type)}
                activeOpacity={0.88}
                style={[styles.option, active && styles.optionActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.radio, active && styles.radioActive]}>{active ? <Check size={14} color="#FFFFFF" strokeWidth={3.4} /> : null}</View>
                <View style={styles.flex}>
                  <Text style={styles.optionTitle}>{pkg.name}</Text>
                  {pkg.tagline ? <Text style={styles.muted}>{pkg.tagline}</Text> : null}
                </View>
                <Text style={styles.price}>{rupees(pkg.price)}</Text>
              </TouchableOpacity>
            );
          })}
        </>
      ) : null}

      <Text style={styles.heading}>{hi ? 'कैसे करना चाहेंगे' : isPuja ? 'Where should it happen?' : 'How do you want to connect?'}</Text>
      {modeOptions.length ? (
        <View style={styles.tileGrid}>
          {modeOptions.map((m) => choice(m, mode === m, () => setMode(m), MODE_ICONS[m] ?? MapPin, modeLabel(m)))}
        </View>
      ) : (
        <Text style={styles.muted}>{hi ? 'यह सेवा अभी उपलब्ध नहीं है।' : 'This service is not available right now.'}</Text>
      )}
      {modeHint ? <Text style={styles.modeHint}>{modeHint}</Text> : null}
    </>
  );

  const periods = [
    { key: 'morning', label: hi ? 'सुबह' : 'Morning', Icon: Sunrise, from: 0, to: 12 },
    { key: 'afternoon', label: hi ? 'दोपहर' : 'Afternoon', Icon: Sun, from: 12, to: 17 },
    { key: 'evening', label: hi ? 'शाम' : 'Evening', Icon: Moon, from: 17, to: 24 },
  ];

  const renderSlot = () => (
    <>
      <Text style={styles.heading}>{hi ? 'तारीख' : 'Date'}</Text>
      {calendarLoading ? (
        <ActivityIndicator color="#E8590C" style={styles.loader} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
          {calendar.map((d) => {
            const day = formatDay(d.date);
            const active = d.date === date;
            return (
              <TouchableOpacity
                key={d.date}
                disabled={!d.available}
                onPress={() => setDate(d.date)}
                style={[styles.dateCell, !d.available && styles.dateDisabled]}
                accessibilityLabel={`${formatDate(d.date)}${d.available ? '' : ', unavailable'}`}
              >
                <LinearGradient colors={active ? ACCENT : ['#FFFFFF', '#FFFFFF']} style={styles.dateFill}>
                  <Text style={[styles.dateWeek, active && styles.light]}>{day.weekday}</Text>
                  <Text style={[styles.dateNum, active && styles.light]}>{day.day}</Text>
                  <Text style={[styles.dateWeek, active && styles.light]}>{day.month}</Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {slotError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{slotError}</Text>
          <Button title={hi ? 'फिर कोशिश करें' : 'Retry'} variant="outline" onPress={() => (date ? loadSlots(date) : loadCalendar())} />
        </View>
      ) : null}

      {slotsLoading ? (
        <ActivityIndicator color="#E8590C" style={styles.loader} />
      ) : daySlots ? (
        daySlots.slots.some((slot) => slot.available) ? (
          periods.map(({ key, label, Icon, from, to }) => {
            const slots = daySlots.slots.filter((slot) => {
              const hour = Number(slot.startTime.split(':')[0]);
              return hour >= from && hour < to;
            });
            if (!slots.length) return null;
            return (
              <View key={key} style={styles.card}>
                <View style={styles.periodHead}>
                  <Icon size={18} color="#E8590C" />
                  <Text style={styles.cardTitle}>{label}</Text>
                </View>
                <View style={styles.slotGrid}>
                  {slots.map((slot) => {
                    const active = slot.startTime === startTime;
                    return (
                      <TouchableOpacity
                        key={slot.startTime}
                        disabled={!slot.available}
                        onPress={() => setStartTime(slot.startTime)}
                        style={[styles.slot, active && styles.slotActive, !slot.available && styles.slotTaken]}
                        accessibilityLabel={`${formatTime(slot.startTime)}${slot.available ? '' : ', booked'}`}
                      >
                        <Text style={[styles.slotText, active && styles.light, !slot.available && styles.slotTakenText]}>{formatTime(slot.startTime)}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.muted}>{daySlots.reason || (hi ? 'इस तारीख को कोई समय खाली नहीं है।' : 'No slots on this date. Pick another date.')}</Text>
        )
      ) : null}
    </>
  );

  const renderSankalp = () => (
    <>
      <View style={[styles.card, styles.formCard]}>
        <Field label={hi ? 'संकल्प के लिए नाम' : 'Name for sankalp'} required value={devoteeName} onChangeText={setDevoteeName} error={errors.devoteeName} />
        <Field
          label={hi ? 'मोबाइल नंबर' : 'Contact number'}
          required
          prefix="+91"
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
          keyboardType="phone-pad"
          maxLength={10}
          error={errors.phone}
        />
        {isPuja ? <Field label={hi ? 'गोत्र' : 'Gotra'} value={gotra} onChangeText={setGotra} placeholder={hi ? 'पता न हो तो खाली छोड़ें' : 'Leave blank if unknown'} /> : null}
        <Field
          label={isPuja ? (hi ? 'मनोकामना (वैकल्पिक)' : 'Special wish (optional)') : hi ? 'किस विषय पर बात करनी है?' : 'What would you like to discuss?'}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={1000}
          style={styles.multiline}
        />
      </View>

      {isPuja && familyNames.length ? (
        <View style={styles.card}>
          <Text style={[styles.cardTitle, styles.gapBelow]}>{hi ? 'परिवार को शामिल करें' : 'Include family'}</Text>
          <View style={styles.chipsWrap}>
            {familyNames.map((n) => {
              const active = selectedFamily.includes(n);
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => setSelectedFamily((prev) => (active ? prev.filter((x) => x !== n) : [...prev, n]))}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                >
                  <Text style={[styles.chipText, active && styles.light]}>{n}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {needsAddress ? (
        <View style={[styles.card, styles.formCard]}>
          <Text style={[styles.cardTitle, styles.gapBelow]}>{hi ? 'पूजा का पता' : 'Puja address'}</Text>
          <Field label={hi ? 'पूरा पता' : 'Full address'} required value={address} onChangeText={setAddress} error={errors.address} multiline style={styles.multiline} />
          <View style={styles.split}>
            <View style={styles.flex}>
              <Field label={hi ? 'शहर' : 'City'} value={city} onChangeText={setCity} />
            </View>
            <View style={styles.flex}>
              <Field
                label={hi ? 'पिन कोड' : 'PIN code'}
                required
                value={pinCode}
                onChangeText={(v) => setPinCode(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                error={errors.pinCode}
              />
            </View>
          </View>
        </View>
      ) : null}
    </>
  );

  const renderReview = () => (
    <>
      <View style={styles.card}>
        <Text style={[styles.cardTitle, styles.gapBelow]}>{title}</Text>
        {isPuja ? <Row label={hi ? 'पैकेज' : 'Package'} value={packageName} /> : null}
        <Row label={hi ? 'तरीका' : 'Mode'} value={mode ? modeLabel(mode) : ''} />
        <Row label={hi ? 'तारीख' : 'Date'} value={date ? formatDate(date) : ''} />
        <Row label={hi ? 'समय' : 'Time'} value={startTime ? formatTime(startTime) : ''} />
        <Row label={hi ? 'नाम' : 'Name'} value={devoteeName} />
        <Row label={hi ? 'मोबाइल' : 'Contact'} value={`+91 ${phone}`} />
        {needsAddress ? <Row label={hi ? 'पता' : 'Address'} value={`${address}, ${city} ${pinCode}`} /> : null}
        <View style={styles.divider} />
        <Row label={hi ? 'कुल' : 'Total'} value={rupees(amount)} bold />
      </View>

      {amount > 0 ? (
        <View style={styles.card}>
          <Text style={[styles.cardTitle, styles.gapBelow]}>{hi ? 'भुगतान का तरीका' : 'Payment method'}</Text>
          <View style={styles.tileGrid}>
            {choice('ONLINE', paymentMethod === 'ONLINE', () => setPaymentMethod('ONLINE'), CreditCard, online ? (hi ? 'अभी ऑनलाइन' : 'Pay online now') : hi ? 'ऑनलाइन • जल्द' : 'Online • Coming soon', !online)}
            {settings?.allowPayLater
              ? choice('PAY_LATER', paymentMethod === 'PAY_LATER', () => setPaymentMethod('PAY_LATER'), Banknote, hi ? 'पुष्टि के बाद' : 'Pay after confirmation')
              : null}
          </View>
          <Text style={styles.modeHint}>
            {paymentMethod === 'ONLINE'
              ? hi ? 'भुगतान के लिए आपका समय 30 मिनट तक रोका जाता है।' : 'Your slot is held for 30 minutes while you pay.'
              : hi ? 'पंडित जी बुकिंग की पुष्टि करेंगे।' : 'Pandit Ji will confirm your booking.'}
          </Text>
        </View>
      ) : null}
    </>
  );

  const renderDone = () => {
    if (!booking) return null;
    const pendingPayment = booking.paymentMethod === 'ONLINE' && !paid;
    return (
      <View style={styles.done}>
        <LinearGradient colors={pendingPayment ? ACCENT : ['#34C796', '#12936B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.doneIcon}>
          {pendingPayment ? <CreditCard size={42} color="#FFFFFF" /> : <Check size={46} color="#FFFFFF" strokeWidth={3} />}
        </LinearGradient>
        <Text style={styles.doneTitle}>
          {pendingPayment
            ? hi ? 'भुगतान पूरा करें' : 'Complete your payment'
            : paid
            ? hi ? 'बुकिंग पक्की हो गई' : 'Booking confirmed!'
            : hi ? 'बुकिंग अनुरोध भेज दिया' : 'Booking request sent!'}
        </Text>
        <Text style={styles.doneText}>
          {pendingPayment
            ? hi ? 'आपका समय 30 मिनट के लिए रोका गया है।' : 'Your slot is held for 30 minutes.'
            : paid
            ? hi ? 'भुगतान मिल गया।' : 'Payment received.'
            : hi ? 'पंडित जी जल्द पुष्टि करेंगे।' : 'Pandit Ji will confirm shortly.'}
        </Text>
        <View style={[styles.card, styles.stretch]}>
          <Row label={hi ? 'बुकिंग आईडी' : 'Booking ID'} value={booking.bookingId} bold />
          <Row label={hi ? 'कब' : 'When'} value={`${formatDate(booking.date)}, ${formatTime(booking.startTime)}`} />
          <Row label={hi ? 'राशि' : 'Amount'} value={rupees(booking.amount)} />
        </View>
        {pendingPayment ? <Button title={hi ? 'अभी भुगतान करें' : 'Pay now'} onPress={retryPayment} loading={submitting} style={styles.stretch} /> : null}
        <Button
          title={hi ? 'मेरी बुकिंग' : 'View my bookings'}
          variant={pendingPayment ? 'outline' : 'primary'}
          onPress={() => {
            onClose();
            onViewBookings();
          }}
          style={styles.stretch}
        />
      </View>
    );
  };

  const stepIndex = STEPS.indexOf(step);
  const continueLabel = hi ? 'आगे बढ़ें' : 'Continue';
  const action =
    step === 'details'
      ? { label: continueLabel, onPress: nextFromDetails, disabled: !modeOptions.length }
      : step === 'slot'
      ? { label: continueLabel, onPress: nextFromSlot, disabled: !startTime }
      : step === 'sankalp'
      ? { label: hi ? 'जाँचें' : 'Review', onPress: nextFromSankalp, disabled: false }
      : {
          label: paymentMethod === 'ONLINE' && amount > 0 ? (hi ? 'भुगतान करें' : 'Pay and book') : hi ? 'बुक करें' : 'Confirm',
          onPress: submit,
          disabled: submitting,
        };
  const footerNote = startTime && date ? `${formatDate(date)}, ${formatTime(startTime)}` : packageName || title;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={goBack}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <SwipeBack onBack={goBack}>
        <ScreenHeader
          title={step === 'details' && !isPuja ? (hi ? 'परामर्श बुक करें' : 'Book consultation') : STEP_TITLES[step][hi ? 'hi' : 'en']}
          onBack={goBack}
        />
        {step !== 'done' ? (
          <StepProgress step={stepIndex + 1} total={STEPS.length} />
        ) : null}
        <View style={styles.flex}>
          <KeyboardAwareScrollView key={step} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {step === 'details' && renderDetails()}
            {step === 'slot' && renderSlot()}
            {step === 'sankalp' && renderSankalp()}
            {step === 'review' && renderReview()}
            {step === 'done' && renderDone()}
            <View style={styles.spacer} />
          </KeyboardAwareScrollView>
        </View>
        {step !== 'done' ? (
          <View style={styles.footer}>
            <View style={styles.footerInfo}>
              <Text style={styles.footerTotal}>{rupees(amount)}</Text>
              <Text style={styles.footerNote} numberOfLines={1}>{footerNote}</Text>
            </View>
            <TouchableOpacity
              style={[styles.flex, action.disabled && styles.disabled]}
              onPress={action.onPress}
              disabled={action.disabled}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityState={{ disabled: action.disabled, busy: submitting }}
            >
              <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.ctaText}>{action.label}</Text>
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

const Row: React.FC<{ label: string; value: string; bold?: boolean }> = ({ label, value, bold }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, bold && styles.rowBold]}>{label}</Text>
    <Text style={[styles.rowValue, bold && styles.rowBold]}>{value}</Text>
  </View>
);

const C = THEME.colors;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: C.primaryBg },
  body: { padding: 16 },
  spacer: { height: 16 },
  light: { color: '#FFFFFF' },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 4 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#EFE2D1' },
  segmentDone: { backgroundColor: '#FF7A45' },
  hero: { borderRadius: 28, padding: 20, overflow: 'hidden' },
  heroOm: { position: 'absolute', right: -6, top: -14, fontSize: 110, lineHeight: 165, color: 'rgba(255,255,255,0.18)' },
  heroTitle: { fontSize: 21, lineHeight: 31, fontFamily: FONT.heading, color: '#FFFFFF', maxWidth: '80%' },
  heroChip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 14 },
  heroChipText: { fontSize: 12.5, fontWeight: '800', color: '#C2410C' },
  heading: { fontSize: 18, lineHeight: 27, fontFamily: FONT.heading, color: C.heading, marginTop: 20, marginBottom: 10 },
  muted: { fontSize: 13, lineHeight: 18, color: C.mutedText },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 2, borderColor: '#F1E6D8', padding: 16, marginBottom: 10 },
  optionActive: { borderColor: '#FF7A45', backgroundColor: '#FFF3EA' },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#D9CBB8', alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: '#FF7A45', borderColor: '#FF7A45' },
  optionTitle: { fontSize: 15, fontWeight: '700', color: C.heading },
  price: { fontSize: 17, fontWeight: '800', color: C.heading },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tileDisabled: { opacity: 0.5 },
  tile: { flexGrow: 1, flexBasis: '30%', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 2, borderColor: '#F1E6D8', paddingVertical: 16, paddingHorizontal: 8 },
  tileIcon: { width: 50, height: 50, borderRadius: 18, backgroundColor: '#FFEBDD', alignItems: 'center', justifyContent: 'center' },
  tileIconActive: { backgroundColor: '#FF7A45' },
  tileText: { fontSize: 12.5, lineHeight: 17, fontWeight: '700', color: C.heading, textAlign: 'center' },
  modeHint: { fontSize: 12.5, lineHeight: 18, color: C.mutedText, textAlign: 'center', marginTop: 10 },
  loader: { marginVertical: 24 },
  dates: { gap: 8, paddingBottom: 16 },
  dateCell: { width: 66, borderRadius: 22, overflow: 'hidden' },
  dateFill: { alignItems: 'center', paddingVertical: 14 },
  dateDisabled: { opacity: 0.35 },
  dateWeek: { fontSize: 11.5, fontWeight: '600', color: C.mutedText },
  dateNum: { fontSize: 22, fontWeight: '800', color: C.heading, marginVertical: 2 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, marginBottom: 12 },
  formCard: { paddingBottom: 2 },
  cardTitle: { fontSize: 16, lineHeight: 24, fontFamily: FONT.heading, color: C.heading },
  gapBelow: { marginBottom: 12 },
  periodHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { width: '31%', height: 44, borderRadius: 22, backgroundColor: '#FFF3EA', alignItems: 'center', justifyContent: 'center' },
  slotActive: { backgroundColor: '#FF7A45' },
  slotTaken: { backgroundColor: '#F3EEE7' },
  slotText: { fontSize: 13, fontWeight: '800', color: C.heading },
  slotTakenText: { color: C.mutedText, textDecorationLine: 'line-through' },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 18, padding: 14, marginBottom: 12, gap: 10 },
  errorText: { fontSize: 13, color: '#991B1B' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: '#F8F1E8' },
  chipActive: { backgroundColor: '#FF7A45' },
  chipText: { fontSize: 13, fontWeight: '600', color: C.heading },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  split: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  rowLabel: { fontSize: 13.5, color: C.mutedText },
  rowValue: { flexShrink: 1, fontSize: 13.5, fontWeight: '700', color: C.heading, textAlign: 'right' },
  rowBold: { fontSize: 17, fontWeight: '800', color: C.heading },
  divider: { height: 1, backgroundColor: '#F3EBE0', marginVertical: 8 },
  done: { alignItems: 'center', paddingTop: 32, gap: 12 },
  doneIcon: { width: 104, height: 104, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: 20, lineHeight: 30, fontFamily: FONT.heading, color: C.heading, textAlign: 'center' },
  doneText: { fontSize: 14, lineHeight: 20, color: C.mutedText, textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 12 },
  footerInfo: { maxWidth: '42%' },
  footerTotal: { fontSize: 22, fontWeight: '800', color: C.heading },
  footerNote: { fontSize: 11.5, color: C.mutedText },
  disabled: { opacity: 0.45 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54, borderRadius: 27 },
  ctaText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
});
