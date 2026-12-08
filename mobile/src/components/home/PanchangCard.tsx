import React, { useState } from 'react';
import { Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp, Sun } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { ShareIcon } from '../common/AppIcons';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';
import { SPACE } from '../../constants/ui';
import { APP_SHARE_URL } from '../../config/api';
import { formatDate } from '../../utils/format';
import type { HomePanchang } from '../../types/api';

const keepTimes = (range: string) => range.replace(/ (AM|PM)/g, ' $1');

export const PanchangCard: React.FC<{ panchang: HomePanchang }> = ({ panchang }) => {
  const [expanded, setExpanded] = useState(false);
  const hi = useLanguage().language === 'hi';
  const words = hi || !panchang.en ? panchang : panchang.en;
  const until = (time: string) => (time ? (hi ? `${time} तक` : `till ${time}`) : '');

  const limbs = [
    { label: hi ? 'नक्षत्र' : 'Nakshatra', value: words.nakshatra, extra: until(panchang.nakshatraEnds) },
    { label: hi ? 'योग' : 'Yoga', value: words.yoga, extra: until(panchang.yogaEnds) },
    { label: hi ? 'सूर्योदय' : 'Sunrise', value: panchang.sunrise, extra: '' },
    { label: hi ? 'सूर्यास्त' : 'Sunset', value: panchang.sunset, extra: '' },
    { label: hi ? 'करण' : 'Karana', value: words.karana, extra: '' },
    { label: hi ? 'चंद्रोदय' : 'Moonrise', value: panchang.moonrise, extra: '' },
  ].filter((l) => l.value);

  const share = () => {
    const lines = [
      `${hi ? 'पंचांग' : 'Panchang'} ${formatDate(panchang.date)} (${words.city})`,
      `${words.month}, ${words.paksha}, ${words.tithi}`,
      ...limbs.map((l) => `${l.label}: ${l.value}`),
      panchang.abhijitMuhurat ? `${hi ? 'अभिजीत मुहूर्त' : 'Abhijit muhurat'}: ${panchang.abhijitMuhurat}` : '',
      `${hi ? 'राहुकाल' : 'Rahu kaal'}: ${panchang.rahuKaal}`,
      APP_SHARE_URL,
    ];
    Share.share({ message: lines.filter(Boolean).join('\n') }).catch(() => undefined);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.head}>
          <View style={styles.sun}>
            <Sun size={22} color="#E8590C" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.meta}>{[formatDate(panchang.date), words.city].join(' • ')}</Text>
            <Text style={styles.tithi}>{words.tithi}</Text>
            <Text style={styles.meta}>{[words.month, words.paksha, until(panchang.tithiEnds)].filter(Boolean).join(' • ')}</Text>
          </View>
          <TouchableOpacity onPress={share} style={styles.share} accessibilityRole="button" accessibilityLabel="Share">
            <ShareIcon size={17} color="#E8590C" />
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          {panchang.abhijitMuhurat ? (
            <View style={[styles.window, styles.good]}>
              <Text style={styles.goodLabel}>{hi ? 'अभिजीत मुहूर्त' : 'Abhijit muhurat'}</Text>
              <Text style={styles.goodTime}>{keepTimes(panchang.abhijitMuhurat)}</Text>
            </View>
          ) : null}
          <View style={[styles.window, styles.bad]}>
            <Text style={styles.badLabel}>{hi ? 'राहुकाल' : 'Rahu kaal'}</Text>
            <Text style={styles.badTime}>{keepTimes(panchang.rahuKaal)}</Text>
          </View>
        </View>

        <View style={styles.grid}>
          {limbs.slice(0, expanded ? limbs.length : 4).map((l) => (
            <View key={l.label} style={styles.limb}>
              <Text style={styles.meta}>{l.label}</Text>
              <Text style={styles.value}>{l.value}</Text>
              {l.extra ? <Text style={styles.extra}>{l.extra}</Text> : null}
            </View>
          ))}
        </View>

        {expanded ? (
          <View style={styles.chogh}>
            <Text style={styles.value}>{hi ? 'दिन का चौघड़िया' : 'Day choghadiya'}</Text>
            {(panchang.choghadiya ?? []).map((c) => (
              <View key={c.time} style={styles.choghRow}>
                <Text style={[styles.choghName, c.good ? styles.goodLabel : styles.badLabel]}>{hi ? c.name : c.english}</Text>
                <Text style={styles.choghTime}>{c.time}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {panchang.note ? <Text style={styles.note}>{panchang.note}</Text> : null}

        <TouchableOpacity onPress={() => setExpanded(!expanded)} style={styles.more} accessibilityRole="button">
          <Text style={styles.moreText}>{expanded ? (hi ? 'कम देखें' : 'Show less') : hi ? 'चौघड़िया देखें' : 'Choghadiya & more'}</Text>
          {expanded ? <ChevronUp size={16} color="#C2410C" /> : <ChevronDown size={16} color="#C2410C" />}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { paddingHorizontal: SPACE.lg },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  sun: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFF1E6', alignItems: 'center', justifyContent: 'center' },
  share: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF1E6', alignItems: 'center', justifyContent: 'center' },
  meta: { fontSize: 12, lineHeight: 18, color: C.mutedText },
  tithi: { fontSize: 21, lineHeight: 32, fontFamily: FONT.heading, color: C.heading },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  window: { flex: 1, borderRadius: 18, padding: 12 },
  good: { backgroundColor: '#E3F7EF' },
  bad: { backgroundColor: '#FDECEC' },
  goodLabel: { fontSize: 12, fontWeight: '800', color: '#12936B' },
  badLabel: { fontSize: 12, fontWeight: '800', color: '#C0362C' },
  goodTime: { fontSize: 13.5, fontWeight: '800', color: '#0B6B4A', marginTop: 2 },
  badTime: { fontSize: 13.5, fontWeight: '800', color: '#9B2C23', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  limb: { width: '50%', paddingVertical: 8, paddingRight: 8 },
  value: { fontSize: 14.5, lineHeight: 22, fontWeight: '800', color: C.heading },
  extra: { fontSize: 11.5, color: C.mutedText },
  chogh: { backgroundColor: '#FAF6F0', borderRadius: 18, padding: 14, marginTop: 6 },
  choghRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  choghName: { fontSize: 13 },
  choghTime: { fontSize: 13, color: C.heading },
  note: { fontSize: 13, lineHeight: 20, color: C.bodyText, textAlign: 'center', marginTop: 10 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 40, marginTop: 4 },
  moreText: { fontSize: 13, fontWeight: '800', color: '#C2410C' },
});
