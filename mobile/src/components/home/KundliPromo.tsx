import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight, Orbit } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { SPACE } from '../../constants/ui';
import { useLanguage } from '../../context/LanguageContext';

export const KundliPromo: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const { language } = useLanguage();
  const title = language === 'hi' ? 'अपनी कुंडली दिखाएँ' : 'Get your kundli reviewed';
  return (
    <View style={styles.wrap}>
      <TouchableOpacity activeOpacity={0.92} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
        <LinearGradient colors={['#FFB347', '#FF7A45', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
          <View style={styles.ghost}>
            <Orbit size={170} color="rgba(255,255,255,0.14)" strokeWidth={1} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.go}>
            <ArrowUpRight size={22} color="#E8590C" strokeWidth={2.6} />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACE.lg },
  card: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.md, minHeight: 132, borderRadius: 30, padding: 20, overflow: 'hidden' },
  ghost: { position: 'absolute', right: -30, top: -40 },
  title: { flex: 1, color: '#FFFFFF', fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5 },
  go: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
