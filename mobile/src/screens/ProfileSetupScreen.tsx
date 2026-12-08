import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Check, MapPin, Sun, UserRound } from 'lucide-react-native';
import { Text } from '../components/ui/Typography';
import { ScreenHeader } from '../components/common/AppHeader';
import { Avatar } from '../components/common/Avatar';
import { SwipeBack } from '../components/common/SwipeBack';
import { Button, DateField, Field } from '../components/ui';
import { KeyboardAwareScrollView } from '../components/ui/KeyboardAwareScrollView';
import { THEME } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAvatarPicker } from '../hooks/useAvatarPicker';
import type { Gender } from '../types/api';
import { isValidEmail, isValidPhone, isValidPin, localPhone } from '../utils/format';
import { RASHIS } from '../data/rashis';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman & Nicobar', 'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu', 'Lakshadweep',
];

const GOTRAS = ['कश्यप', 'भारद्वाज', 'वशिष्ठ', 'गर्ग', 'गौतम', 'शांडिल्य', 'पराशर', 'कौशिक'];


interface Props {
  mode: 'setup' | 'edit';
  onDone?: () => void;
}

type Errors = Partial<Record<string, string>>;

const Section: React.FC<{
  title: string;
  icon: typeof Sun;
  colors: [string, string];
  children: React.ReactNode;
}> = ({ title, icon: Icon, colors, children }) => (
  <View style={styles.section}>
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.sectionHead}>
      <View style={styles.sectionIcon}>
        <Icon size={20} color={colors[1]} strokeWidth={2.4} />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </LinearGradient>
    <View style={styles.sectionBody}>{children}</View>
  </View>
);

