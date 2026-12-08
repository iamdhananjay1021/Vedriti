import React, { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, Share, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { FONT, Text } from '../ui/Typography';
import { HeaderIconButton, ScreenHeader } from '../common/AppHeader';
import { SwipeBack } from '../common/SwipeBack';
import { ShareIcon } from '../common/AppIcons';
import { useLanguage } from '../../context/LanguageContext';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { usePanditChat } from '../../context/PanditChatContext';
import { RASHIS } from '../../data/rashis';
import { APP_SHARE_URL } from '../../config/api';
import { THEME } from '../../constants/theme';
import { useArt } from '../../constants/artwork';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const DailyRashifalModal: React.FC<Props> = ({ visible, onClose }) => {
  const hi = useLanguage().language === 'hi';
  const insets = useSafeAreaInsets();
  const { home } = useAppData();
  const { user } = useAuth();
  const { openChat } = usePanditChat();
  const art = useArt();
  const [selected, setSelected] = useState(RASHIS[0].value);

  useEffect(() => {
    if (visible && RASHIS.some((r) => r.value === user?.rashi)) setSelected(user!.rashi!);
  }, [visible, user]);

  const { width } = useWindowDimensions();
  const thumb = Math.round(Math.min((width - 32) * 0.235 * 0.72, 96));
  const rashi = RASHIS.find((r) => r.value === selected) ?? RASHIS[0];
  const today = home.rashifal.find((r) => r.rashi === rashi.value);

  const share = () => {
    if (!today) return;
    Share.share({ message: [`${rashi.value} (${rashi.en})`, today.prediction, today.remedy, APP_SHARE_URL].filter(Boolean).join('\n\n') }).catch(() => undefined);
  };

  const askPandit = () => {
    onClose();
    openChat();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SwipeBack onBack={onClose}>
        <View style={[styles.root, { paddingTop: insets.top }]}>
          <ScreenHeader
            title={hi ? 'राशिफल' : 'Horoscope'}
            onBack={onClose}
            right={
              today ? (
                <HeaderIconButton onPress={share} label="Share">
                  <ShareIcon size={19} color="#E8590C" />
                </HeaderIconButton>
              ) : null
            }
          />

          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.grid}>
              {RASHIS.map((r) => {
                const active = r.value === rashi.value;
                return (
                  <TouchableOpacity key={r.value} style={[styles.cell, active && styles.cellActive]} onPress={() => setSelected(r.value)} accessibilityRole="button">
                    <Image source={art(`rashi.${r.en.toLowerCase()}`)} style={[styles.picture, { width: thumb, height: thumb }]} />
                    <Text style={[styles.cellName, active && styles.onActive]} numberOfLines={1}>{hi ? r.value : r.en}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {today ? (
              <>
                <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
                  <View style={styles.heroTop}>
                    <Image source={art(`rashi.${rashi.en.toLowerCase()}`)} style={styles.heroPicture} />
                    <Text style={styles.heroTitle}>{hi ? rashi.value : rashi.en}</Text>
                  </View>
                  <Text style={styles.heroText}>{today.prediction}</Text>
                </LinearGradient>
                {today.luckyColor || today.luckyNumber ? (
                  <View style={styles.row}>
                    {today.luckyColor ? (
                      <View style={styles.fact}>
                        <Text style={styles.label}>{hi ? 'शुभ रंग' : 'Lucky colour'}</Text>
                        <Text style={styles.value}>{today.luckyColor}</Text>
                      </View>
                    ) : null}
                    {today.luckyNumber ? (
                      <View style={styles.fact}>
                        <Text style={styles.label}>{hi ? 'शुभ अंक' : 'Lucky number'}</Text>
                        <Text style={styles.value}>{today.luckyNumber}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
                {today.remedy ? (
                  <View style={styles.card}>
                    <Text style={styles.label}>{hi ? 'आज का उपाय' : "Today's remedy"}</Text>
                    <Text style={styles.body}>{today.remedy}</Text>
                  </View>
                ) : null}
              </>
            ) : (
              <View style={styles.card}>
                <Text style={styles.empty}>{hi ? 'आज का राशिफल अभी प्रकाशित नहीं हुआ है।' : "Today's horoscope has not been published yet."}</Text>
                <TouchableOpacity style={styles.button} onPress={askPandit} accessibilityRole="button">
                  <Text style={styles.buttonText}>{hi ? 'पंडित जी से पूछें' : 'Ask Pandit Ji'}</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </SwipeBack>
    </Modal>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FAF6F0' },
  content: { padding: 16, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  cell: { width: '23.5%', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, paddingVertical: 10 },
  cellActive: { backgroundColor: '#F4693A' },
  picture: { borderRadius: 999, backgroundColor: '#FFF1E6', marginBottom: 4 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  heroPicture: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: '#FFFFFF' },
  cellName: { fontSize: 12, fontWeight: '700', color: C.heading },
  onActive: { color: '#FFFFFF' },
  hero: { borderRadius: 26, padding: 20 },
  heroTitle: { flex: 1, fontSize: 24, lineHeight: 34, fontFamily: FONT.heading, color: '#FFFFFF' },
  heroText: { fontSize: 15, lineHeight: 24, color: '#FFFFFF', marginTop: 4 },
  row: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 18 },
  label: { fontSize: 12.5, fontWeight: '700', color: C.mutedText },
  value: { fontSize: 18, lineHeight: 28, fontWeight: '800', color: C.heading },
  body: { fontSize: 14.5, lineHeight: 23, color: C.heading, marginTop: 4 },
  empty: { fontSize: 14, lineHeight: 22, color: C.mutedText, textAlign: 'center' },
  button: { alignSelf: 'center', marginTop: 14, height: 46, paddingHorizontal: 26, borderRadius: 23, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
