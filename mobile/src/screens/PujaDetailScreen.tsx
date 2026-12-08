import React, { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarDays, Check, Clock, MapPin, Star, Sun } from 'lucide-react-native';
import { FONT, Text } from '../components/ui/Typography';
import { AppBackground } from '../components/common/AppBackground';
import { HeaderIconButton, ScreenHeader } from '../components/common/AppHeader';
import { PhotoCarousel } from '../components/common/PhotoCarousel';
import { PujaPackageSelector } from '../components/puja/PujaPackageSelector';
import { PujaPreparationAccordion } from '../components/puja/PujaPreparationAccordion';
import { BookingBottomBar } from '../components/puja/BookingBottomBar';
import { APP_SHARE_URL } from '../config/api';
import { THEME } from '../constants/theme';
import { Puja, PujaPackage } from '../data/mockData';
import { useAppData } from '../context/AppDataContext';
import { useLanguage } from '../context/LanguageContext';
import { MODE_LABELS, rupees } from '../utils/format';
import { ShareIcon } from '../components/common/AppIcons';
import { SwipeBack } from '../components/common/SwipeBack';

type Tab = 'about' | 'included' | 'prepare';

const OCCASION_TONES = [
  { bg: '#FFF1E0', fg: '#E8730C' },
  { bg: '#FFECF0', fg: '#E8416B' },
  { bg: '#E4F7EF', fg: '#12936B' },
  { bg: '#E7F1FE', fg: '#2563EB' },
];

interface PujaDetailScreenProps {
  puja: Puja;
  onBackPress: () => void;
  onBookPuja: (puja: Puja, selectedPackage: PujaPackage) => void;
}