export const ProfileSetupScreen: React.FC<Props> = ({ mode, onDone }) => {
  const { user, updateProfile, logout } = useAuth();
  const { busy: avatarBusy, openMenu } = useAvatarPicker();
  const hi = useLanguage().language === 'hi';
  const phoneLocked = user?.authProvider === 'phone';
  const emailLocked = user?.authProvider === 'email' || user?.authProvider === 'google';

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: localPhone(user?.phone || ''),
    email: user?.email || '',
    gender: (user?.gender || null) as Gender | null,
    dateOfBirth: user?.dateOfBirth || '',
    timeOfBirth: user?.timeOfBirth || '',
    placeOfBirth: user?.placeOfBirth || '',
    gotra: user?.gotra || '',
    rashi: user?.rashi || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    pinCode: user?.pinCode || '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [stateQuery, setStateQuery] = useState('');

  const set = (key: keyof typeof form) => (value: string | null) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const stateMatches = useMemo(() => {
    const q = stateQuery.trim().toLowerCase();
    if (!q) return [];
    return INDIAN_STATES.filter((s) => s.toLowerCase().includes(q)).slice(0, 5);
  }, [stateQuery]);

  const rashiOptions =
    form.rashi && !RASHIS.some((r) => r.value === form.rashi) ? [{ value: form.rashi, en: form.rashi }, ...RASHIS] : RASHIS;

  const genders: { value: Gender; label: string }[] = [
    { value: 'MALE', label: hi ? 'पुरुष' : 'Male' },
    { value: 'FEMALE', label: hi ? 'महिला' : 'Female' },
    { value: 'OTHER', label: hi ? 'अन्य' : 'Other' },
  ];

  const validate = () => {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = hi ? 'पूरा नाम लिखें' : 'Enter your full name';
    if (!isValidPhone(form.phone)) next.phone = hi ? '10 अंकों का मोबाइल नंबर दें' : 'Enter a 10 digit mobile number';
    if (form.email && !isValidEmail(form.email)) next.email = hi ? 'सही ईमेल दें' : 'Enter a valid email';
    if (!form.gender) next.gender = hi ? 'लिंग चुनें' : 'Select gender';
    if (!form.dateOfBirth) next.dateOfBirth = hi ? 'जन्म तिथि चुनें' : 'Select date of birth';
    if (form.address.trim().length < 5) next.address = hi ? 'पूरा पता लिखें' : 'Enter your full address';
    if (form.city.trim().length < 2) next.city = hi ? 'शहर लिखें' : 'Enter city';
    if (form.state.trim().length < 2) next.state = hi ? 'राज्य लिखें' : 'Enter state';
    if (!isValidPin(form.pinCode)) next.pinCode = hi ? '6 अंकों का पिन कोड' : '6 digit PIN code';
    setErrors(next);
    const first = Object.values(next)[0];
    if (first) Alert.alert(hi ? 'जानकारी अधूरी है' : 'Missing details', first);
    return !first;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        ...(phoneLocked ? {} : { phone: form.phone }),
        ...(emailLocked ? {} : { email: form.email.trim() }),
        gender: form.gender as Gender,
        dateOfBirth: form.dateOfBirth,
        timeOfBirth: form.timeOfBirth,
        placeOfBirth: form.placeOfBirth.trim(),
        gotra: form.gotra.trim(),
        rashi: form.rashi.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
      });
      onDone?.();
    } catch (e) {
      Alert.alert(hi ? 'त्रुटि' : 'Could not save', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <>
      <ScreenHeader title={hi ? 'प्रोफ़ाइल बदलें' : 'Edit profile'} onBack={mode === 'edit' ? onDone : undefined} />

      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={openMenu} activeOpacity={0.85} style={styles.photo} accessibilityRole="button" accessibilityLabel="Change photo">
          <LinearGradient colors={['#FFB347', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.photoRing}>
            <View style={styles.photoGap}>
              <Avatar uri={user?.avatarUrl} name={form.name || user?.name} size={92} />
            </View>
          </LinearGradient>
          <View style={styles.camera}>
            {avatarBusy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Camera size={16} color="#FFFFFF" />}
          </View>
        </TouchableOpacity>

        <Section title={hi ? 'व्यक्तिगत' : 'Personal'} icon={UserRound} colors={['#FF9F43', '#F76B1C']}>
          <Field label={hi ? 'पूरा नाम' : 'Full name'} required value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
          <Field
            label={hi ? 'मोबाइल नंबर' : 'Mobile number'}
            required
            prefix="+91"
            value={form.phone}
            onChangeText={(v) => set('phone')(v.replace(/\D/g, '').slice(0, 10))}
            editable={!phoneLocked}
            keyboardType="phone-pad"
            maxLength={10}
            error={errors.phone}
          />
          <Field
            label={hi ? 'ईमेल' : 'Email'}
            value={form.email}
            onChangeText={set('email')}
            editable={!emailLocked}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />

          <Text style={styles.label}>{hi ? 'लिंग' : 'Gender'}</Text>
          <View style={styles.segment}>
            {genders.map((g) => {
              const active = form.gender === g.value;
              return (
                <TouchableOpacity
                  key={g.value}
                  style={[styles.segmentItem, active && styles.segmentActive]}
                  onPress={() => set('gender')(g.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.segmentText, active && styles.onText]}>{g.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {errors.gender ? <Text style={styles.error}>{errors.gender}</Text> : null}
        </Section>

        <Section title={hi ? 'संकल्प विवरण' : 'Sankalp details'} icon={Sun} colors={['#FF7A93', '#E8416B']}>
          <View style={styles.split}>
            <View style={styles.flex}>
              <DateField
                label={hi ? 'जन्म तिथि' : 'Birth date'}
                required
                value={form.dateOfBirth}
                onChange={set('dateOfBirth')}
                error={errors.dateOfBirth}
                maximumDate={new Date()}
                minimumDate={new Date(1920, 0, 1)}
                placeholder={hi ? 'चुनें' : 'Select'}
              />
            </View>
            <View style={styles.flex}>
              <DateField label={hi ? 'जन्म समय' : 'Birth time'} mode="time" value={form.timeOfBirth} onChange={set('timeOfBirth')} placeholder={hi ? 'चुनें' : 'Select'} />
            </View>
          </View>

          <Field label={hi ? 'जन्म स्थान' : 'Place of birth'} value={form.placeOfBirth} onChangeText={set('placeOfBirth')} placeholder={hi ? 'शहर, राज्य' : 'City, state'} />

          <Field label={hi ? 'गोत्र' : 'Gotra'} value={form.gotra} onChangeText={set('gotra')} />
          <View style={styles.chips}>
            {GOTRAS.map((g) => {
              const active = form.gotra === g;
              return (
                <TouchableOpacity key={g} onPress={() => set('gotra')(active ? '' : g)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
                  <Text style={[styles.chipText, active && styles.onText]}>{g}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>{hi ? 'राशि' : 'Rashi'}</Text>
          <View style={styles.rashis}>
            {rashiOptions.map((r) => {
              const active = form.rashi === r.value;
              return (
                <TouchableOpacity
                  key={r.value}
                  onPress={() => set('rashi')(active ? '' : r.value)}
                  style={[styles.rashi, active && styles.rashiActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.rashiName, active && styles.onText]} numberOfLines={1}>{r.value}</Text>
                  {!hi && r.en !== r.value ? <Text style={[styles.rashiHint, active && styles.onText]} numberOfLines={1}>{r.en}</Text> : null}
                  {active ? (
                    <View style={styles.rashiCheck}>
                      <Check size={11} color="#E8416B" strokeWidth={3.5} />
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        <Section title={hi ? 'पता' : 'Address'} icon={MapPin} colors={['#34C796', '#12936B']}>
          <Field
            label={hi ? 'पूरा पता' : 'Full address'}
            required
            value={form.address}
            onChangeText={set('address')}
            error={errors.address}
            multiline
            style={styles.multiline}
          />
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
          <Field
            label={hi ? 'राज्य' : 'State'}
            required
            value={form.state}
            onChangeText={(v) => {
              set('state')(v);
              setStateQuery(v);
            }}
            error={errors.state}
          />
          {stateMatches.length && !INDIAN_STATES.includes(form.state) ? (
            <View style={styles.chips}>
              {stateMatches.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.chip}
                  onPress={() => {
                    set('state')(s);
                    setStateQuery('');
                  }}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </Section>

        {mode === 'setup' ? <Button title={hi ? 'लॉगआउट' : 'Logout'} variant="ghost" onPress={logout} /> : null}
        <Text style={styles.managed}>Managed by Urbexon Software Solutions LLP</Text>
      </KeyboardAwareScrollView>

      <View style={styles.footer}>
        <TouchableOpacity onPress={save} disabled={saving} activeOpacity={0.88} style={styles.save} accessibilityRole="button">
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveFill}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{hi ? 'सहेजें' : 'Save changes'}</Text>}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
      {mode === 'edit' && onDone ? <SwipeBack onBack={onDone}>{content}</SwipeBack> : content}
    </SafeAreaView>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FAF7F2' },
  scroll: { paddingHorizontal: 16, paddingBottom: 24 },
  photo: { alignSelf: 'center', marginTop: 6, marginBottom: 16 },
  photoRing: { padding: 3, borderRadius: 60 },
  photoGap: { padding: 3, borderRadius: 56, backgroundColor: '#FAF7F2' },
  camera: { position: 'absolute', right: 0, bottom: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: '#F4693A', borderWidth: 3, borderColor: '#FAF7F2', alignItems: 'center', justifyContent: 'center' },
  section: { backgroundColor: '#FFFFFF', borderRadius: 26, overflow: 'hidden', marginBottom: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  sectionIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  sectionBody: { padding: 16, paddingBottom: 4 },
  label: { fontSize: 13, fontWeight: '700', color: C.heading, marginBottom: 6 },
  error: { fontSize: 12, color: '#DC2626', marginTop: -8, marginBottom: 12 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 20, backgroundColor: '#FFF1E6', marginBottom: 14 },
  segmentItem: { flex: 1, height: 42, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: '#F4693A' },
  segmentText: { fontSize: 13.5, fontWeight: '700', color: C.mutedText },
  onText: { color: '#FFFFFF' },
  split: { flexDirection: 'row', gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -4, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFF1E6' },
  chipActive: { backgroundColor: '#F4693A' },
  chipText: { fontSize: 13, fontWeight: '700', color: '#8A4A1C' },
  rashis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 14 },
  rashi: { width: '31.8%', minHeight: 56, borderRadius: 18, backgroundColor: '#FFF0F3', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  rashiActive: { backgroundColor: '#E8416B' },
  rashiName: { fontSize: 15, fontWeight: '700', color: '#9F1D45' },
  rashiHint: { fontSize: 11, color: '#B4687D' },
  rashiCheck: { position: 'absolute', right: 6, top: 6, width: 17, height: 17, borderRadius: 9, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  managed: { textAlign: 'center', fontSize: 10.5, color: '#9E9185', marginTop: 6 },
  footer: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 12 },
  save: { borderRadius: 28, overflow: 'hidden' },
  saveFill: { height: 56, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
});
