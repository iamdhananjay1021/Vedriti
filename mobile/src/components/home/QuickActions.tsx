import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { SPACE } from '../../constants/ui';
import { THEME } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';
import { useArt } from '../../constants/artwork';

interface Props {
  onBookPujaPress: () => void;
  onAppointmentPress: () => void;
  onKundliPress: () => void;
  onStorePress: () => void;
  onMandirPress?: () => void;
  onJapaPress?: () => void;
  onRashifalPress?: () => void;
  onAartiPress?: () => void;
  order?: { id: string; enabled: boolean }[];
}

interface Action {
  id: string;
  label: string;
  art: string;
  colors: readonly [string, string];
  onPress: () => void;
}

const DAILY = ['mandir', 'rashifal', 'japa', 'aarti'];

const Story: React.FC<{ item: Action; index: number }> = ({ item, index }) => {
  const art = useArt();
  return (
    <View>
      <TouchableOpacity onPress={item.onPress} activeOpacity={0.8} style={styles.story} accessibilityRole="button" accessibilityLabel={item.label}>
        <LinearGradient colors={item.colors} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.ring}>
          <View style={styles.ringGap}>
            <Image source={art(item.art)} style={styles.core} resizeMode="cover" />
          </View>
        </LinearGradient>
        <Text style={styles.storyLabel} numberOfLines={2}>{item.label}</Text>
      </TouchableOpacity>
    </View>
  );
};

const Tile: React.FC<{ item: Action; big?: boolean; index: number }> = ({ item, big, index }) => {
  const art = useArt();
  return (
    <View style={styles.flex}>
      <TouchableOpacity onPress={item.onPress} activeOpacity={0.9} style={styles.flex} accessibilityRole="button" accessibilityLabel={item.label}>
        <View style={[styles.tile, big && styles.tileBig, { backgroundColor: item.colors[1] }]}>
          <View style={StyleSheet.absoluteFill}>
            <Image source={art(item.art)} style={styles.picture} resizeMode="cover" />
          </View>
          <LinearGradient colors={['transparent', 'transparent', item.colors[1]]} locations={[0, big ? 0.45 : 0.15, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.arrow}>
            <ArrowUpRight size={18} color={THEME.colors.heading} strokeWidth={2.6} />
          </View>
          <Text style={[styles.tileLabel, big && styles.tileLabelBig]} numberOfLines={2}>{item.label}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

export const QuickActions: React.FC<Props> = (props) => {
  const { t } = useLanguage();
  const { onBookPujaPress, order } = props;

  const actions: Action[] = [
    { id: 'puja', label: t.qaPuja, art: 'tile.puja', colors: ['#FF8A3D', '#C2410C'], onPress: onBookPujaPress },
    { id: 'appointment', label: t.qaPandit, art: 'tile.appointment', colors: ['#12A36B', '#0B6B4A'], onPress: props.onAppointmentPress },
    { id: 'kundli', label: t.qaKundli, art: 'tile.kundli', colors: ['#3B82F6', '#1D4E9E'], onPress: props.onKundliPress },
    { id: 'store', label: t.qaStore, art: 'tile.store', colors: ['#FB7185', '#C8324F'], onPress: props.onStorePress },
    { id: 'mandir', label: t.qaMandir, art: 'daily.mandir', colors: ['#FFB020', '#F4511E'], onPress: props.onMandirPress || onBookPujaPress },
    { id: 'rashifal', label: t.qaRashifal, art: 'daily.rashifal', colors: ['#38BDF8', '#4F46E5'], onPress: props.onRashifalPress || props.onKundliPress },
    { id: 'japa', label: t.qaJapa, art: 'daily.japa', colors: ['#F97316', '#9A3412'], onPress: props.onJapaPress || onBookPujaPress },
    { id: 'aarti', label: t.qaAarti, art: 'daily.aarti', colors: ['#FB7185', '#BE185D'], onPress: props.onAartiPress || onBookPujaPress },
  ];

  const visible = order?.length
    ? order.filter((o) => o.enabled).map((o) => actions.find((a) => a.id === o.id)).filter((a): a is Action => Boolean(a))
    : actions;
  if (!visible.length) return null;

  const daily = visible.filter((a) => DAILY.includes(a.id));
  const services = visible.filter((a) => !DAILY.includes(a.id));
  const split = services.length >= 3;
  const rest = split ? services.slice(3) : services;

  return (
    <View style={styles.wrap}>
      {daily.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
          {daily.map((a, i) => <Story key={a.id} item={a} index={i} />)}
        </ScrollView>
      ) : null}

      {services.length ? (
        <View style={styles.bento}>
          {split ? (
            <View style={styles.row}>
              <Tile item={services[0]} big index={0} />
              <View style={styles.column}>
                <Tile item={services[1]} index={1} />
                <Tile item={services[2]} index={2} />
              </View>
            </View>
          ) : null}
          {rest.length ? (
            <View style={styles.row}>
              {rest.map((a, i) => <Tile key={a.id} item={a} index={3 + i} />)}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const GAP = 10;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { gap: SPACE.lg },
  stories: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: SPACE.lg, gap: SPACE.md },
  story: { width: 84, alignItems: 'center', gap: 7 },
  ring: { width: 80, height: 80, borderRadius: 40, padding: 2.5 },
  ringGap: { flex: 1, borderRadius: 38, backgroundColor: '#FFFFFF', padding: 3 },
  core: { width: '100%', height: '100%', borderRadius: 32, backgroundColor: '#FFF1E6' },
  storyLabel: { fontSize: 11.5, fontWeight: '600', color: THEME.colors.heading, textAlign: 'center' },
  bento: { paddingHorizontal: SPACE.lg, gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
  column: { flex: 1, gap: GAP },
  tile: { flexGrow: 1, minHeight: 118, borderRadius: 26, padding: 14, justifyContent: 'flex-end', overflow: 'hidden' },
  tileBig: { minHeight: 246, padding: 18 },
  picture: { width: '100%', height: '100%' },
  arrow: { position: 'absolute', left: 12, top: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  tileLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 40 },
  tileLabelBig: { fontSize: 27, lineHeight: 32 },
});
