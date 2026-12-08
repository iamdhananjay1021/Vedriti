import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { Quote, Star } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { RADIUS, SPACE } from '../../constants/ui';
import { useAppData } from '../../context/AppDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { SectionHeader } from './SectionHeader';

export const ReviewsRail: React.FC = () => {
  const { home } = useAppData();
  const hi = useLanguage().language === 'hi';
  const list = home.testimonials;
  if (!list.length) return null;

  return (
    <View>
      <SectionHeader title={hi ? 'भक्तों के अनुभव' : 'Devotee reviews'} />
      <FlatList
        data={list}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ width: SPACE.md }} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Quote size={22} color={THEME.colors.primarySaffron} style={styles.quote} />
            <Text style={styles.text} numberOfLines={5}>{item.text}</Text>
            <View style={styles.stars}>
              {Array.from({ length: item.rating }).map((_, i) => (
                <Star key={i} size={13} color="#F59E0B" fill="#F59E0B" />
              ))}
            </View>
            <View style={styles.footer}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.meta} numberOfLines={1}>{[item.city, item.puja].filter(Boolean).join(' • ')}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingHorizontal: SPACE.lg },
  card: { width: 280, backgroundColor: '#FFFFFF', borderRadius: RADIUS.lg, borderWidth: 1, borderColor: THEME.colors.borderLight, padding: SPACE.lg },
  quote: { opacity: 0.35, marginBottom: 6 },
  text: { fontSize: 13.5, lineHeight: 20, color: THEME.colors.bodyText, minHeight: 80 },
  stars: { flexDirection: 'row', gap: 2, marginTop: SPACE.md },
  footer: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, marginTop: SPACE.md },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.colors.softSaffronBg, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: THEME.colors.primarySaffron, fontWeight: '800', fontSize: 15 },
  name: { fontSize: 13.5, fontWeight: '800', color: THEME.colors.heading },
  meta: { fontSize: 11.5, color: THEME.colors.mutedText, marginTop: 1 },
});
