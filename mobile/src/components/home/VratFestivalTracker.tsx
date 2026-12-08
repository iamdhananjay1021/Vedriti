import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { useAppData } from '../../context/AppDataContext';
import { THEME } from '../../constants/theme';
import { SPACE } from '../../constants/ui';
import { useLanguage } from '../../context/LanguageContext';
import { SectionHeader } from './SectionHeader';

interface Props {
  onSelectVratPuja?: (pujaSlug: string) => void;
}

const MONTHS = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TINTS = ['#FFE3CC', '#DDF4E8', '#E9E2FF', '#FFE0EA'];

export const VratFestivalTracker: React.FC<Props> = ({ onSelectVratPuja }) => {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const { home } = useAppData();

  const list = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return home.vrats
      .map((v) => {
        const [year, month, day] = v.date.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return { v, date, left: Math.round((date.getTime() - today) / 86400000) };
      })
      .filter((x) => x.left >= 0);
  }, [home.vrats]);

  if (!list.length) return null;

  return (
    <View>
      <SectionHeader title={hi ? 'आगामी व्रत व त्योहार' : 'Upcoming vrats'} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {list.map(({ v, date, left }, i) => {
          const canBook = Boolean(v.pujaSlug && onSelectVratPuja);
          return (
            <TouchableOpacity key={v.id} activeOpacity={0.9} disabled={!canBook} onPress={() => onSelectVratPuja?.(v.pujaSlug)} style={[styles.card, { backgroundColor: TINTS[i % TINTS.length] }]}>
              <View style={styles.top}>
                <View>
                  <Text style={styles.day}>{date.getDate()}</Text>
                  <Text style={styles.month}>{hi ? MONTHS[date.getMonth()] : SHORT[date.getMonth()]}</Text>
                </View>
                {canBook ? (
                  <View style={styles.go}>
                    <ArrowUpRight size={18} color="#FFFFFF" strokeWidth={2.6} />
                  </View>
                ) : null}
              </View>
              <Text style={styles.name} numberOfLines={2}>{hi ? v.nameHindi : v.name}</Text>
              <Text style={styles.left}>{left === 0 ? (hi ? 'आज' : 'Today') : hi ? `${left} दिन शेष` : `${left} days left`}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  rail: { paddingHorizontal: SPACE.lg, gap: 10 },
  card: { width: 170, borderRadius: 28, padding: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  day: { fontSize: 40, lineHeight: 46, fontWeight: '900', color: THEME.colors.heading },
  month: { fontSize: 13, fontWeight: '600', color: THEME.colors.heading, marginTop: -4 },
  go: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, lineHeight: 21, fontWeight: '800', color: THEME.colors.heading, marginTop: 14, minHeight: 42 },
  left: { fontSize: 12, color: THEME.colors.bodyText, marginTop: 6 },
});
