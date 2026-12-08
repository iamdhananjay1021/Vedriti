import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAwareScrollView } from '../components/ui/KeyboardAwareScrollView';
import { ActivityIndicator, Alert, BackHandler, Image, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { Text } from '../components/ui/Typography';
import { ArrowRight, Check, ChevronRight, ClipboardList, Compass, Gem, HeartHandshake, MessageCircle, MessageCircleQuestion, MessagesSquare, Phone, ShieldAlert, UserRound } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppBackground } from '../components/common/AppBackground';
import { AppHeader, ScreenHeader } from '../components/common/AppHeader';
import { KundliChartArt } from '../components/kundli/KundliChartArt';
import { useContact } from '../hooks/useContact';
import { usePanditChat } from '../context/PanditChatContext';
import { Button, Chips, DateField, Field } from '../components/ui';
import { THEME } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { useLanguage } from '../context/LanguageContext';
import { useArt } from '../constants/artwork';
import { api } from '../services/api';
import { openPayment } from '../services/payment';
import type { Gender, KundliPerson, KundliRequest, KundliType } from '../types/api';
import { isValidPhone, localPhone, rupees } from '../utils/format';
import { StepProgress } from '../components/common/StepProgress';
import { SwipeBack } from '../components/common/SwipeBack';

interface KundliScreenProps {
  onViewRequests: () => void;
  onNotificationPress?: () => void;
  onNavigateStore?: () => void;
}

const TYPES: { type: KundliType; icon: typeof Compass; en: string; hi: string; enHint: string; hiHint: string }[] = [
  { type: 'JANAM_KUNDLI', icon: Compass, en: 'Janam Kundli', hi: 'जन्म कुंडली', enHint: 'Lagna, rashi, planets and remedies', hiHint: 'लग्न, राशि, ग्रह स्थिति व उपाय' },
  { type: 'GUNA_MILAN', icon: HeartHandshake, en: 'Guna Milan', hi: 'गुण मिलान', enHint: '36 gunas, nadi dosha and marriage guidance', hiHint: '36 गुण, नाड़ी दोष व वैवाहिक मार्गदर्शन' },
  { type: 'DOSHA_NIVARAN', icon: ShieldAlert, en: 'Dosha Nivaran', hi: 'दोष निवारण', enHint: 'Mangal, Kaal Sarp, Pitru dosha and Sade Sati', hiHint: 'मंगल, कालसर्प, पितृ दोष व साढ़ेसाती' },
  { type: 'GENERAL_QUERY', icon: MessageCircleQuestion, en: 'Ask a question', hi: 'प्रश्न पूछें', enHint: 'Career, business, health or property', hiHint: 'करियर, व्यापार, स्वास्थ्य या संपत्ति' },
];

const DOSHAS = [
  { value: 'मंगल दोष', en: 'Mangal dosha' },
  { value: 'कालसर्प दोष', en: 'Kaal Sarp dosha' },
  { value: 'पितृ दोष', en: 'Pitru dosha' },
  { value: 'शनि साढ़े साती', en: 'Shani Sade Sati' },
  { value: 'ग्रह पीड़ा / अन्य', en: 'Other' },
];

const emptyPerson = (): KundliPerson => ({
  fullName: '',
  gender: 'MALE',
  dateOfBirth: '',
  timeOfBirth: '',
  timeUnknown: false,
  placeOfBirth: '',
});

type Errors = Record<string, string>;