export const PujaDetailScreen: React.FC<PujaDetailScreenProps> = ({ puja, onBackPress, onBookPuja }) => {
  const { settings } = useAppData();
  const hi = useLanguage().language === 'hi';
  const [tab, setTab] = useState<Tab>('about');
  const [selectedPackage, setSelectedPackage] = useState<PujaPackage>(
    puja.packages.panditWithSamagri.enabled ? puja.packages.panditWithSamagri : puja.packages.panditOnly
  );
  const panditName = settings?.panditName || 'Pandit Ji';
  const modes = puja.modes.map((m) => (MODE_LABELS as Record<string, string>)[m] ?? m).join(', ');
  const hasPreparation = puja.preparationSteps.length > 0;

  const tabs: { id: Tab; label: string }[] = [
    { id: 'about', label: hi ? 'परिचय' : 'About' },
    { id: 'included', label: hi ? 'शामिल' : 'Included' },
    ...(hasPreparation ? [{ id: 'prepare' as const, label: hi ? 'तैयारी' : 'Prepare' }] : []),
  ];

  const included = [
    { label: hi ? 'पंडित जी की सेवा' : 'Pandit Ji services', detail: puja.whatIsIncluded.panditServices },
    { label: hi ? 'मुहूर्त व संकल्प मार्गदर्शन' : 'Muhurat and sankalp guidance', detail: puja.whatIsIncluded.guidance },
    {
      label: hi ? 'पूजा सामग्री' : 'Puja samagri',
      detail: selectedPackage.samagriIncluded
        ? puja.whatIsIncluded.samagriDetails || (hi ? 'सारी सामग्री पंडित जी लाते हैं।' : 'All samagri is brought by Pandit Ji.')
        : hi
          ? 'सामग्री आप जुटाएँगे। सूची बुकिंग के बाद मिलेगी।'
          : 'You arrange the samagri. The checklist is shared after booking.',
    },
  ];

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${puja.name}\n${panditName} • ${rupees(puja.startingPrice)}\n\nVedRit: ${APP_SHARE_URL}`,
        title: puja.name,
      });
    } catch {
      Alert.alert('VedRit', 'Could not share right now.');
    }
  };

  return (
    <AppBackground variant="golden">
      <SwipeBack onBack={onBackPress} enter>
      <ScreenHeader
        title={hi ? 'पूजा विवरण' : 'Puja details'}
        onBack={onBackPress}
        right={
          <HeaderIconButton onPress={handleShare} label="Share">
            <ShareIcon size={19} color="#E8590C" />
          </HeaderIconButton>
        }
      />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          {puja.photos.length ? (
            <PhotoCarousel key={puja.id} photos={puja.photos} />
          ) : (
            <LinearGradient colors={['#FFC15E', '#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroFill}>
              <View style={styles.ringLarge} />
              <View style={styles.ringSmall} />
              <Text style={styles.om}>ॐ</Text>
            </LinearGradient>
          )}
        </View>

        <View style={styles.summary}>
          <Text style={styles.category}>{puja.category}</Text>
          <Text style={styles.name}>{puja.name}</Text>
          {puja.subtitle ? <Text style={styles.subtitle}>{puja.subtitle}</Text> : null}
          <View style={styles.facts}>
            <View style={styles.fact}>
              <Clock size={14} color="#E8590C" />
              <Text style={styles.factValue}>{puja.duration}</Text>
            </View>
            {modes ? (
              <View style={styles.fact}>
                <MapPin size={14} color="#E8590C" />
                <Text style={styles.factValue}>{modes}</Text>
              </View>
            ) : null}
            {(puja.reviewsCount ?? 0) > 0 ? (
              <View style={styles.fact}>
                <Star size={14} color="#F5B301" fill="#F5B301" />
                <Text style={styles.factValue}>{puja.rating} ({puja.reviewsCount})</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <PujaPackageSelector packages={puja.packages} selectedPackageId={selectedPackage.id} onSelectPackage={setSelectedPackage} />
        </View>

        <View style={styles.tabs}>
          {tabs.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.tab, tab === item.id && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === item.id }}
            >
              <Text style={[styles.tabText, tab === item.id && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View key={tab} style={styles.section}>
          {tab === 'about' ? (
            <View style={styles.stack}>
              <View style={styles.card}>
                <Text style={styles.about}>{puja.description}</Text>
                <View style={styles.panditRow}>
                  <LinearGradient colors={['#FF8A3D', '#F2546A']} style={styles.panditAvatar}>
                    <Text style={styles.panditOm}>ॐ</Text>
                  </LinearGradient>
                  <View style={styles.flex}>
                    <Text style={styles.panditLabel}>{hi ? 'पूजा कराएँगे' : 'Performed by'}</Text>
                    <Text style={styles.panditName}>{panditName}</Text>
                  </View>
                </View>
              </View>

              {puja.sanskritMantra ? (
                <LinearGradient colors={['#FFB347', '#FF7A45', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mantra}>
                  <Text style={styles.mantraGhost}>ॐ</Text>
                  <Text style={styles.mantraLabel}>{hi ? 'मंत्र' : 'Mantra'}</Text>
                  {puja.sanskritMantra.split('•').map((line) => (
                    <Text key={line} style={styles.mantraText}>{line.trim()}</Text>
                  ))}
                </LinearGradient>
              ) : null}

              {puja.significance ? (
                <View style={styles.significance}>
                  <View style={styles.significanceIcon}>
                    <Sun size={22} color="#E8730C" strokeWidth={2.4} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.cardTitle}>{hi ? 'महत्व' : 'Significance'}</Text>
                    <Text style={styles.body}>{puja.significance}</Text>
                  </View>
                </View>
              ) : null}

              {puja.suitableOccasions?.length ? (
                <View>
                  <Text style={styles.occasionsTitle}>{hi ? 'शुभ अवसर' : 'Occasions'}</Text>
                  <View style={styles.occasions}>
                    {puja.suitableOccasions.map((occasion, index) => {
                      const tone = OCCASION_TONES[index % OCCASION_TONES.length];
                      return (
                        <View key={occasion} style={[styles.occasion, { backgroundColor: tone.bg }]}>
                          <View style={styles.occasionIcon}>
                            <CalendarDays size={16} color={tone.fg} strokeWidth={2.4} />
                          </View>
                          <Text style={styles.occasionText}>{occasion}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {tab === 'included' ? (
            <View style={styles.stack}>
              {included.map((item) => (
                <View key={item.label} style={[styles.card, styles.row]}>
                  <View style={styles.tick}>
                    <Check size={16} color="#FFFFFF" strokeWidth={3} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.cardTitle}>{item.label}</Text>
                    <Text style={styles.body}>{item.detail}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {tab === 'prepare' ? <PujaPreparationAccordion steps={puja.preparationSteps} /> : null}
        </View>
      </ScrollView>

      <BookingBottomBar
        price={selectedPackage.price}
        packageName={selectedPackage.name}
        onBookPress={() => onBookPuja(puja, selectedPackage)}
      />
      </SwipeBack>
    </AppBackground>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 20 },
  hero: { aspectRatio: 4 / 3, maxHeight: 420, marginHorizontal: 16, borderRadius: 30, overflow: 'hidden', backgroundColor: '#FFF1E0' },
  heroFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ringLarge: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: 'rgba(255,255,255,0.12)' },
  ringSmall: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.16)' },
  om: { fontSize: 84, lineHeight: 130, color: '#FFFFFF' },
  summary: { backgroundColor: '#FFFFFF', borderRadius: 28, marginHorizontal: 16, marginTop: 12, padding: 18 },
  category: { fontSize: 12.5, fontWeight: '800', color: '#F2546A' },
  name: { fontSize: 22, lineHeight: 32, fontFamily: FONT.heading, color: THEME.colors.heading, marginTop: 2 },
  subtitle: { fontSize: 13.5, lineHeight: 20, color: THEME.colors.mutedText, marginTop: 4 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF1E6', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  factValue: { fontSize: 12.5, fontWeight: '700', color: '#8A4A1C' },
  section: { paddingHorizontal: 16, marginTop: 20 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, padding: 5, borderRadius: 28, backgroundColor: '#FFFFFF' },
  tab: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: '#F4693A' },
  tabText: { fontSize: 13.5, fontWeight: '700', color: THEME.colors.mutedText },
  tabTextActive: { fontWeight: '800', color: '#FFFFFF' },
  stack: { gap: 10 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18 },
  row: { flexDirection: 'row', gap: 12 },
  tick: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#16A571', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, lineHeight: 23, fontFamily: FONT.heading, color: THEME.colors.heading, marginBottom: 4 },
  body: { fontSize: 13.5, lineHeight: 21, color: THEME.colors.bodyText },
  about: { fontSize: 14.5, lineHeight: 24, color: THEME.colors.bodyText },
  panditRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 14, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#F0E2D0' },
  panditAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  panditOm: { fontSize: 20, lineHeight: 32, color: '#FFFFFF' },
  panditLabel: { fontSize: 11.5, color: THEME.colors.mutedText },
  panditName: { fontSize: 15, lineHeight: 23, fontFamily: FONT.heading, color: THEME.colors.heading },
  mantra: { borderRadius: 26, paddingVertical: 22, paddingHorizontal: 20, alignItems: 'center', overflow: 'hidden' },
  mantraGhost: { position: 'absolute', right: -8, bottom: -30, fontSize: 110, lineHeight: 165, color: 'rgba(255,255,255,0.16)' },
  mantraLabel: { fontSize: 12, fontWeight: '800', color: '#C2410C', backgroundColor: '#FFFFFF', borderRadius: 999, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 3, marginBottom: 10 },
  mantraText: { fontSize: 18, lineHeight: 32, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  significance: { flexDirection: 'row', gap: 14, backgroundColor: '#FFF4E3', borderRadius: 24, padding: 18 },
  significanceIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  occasionsTitle: { fontSize: 17, lineHeight: 26, fontFamily: FONT.heading, color: THEME.colors.heading, marginTop: 8, marginBottom: 10 },
  occasions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  occasion: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, padding: 12 },
  occasionIcon: { width: 34, height: 34, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  occasionText: { flex: 1, fontSize: 12.5, lineHeight: 18, fontWeight: '700', color: THEME.colors.heading },
});
