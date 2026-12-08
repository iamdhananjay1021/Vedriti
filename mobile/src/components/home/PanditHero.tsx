import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { FONT, Text } from '../ui/Typography';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Languages, MessageCircle, MessagesSquare, Phone } from 'lucide-react-native';
import { SPACE } from '../../constants/ui';
import { THEME } from '../../constants/theme';
import { useAppData } from '../../context/AppDataContext';
import { useContact } from '../../hooks/useContact';
import { useLanguage } from '../../context/LanguageContext';
import { usePanditChat } from '../../context/PanditChatContext';
import { rupees } from '../../utils/format';

interface Props {
  onBookAppointment: () => void;
}

const STAT_TONES = [
  { bg: '#FFF1E6', fg: '#C2410C' },
  { bg: '#E7F7F0', fg: '#0E7A58' },
  { bg: '#FFEBEF', fg: '#C8324F' },
  { bg: '#FFF6DA', fg: '#8A5A00' },
];

export const PanditHero: React.FC<Props> = ({ onBookAppointment }) => {
  const { home, settings } = useAppData();
  const contact = useContact();
  const hi = useLanguage().language === 'hi';
  const { openChat } = usePanditChat();
  const { width } = useWindowDimensions();
  const p = home.pandit;
  const name = p.name || settings?.panditName || 'Pandit Ji';
  const title = p.title || settings?.panditTitle || '';
  const bio = p.bio || settings?.panditBio || '';
  const years = p.experienceYears || settings?.experienceYears || 0;
  const stats = p.showStats ? p.stats.slice(0, 4) : [];
  const consult = settings?.consultation;
  const photoWidth = Math.round(Math.min(width * 0.36, 210));

  const actions = [
    { id: 'chat', label: hi ? 'लाइव चैट' : 'Live chat', icon: MessagesSquare, color: '#F4693A', onPress: openChat },
    { id: 'call', label: hi ? 'कॉल' : 'Call', icon: Phone, color: '#2F6FED', onPress: contact.call },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, color: '#16A34A', onPress: () => contact.chat('Pranam Pandit Ji, I would like to talk to you.') },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <LinearGradient colors={['#FFB347', '#FF7A45', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
          <Text style={styles.watermark}>ॐ</Text>
          <View style={[styles.frame, { width: photoWidth, height: Math.round(photoWidth * 1.28), borderTopLeftRadius: photoWidth / 2, borderTopRightRadius: photoWidth / 2 }]}>
            {p.photoUrl ? (
              <Image source={{ uri: p.photoUrl }} style={styles.photo} resizeMode="cover" />
            ) : (
              <View style={styles.photoFallback}>
                <Text style={styles.photoOm}>ॐ</Text>
              </View>
            )}
          </View>
          <View style={styles.intro}>
            <Text style={styles.name} numberOfLines={3}>{name}</Text>
            {title ? <Text style={styles.title} numberOfLines={3}>{title}</Text> : null}
            {years ? (
              <View style={styles.exp}>
                <Text style={styles.expValue}>{years}+</Text>
                <Text style={styles.expLabel}>{hi ? 'वर्ष अनुभव' : 'years experience'}</Text>
              </View>
            ) : null}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {stats.length ? (
            <View style={styles.stats}>
              {stats.map((s, i) => (
                <View key={`${s.label}-${i}`} style={[styles.stat, { backgroundColor: STAT_TONES[i % STAT_TONES.length].bg }]}>
                  <Text style={[styles.statValue, { color: STAT_TONES[i % STAT_TONES.length].fg }]} numberOfLines={1} adjustsFontSizeToFit>{s.value}</Text>
                  <Text style={styles.statLabel} numberOfLines={2}>{s.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {p.quote ? (
            <View style={styles.quoteBox}>
              <Text style={styles.quote}>“{p.quote}”</Text>
            </View>
          ) : null}
          {bio ? <Text style={styles.bio} numberOfLines={3}>{bio}</Text> : null}

          {p.specialities.length ? (
            <View style={styles.chips}>
              {p.specialities.slice(0, 6).map((s) => (
                <View key={s} style={styles.chip}>
                  <Text style={styles.chipText}>{s}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {p.languages.length ? (
            <View style={styles.row}>
              <Languages size={15} color="#C2410C" />
              <Text style={styles.rowText} numberOfLines={1}>{p.languages.join('  •  ')}</Text>
            </View>
          ) : null}

          {consult?.enabled ? (
            <TouchableOpacity onPress={onBookAppointment} activeOpacity={0.9} accessibilityRole="button">
              <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primary}>
                <View>
                  <Text style={styles.primaryText}>{hi ? 'परामर्श बुक करें' : 'Book consultation'}</Text>
                  {consult.fee ? <Text style={styles.primaryFee}>{rupees(consult.fee)}</Text> : null}
                </View>
                <View style={styles.primaryArrow}>
                  <ArrowRight size={20} color="#E8590C" strokeWidth={2.6} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ) : null}

          <View style={styles.actions}>
            {actions.map((a) => {
              const Icon = a.icon;
              return (
                <TouchableOpacity key={a.id} style={styles.action} onPress={a.onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={a.label}>
                  <View style={[styles.actionIcon, { backgroundColor: a.color }]}>
                    <Icon size={21} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionText}>{a.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACE.lg },
  card: { borderRadius: 30, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  banner: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.lg, paddingHorizontal: SPACE.lg, paddingTop: SPACE.lg },
  watermark: { position: 'absolute', right: -10, top: -30, fontSize: 170, lineHeight: 210, color: 'rgba(255,255,255,0.14)' },
  frame: { overflow: 'hidden', borderWidth: 4, borderBottomWidth: 0, borderColor: '#FFFFFF', backgroundColor: '#FFF1E6' },
  photo: { width: '100%', height: '100%' },
  photoFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoOm: { fontSize: 62, lineHeight: 86, color: '#E8590C', includeFontPadding: false },
  intro: { flex: 1, paddingBottom: SPACE.lg, alignSelf: 'center' },
  name: { color: '#FFFFFF', fontSize: 25, lineHeight: 37, fontFamily: FONT.heading },
  title: { color: '#FFFFFF', fontSize: 13.5, lineHeight: 21, marginTop: 2 },
  exp: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexWrap: 'wrap', gap: 6, marginTop: SPACE.md, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  expValue: { fontSize: 16, lineHeight: 24, fontWeight: '800', color: '#C2410C' },
  expLabel: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: C.heading },
  body: { padding: SPACE.lg, gap: SPACE.md },
  stats: { flexDirection: 'row', gap: SPACE.sm },
  stat: { flex: 1, alignItems: 'center', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6 },
  statValue: { fontSize: 20, lineHeight: 30, fontWeight: '800' },
  statLabel: { fontSize: 11.5, lineHeight: 17, color: C.mutedText, textAlign: 'center' },
  quoteBox: { borderLeftWidth: 4, borderLeftColor: '#F4693A', backgroundColor: '#FFF7F0', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  quote: { fontSize: 15, lineHeight: 24, color: C.heading, fontWeight: '700' },
  bio: { fontSize: 13.5, lineHeight: 21, color: C.mutedText },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { backgroundColor: '#FFF1E6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chipText: { color: '#C2410C', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowText: { flex: 1, color: C.heading, fontSize: 12.5, fontWeight: '600' },
  primary: { minHeight: 62, borderRadius: 31, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 24, paddingRight: 10, paddingVertical: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 16, lineHeight: 24, fontWeight: '800' },
  primaryFee: { color: '#FFFFFF', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  primaryArrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-around' },
  action: { alignItems: 'center', gap: 6, minWidth: 84 },
  actionIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: C.heading, fontSize: 12.5, lineHeight: 18, fontWeight: '800' },
});