const PersonForm: React.FC<{
  title: string;
  value: KundliPerson;
  onChange: (p: KundliPerson) => void;
  errors: Errors;
  prefix: string;
}> = ({ title, value, onChange, errors, prefix }) => {
  const hi = useLanguage().language === 'hi';
  const set = <K extends keyof KundliPerson>(key: K) => (v: KundliPerson[K]) => onChange({ ...value, [key]: v });
  const genders: { value: Gender; label: string }[] = [
    { value: 'MALE', label: hi ? 'पुरुष' : 'Male' },
    { value: 'FEMALE', label: hi ? 'महिला' : 'Female' },
    { value: 'OTHER', label: hi ? 'अन्य' : 'Other' },
  ];
  const bride = prefix === 'partner';

  return (
    <View style={styles.person}>
      <LinearGradient colors={bride ? ['#FF7A93', '#E8416B'] : ['#FF9F43', '#F76B1C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.personHead}>
        <View style={styles.personIcon}>
          <UserRound size={20} color={bride ? '#E8416B' : '#F76B1C'} strokeWidth={2.4} />
        </View>
        <Text style={styles.personTitle}>{title}</Text>
      </LinearGradient>

      <View style={styles.personBody}>
        <Field label={hi ? 'पूरा नाम' : 'Full name'} required value={value.fullName} onChangeText={set('fullName')} error={errors[`${prefix}.fullName`]} />

        <Text style={styles.label}>{hi ? 'लिंग' : 'Gender'}</Text>
        <View style={styles.genders}>
          {genders.map((g) => {
            const active = value.gender === g.value;
            return (
              <TouchableOpacity
                key={g.value}
                style={[styles.gender, active && styles.genderActive]}
                onPress={() => set('gender')(g.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.genderText, active && styles.genderTextActive]}>{g.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.split}>
          <View style={styles.flex}>
            <DateField
              label={hi ? 'जन्म तिथि' : 'Birth date'}
              required
              value={value.dateOfBirth}
              onChange={set('dateOfBirth')}
              error={errors[`${prefix}.dateOfBirth`]}
              maximumDate={new Date()}
              minimumDate={new Date(1920, 0, 1)}
              placeholder={hi ? 'चुनें' : 'Select'}
            />
          </View>
          {!value.timeUnknown ? (
            <View style={styles.flex}>
              <DateField
                label={hi ? 'जन्म समय' : 'Birth time'}
                required
                mode="time"
                value={value.timeOfBirth}
                onChange={set('timeOfBirth')}
                error={errors[`${prefix}.timeOfBirth`]}
                placeholder={hi ? 'चुनें' : 'Select'}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{hi ? 'जन्म समय पता नहीं' : "I don't know the birth time"}</Text>
          <Switch
            value={value.timeUnknown}
            onValueChange={(v) => onChange({ ...value, timeUnknown: v, timeOfBirth: v ? '' : value.timeOfBirth })}
            trackColor={{ true: '#F4693A', false: '#E2D8CC' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <Field
          label={hi ? 'जन्म स्थान' : 'Place of birth'}
          required
          value={value.placeOfBirth}
          onChangeText={set('placeOfBirth')}
          placeholder={hi ? 'शहर, राज्य' : 'City, state'}
          error={errors[`${prefix}.placeOfBirth`]}
        />
      </View>
    </View>
  );
};

export const KundliScreen: React.FC<KundliScreenProps> = ({ onViewRequests, onNotificationPress, onNavigateStore }) => {
  const { user } = useAuth();
  const { settings } = useAppData();
  const hi = useLanguage().language === 'hi';
  const art = useArt();
  const [type, setType] = useState<KundliType>('JANAM_KUNDLI');
  const [primary, setPrimary] = useState<KundliPerson>(emptyPerson());
  const [partner, setPartner] = useState<KundliPerson>({ ...emptyPerson(), gender: 'FEMALE' });
  const [doshas, setDoshas] = useState<string[]>([]);
  const [questions, setQuestions] = useState('');
  const [language, setLanguage] = useState<'HINDI' | 'ENGLISH'>('HINDI');
  const [phone, setPhone] = useState(localPhone(user?.phone || ''));
  const [picked, setPaymentMethod] = useState<'ONLINE' | 'PAY_LATER'>('ONLINE');
  const online = settings?.onlinePayment !== false;
  const paymentMethod = online ? picked : 'PAY_LATER';
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<KundliRequest | null>(null);
  const [paid, setPaid] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const contact = useContact();
  const { openChat } = usePanditChat();

  const fee = settings?.kundliFees?.[type] ?? 0;
  const selectedType = TYPES.find((x) => x.type === type) ?? TYPES[0];
  const panditName = settings?.panditName || (hi ? 'पंडित जी' : 'Pandit Ji');
  const canUseMine = Boolean(user?.dateOfBirth && user?.placeOfBirth);

  const fillMine = () => {
    if (!user) return;
    setPrimary({
      fullName: user.name,
      gender: (user.gender || 'MALE') as Gender,
      dateOfBirth: user.dateOfBirth,
      timeOfBirth: user.timeOfBirth,
      timeUnknown: !user.timeOfBirth,
      placeOfBirth: user.placeOfBirth,
    });
  };

  const validatePerson = (p: KundliPerson, prefix: string, next: Errors) => {
    if (p.fullName.trim().length < 2) next[`${prefix}.fullName`] = hi ? 'पूरा नाम दर्ज करें' : 'Enter the full name';
    if (!p.dateOfBirth) next[`${prefix}.dateOfBirth`] = hi ? 'जन्म तिथि चुनें' : 'Select the date of birth';
    if (!p.timeUnknown && !p.timeOfBirth) next[`${prefix}.timeOfBirth`] = hi ? 'जन्म समय चुनें' : 'Select the birth time';
    if (p.placeOfBirth.trim().length < 2) next[`${prefix}.placeOfBirth`] = hi ? 'जन्म स्थान दर्ज करें' : 'Enter the place of birth';
  };

  const fullQuestions = useMemo(() => {
    const parts = [];
    if (type === 'DOSHA_NIVARAN' && doshas.length) parts.push(`दोष: ${doshas.join(', ')}`);
    if (questions.trim()) parts.push(questions.trim());
    return parts.join('\n');
  }, [type, doshas, questions]);

  const submit = async () => {
    const next: Errors = {};
    validatePerson(primary, 'primary', next);
    if (type === 'GUNA_MILAN') validatePerson(partner, 'partner', next);
    if (type === 'GENERAL_QUERY' && questions.trim().length < 5) {
      next.questions = hi ? 'अपना प्रश्न लिखें' : 'Write your question';
    }
    if (!isValidPhone(phone)) next.phone = hi ? '10 अंकों का मोबाइल नंबर दर्ज करें' : 'Enter a valid 10-digit mobile number';
    setErrors(next);
    if (Object.keys(next).length) {
      Alert.alert(hi ? 'विवरण अधूरा है' : 'Details missing', hi ? 'लाल रंग वाले फ़ील्ड भरें।' : 'Fill the fields marked in red.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.submitKundli({
        type,
        primaryPerson: {
          ...primary,
          fullName: primary.fullName.trim(),
          placeOfBirth: primary.placeOfBirth.trim(),
        },
        partnerPerson:
          type === 'GUNA_MILAN'
            ? {
                ...partner,
                fullName: partner.fullName.trim(),
                placeOfBirth: partner.placeOfBirth.trim(),
              }
            : undefined,
        questions: fullQuestions,
        contactPhone: phone,
        preferredLanguage: language,
        paymentMethod: fee > 0 ? paymentMethod : 'PAY_LATER',
      });
      setSubmitted(created);
      setPaid(created.paymentStatus === 'PAID');
      if (created.paymentMethod === 'ONLINE' && created.paymentUrl) {
        setPaid(await openPayment(created.paymentUrl, 'kundli', created.requestId));
      }
    } catch (e: any) {
      Alert.alert(hi ? 'अनुरोध नहीं भेजा जा सका' : 'Could not send the request', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSubmitted(null);
    setPrimary(emptyPerson());
    setPartner({ ...emptyPerson(), gender: 'FEMALE' });
    setQuestions('');
    setDoshas([]);
    setErrors({});
    setStep(0);
  };

  const open = (next: KundliType) => {
    setType(next);
    setErrors({});
    setStep(1);
  };

  const goBack = () => {
    if (submitted) reset();
    else setStep((current) => (current === 2 ? 1 : 0));
  };

  const goNext = () => {
    const next: Errors = {};
    validatePerson(primary, 'primary', next);
    if (type === 'GUNA_MILAN') validatePerson(partner, 'partner', next);
    setErrors(next);
    if (Object.keys(next).length) {
      Alert.alert(hi ? 'विवरण अधूरा है' : 'Details missing', hi ? 'लाल रंग वाले फ़ील्ड भरें।' : 'Fill the fields marked in red.');
      return;
    }
    setStep(2);
  };

  useEffect(() => {
    if (!step && !submitted) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  });

  const payPending = async () => {
    if (!submitted) return;
    setSubmitting(true);
    try {
      const url = submitted.paymentUrl || (await api.payNow('kundli', submitted.requestId)).paymentUrl;
      setPaid(await openPayment(url, 'kundli', submitted.requestId));
    } catch (e: any) {
      Alert.alert(hi ? 'भुगतान' : 'Payment', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const unpaid = submitted?.paymentMethod === 'ONLINE' && !paid;
  const priceLabel = (value?: number) => (value === undefined ? '' : value ? rupees(value) : hi ? 'निःशुल्क' : 'Free');
  const experience = settings?.experienceYears
    ? hi ? `${settings.experienceYears}+ वर्ष अनुभव` : `${settings.experienceYears}+ years experience`
    : '';
  const howItWorks = hi ? ['सेवा चुनें', 'जन्म विवरण दें', 'उत्तर पाएँ'] : ['Pick a service', 'Share birth details', 'Get your reply'];

  if (submitted) {
    return (
      <AppBackground variant="golden">
        <ScreenHeader title={hi ? 'कुंडली' : 'Kundli'} onBack={goBack} />
        <View style={styles.successWrap}>
          <View style={styles.success}>
            <View style={styles.successIcon}>
              <Check size={34} color="#FFFFFF" strokeWidth={3} />
            </View>
            <Text style={styles.successTitle}>{hi ? 'अनुरोध मिल गया' : 'Request received'}</Text>
            <Text style={styles.successId}>#{submitted.requestId}</Text>
            <Text style={styles.successText}>
              {unpaid
                ? hi ? 'अध्ययन शुरू करने के लिए भुगतान पूरा करें।' : 'Complete the payment to start the review.'
                : hi ? 'पंडित जी का उत्तर ऐप में मिलेगा।' : "Pandit Ji's reply will appear in the app."}
            </Text>
            {unpaid ? (
              <Button title={`${hi ? 'भुगतान करें' : 'Pay'} • ${rupees(submitted.amount)}`} onPress={payPending} loading={submitting} style={styles.full} />
            ) : null}
            <Button title={hi ? 'मेरे अनुरोध' : 'My requests'} variant="outline" onPress={onViewRequests} style={styles.full} />
            <Button title={hi ? 'नया अनुरोध' : 'New request'} variant="ghost" onPress={reset} style={styles.full} />
          </View>
        </View>
      </AppBackground>
    );
  }

  if (!step) {
    return (
      <AppBackground variant="golden">
        <AppHeader title={hi ? 'कुंडली' : 'Kundli'} onNotificationPress={onNotificationPress} />
        <KeyboardAwareScrollView key="home" style={styles.flex} contentContainerStyle={styles.content}>
          <LinearGradient colors={['#FFA23A', '#F76B3C', '#EE4F6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.heroArt}>
              <KundliChartArt size={150} color="rgba(255,205,130,0.55)" />
            </View>
            <Text style={styles.heroTitle}>{hi ? 'अपनी कुंडली\nदिखाएँ' : 'Get your\nkundli read'}</Text>
            <TouchableOpacity style={styles.heroButton} onPress={() => open('JANAM_KUNDLI')} activeOpacity={0.88} accessibilityRole="button">
              <Text style={styles.heroButtonText}>{hi ? 'शुरू करें' : 'Start now'}</Text>
              <ArrowRight size={18} color="#C2410C" strokeWidth={2.6} />
            </TouchableOpacity>
          </LinearGradient>

          <View style={styles.pandit}>
            <View style={styles.avatar}>
              <Text style={styles.om}>ॐ</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.panditName} numberOfLines={1}>{panditName}</Text>
              {experience ? <Text style={styles.panditMeta}>{experience}</Text> : settings?.panditTitle ? <Text style={styles.panditMeta} numberOfLines={1}>{settings.panditTitle}</Text> : null}
            </View>
            <TouchableOpacity style={[styles.contact, styles.liveChat]} onPress={openChat} accessibilityRole="button" accessibilityLabel="Live chat">
              <MessagesSquare size={19} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.contact} onPress={contact.call} accessibilityRole="button" accessibilityLabel="Call">
              <Phone size={19} color={THEME.colors.deepTerracotta} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.contact, styles.whatsApp]}
              onPress={() => contact.chat('Pranam Pandit Ji, I have a question about my kundli.')}
              accessibilityRole="button"
              accessibilityLabel="WhatsApp"
            >
              <MessageCircle size={19} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.heading}>{hi ? 'सेवाएँ' : 'Services'}</Text>
          {TYPES.map((item) => {
            return (
              <TouchableOpacity key={item.type} style={styles.service} onPress={() => open(item.type)} activeOpacity={0.9} accessibilityRole="button">
                <View style={styles.serviceIcon}>
                  <Image source={art(`kundli.${item.type.toLowerCase().replace(/_/g, '-')}`)} style={styles.serviceImage} resizeMode="cover" />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.serviceTitle}>{hi ? item.hi : item.en}</Text>
                  <Text style={styles.serviceHint} numberOfLines={2}>{hi ? item.hiHint : item.enHint}</Text>
                  <View style={styles.serviceFooter}>
                    <Text style={styles.servicePrice}>{priceLabel(settings?.kundliFees?.[item.type])}</Text>
                    <View style={styles.select}>
                      <Text style={styles.selectText}>{hi ? 'चुनें' : 'Select'}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}

          <Text style={styles.heading}>{hi ? 'कैसे होगा' : 'How it works'}</Text>
          <View style={styles.how}>
            {howItWorks.map((label, index) => (
              <View key={label} style={styles.howItem}>
                <View style={styles.howNumber}>
                  <Text style={styles.howNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.howText}>{label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.links}>
            <TouchableOpacity style={styles.link} onPress={onViewRequests} accessibilityRole="button">
              <ClipboardList size={20} color={THEME.colors.deepTerracotta} />
              <Text style={styles.linkText}>{hi ? 'मेरे अनुरोध' : 'My requests'}</Text>
              <ChevronRight size={20} color={THEME.colors.mutedText} />
            </TouchableOpacity>
            {onNavigateStore ? (
              <TouchableOpacity style={[styles.link, styles.linkBorder]} onPress={onNavigateStore} accessibilityRole="button">
                <Gem size={20} color={THEME.colors.deepTerracotta} />
                <Text style={styles.linkText}>{hi ? 'रत्न व रुद्राक्ष' : 'Gemstones and rudraksha'}</Text>
                <ChevronRight size={20} color={THEME.colors.mutedText} />
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.spacer} />
        </KeyboardAwareScrollView>
      </AppBackground>
    );
  }

  return (
    <AppBackground variant="golden">
      <SwipeBack onBack={goBack} enter>
      <ScreenHeader title={hi ? selectedType.hi : selectedType.en} onBack={goBack} />
      <StepProgress step={step} total={2} />
      <KeyboardAwareScrollView key={`step${step}`} style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 1 ? (
          <>
            {canUseMine ? (
              <TouchableOpacity onPress={fillMine} style={styles.fillMine} activeOpacity={0.85} accessibilityRole="button">
                <UserRound size={18} color={THEME.colors.deepTerracotta} />
                <Text style={styles.fillMineText}>{hi ? 'मेरी प्रोफ़ाइल से भरें' : 'Fill from my profile'}</Text>
              </TouchableOpacity>
            ) : null}
            <PersonForm
              title={type === 'GUNA_MILAN' ? (hi ? 'वर' : 'Groom') : hi ? 'आपका जन्म विवरण' : 'Your birth details'}
              value={primary}
              onChange={setPrimary}
              errors={errors}
              prefix="primary"
            />
            {type === 'GUNA_MILAN' ? (
              <PersonForm title={hi ? 'वधू' : 'Bride'} value={partner} onChange={setPartner} errors={errors} prefix="partner" />
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.heading}>{hi ? 'प्रश्न व संपर्क' : 'Question and contact'}</Text>
            <View style={styles.card}>
              {type === 'DOSHA_NIVARAN' ? (
                <View style={styles.doshas}>
                  {DOSHAS.map((d) => {
                    const active = doshas.includes(d.value);
                    return (
                      <TouchableOpacity
                        key={d.value}
                        onPress={() => setDoshas((prev) => (active ? prev.filter((x) => x !== d.value) : [...prev, d.value]))}
                        style={[styles.dosha, active && styles.doshaActive]}
                        activeOpacity={0.8}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                      >
                        <Text style={[styles.doshaText, active && styles.light]}>{hi ? d.value : d.en}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}
              <Field
                label={type === 'GENERAL_QUERY' ? (hi ? 'आपका प्रश्न' : 'Your question') : hi ? 'प्रश्न (वैकल्पिक)' : 'Question (optional)'}
                required={type === 'GENERAL_QUERY'}
                value={questions}
                onChangeText={setQuestions}
                multiline
                maxLength={1800}
                style={styles.multiline}
                error={errors.questions}
              />
              <Field
                label={hi ? 'मोबाइल नंबर' : 'Mobile number'}
                required
                prefix="+91"
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                keyboardType="phone-pad"
                maxLength={10}
                error={errors.phone}
              />
              <Chips
                label={hi ? 'उत्तर की भाषा' : 'Reply language'}
                value={language}
                onChange={setLanguage}
                options={[
                  { value: 'HINDI', label: 'हिंदी' },
                  { value: 'ENGLISH', label: 'English' },
                ]}
              />
              {fee > 0 && (settings?.allowPayLater || !online) ? (
                <Chips
                  label={hi ? 'भुगतान' : 'Payment'}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  options={[
                    { value: 'ONLINE', label: online ? (hi ? 'अभी ऑनलाइन' : 'Pay online now') : hi ? 'ऑनलाइन • जल्द' : 'Online • Coming soon', disabled: !online },
                    { value: 'PAY_LATER', label: hi ? 'बाद में' : 'Pay later' },
                  ]}
                />
              ) : null}
            </View>
          </>
        )}
        <View style={styles.spacer} />
      </KeyboardAwareScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.primary, submitting && styles.disabled]}
          onPress={step === 1 ? goNext : submit}
          disabled={submitting}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityState={{ busy: submitting }}
        >
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryFill}>
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.primaryText}>
                {step === 1 ? (hi ? 'आगे बढ़ें' : 'Continue') : hi ? 'भेजें' : 'Send request'}
              </Text>
              <View style={styles.primaryPrice}>
                <Text style={styles.primaryPriceText}>{priceLabel(settings?.kundliFees?.[type])}</Text>
              </View>
              <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.6} />
            </>
          )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
      </SwipeBack>
    </AppBackground>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16 },
  spacer: { height: 24 },
  light: { color: '#FFFFFF' },
  hero: { borderRadius: 28, padding: 22, minHeight: 190, justifyContent: 'space-between', overflow: 'hidden', marginTop: 4 },
  heroArt: { position: 'absolute', right: -14, top: 20 },
  heroTitle: { fontSize: 28, lineHeight: 36, fontWeight: '800', color: '#FFFFFF', maxWidth: '68%' },
  heroButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, paddingHorizontal: 22, borderRadius: 23, backgroundColor: '#FFE7C2', marginTop: 18 },
  heroButtonText: { fontSize: 14.5, fontWeight: '800', color: '#C2410C' },
  pandit: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 12, marginTop: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FDEBDD', borderWidth: 2, borderColor: '#F3C58F', alignItems: 'center', justifyContent: 'center' },
  om: { fontSize: 25, lineHeight: 34, color: THEME.colors.deepTerracotta },
  panditName: { fontSize: 15.5, fontWeight: '800', color: THEME.colors.heading },
  panditMeta: { fontSize: 12, color: THEME.colors.mutedText, marginTop: 2 },
  contact: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FDEBDD', alignItems: 'center', justifyContent: 'center' },
  whatsApp: { backgroundColor: '#1FA855' },
  liveChat: { backgroundColor: '#F4693A' },
  heading: { fontSize: 19, fontWeight: '800', color: THEME.colors.heading, marginTop: 22, marginBottom: 12 },
  service: { flexDirection: 'row', gap: 14, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 12, marginBottom: 10 },
  serviceIcon: { width: 104, minHeight: 112, borderRadius: 20, overflow: 'hidden', backgroundColor: '#FFF1E6' },
  serviceImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  serviceTitle: { fontSize: 16, fontWeight: '800', color: THEME.colors.heading },
  serviceHint: { fontSize: 12.5, lineHeight: 18, color: THEME.colors.mutedText, marginTop: 2 },
  serviceFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  servicePrice: { fontSize: 18, fontWeight: '800', color: THEME.colors.heading },
  select: { height: 34, paddingHorizontal: 20, borderRadius: 17, borderWidth: 1.5, borderColor: THEME.colors.primarySaffron, alignItems: 'center', justifyContent: 'center' },
  selectText: { fontSize: 13, fontWeight: '800', color: THEME.colors.primarySaffron },
  how: { flexDirection: 'row', backgroundColor: '#FFF3E8', borderRadius: 22, paddingVertical: 18, paddingHorizontal: 8 },
  howItem: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  howNumber: { width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.colors.primarySaffron, alignItems: 'center', justifyContent: 'center' },
  howNumberText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  howText: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: THEME.colors.heading, textAlign: 'center' },
  links: { backgroundColor: '#FFFFFF', borderRadius: 22, paddingHorizontal: 16, marginTop: 14 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 58 },
  linkBorder: { borderTopWidth: 1, borderTopColor: '#F3EBE0' },
  linkText: { flex: 1, fontSize: 14.5, fontWeight: '700', color: THEME.colors.heading },
  fillMine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 24, backgroundColor: '#FDEBDD', marginBottom: 10 },
  fillMineText: { fontSize: 13.5, fontWeight: '700', color: THEME.colors.deepTerracotta },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 18, paddingBottom: 4, marginBottom: 10 },
  person: { backgroundColor: '#FFFFFF', borderRadius: 26, overflow: 'hidden', marginBottom: 14, marginTop: 8 },
  personHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  personIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  personTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  personBody: { padding: 16, paddingBottom: 2 },
  label: { fontSize: 13, fontWeight: '700', color: THEME.colors.heading, marginBottom: 6 },
  genders: { flexDirection: 'row', padding: 4, borderRadius: 20, backgroundColor: '#FFF1E6', marginBottom: 14 },
  gender: { flex: 1, height: 42, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  genderActive: { backgroundColor: '#F4693A' },
  genderText: { fontSize: 13.5, fontWeight: '700', color: THEME.colors.mutedText },
  genderTextActive: { color: '#FFFFFF' },
  split: { flexDirection: 'row', gap: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  switchLabel: { flex: 1, fontSize: 13, color: THEME.colors.bodyText },
  doshas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  dosha: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: '#F8F1E8' },
  doshaActive: { backgroundColor: THEME.colors.primarySaffron },
  doshaText: { fontSize: 12.5, fontWeight: '600', color: THEME.colors.heading },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  primary: { borderRadius: 28, overflow: 'hidden' },
  primaryFill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56 },
  primaryPrice: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  primaryPriceText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  primaryText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  disabled: { opacity: 0.6 },
  successWrap: { padding: 16 },
  success: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24 },
  successIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#1FA855', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  successTitle: { fontSize: 21, fontWeight: '800', color: THEME.colors.heading, textAlign: 'center' },
  successId: { fontSize: 13, fontWeight: '700', color: THEME.colors.deepTerracotta, marginTop: 4 },
  successText: { fontSize: 13.5, lineHeight: 20, color: THEME.colors.bodyText, textAlign: 'center', marginTop: 10 },
  full: { alignSelf: 'stretch', marginTop: 12 },
});
