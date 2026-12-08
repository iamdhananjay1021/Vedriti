import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FONT, Text } from '../ui/Typography';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';
import { rupees } from '../../utils/format';

interface BookingBottomBarProps {
  price: number;
  packageName: string;
  onBookPress: () => void;
  disabled?: boolean;
}

export const BookingBottomBar: React.FC<BookingBottomBarProps> = ({ price, packageName, onBookPress, disabled = false }) => {
  const insets = useSafeAreaInsets();
  const hi = useLanguage().language === 'hi';

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 16) }]}>
      <View style={styles.bar}>
        <View style={styles.flex}>
          <Text style={styles.price}>{rupees(price)}</Text>
          <Text style={styles.name} numberOfLines={1}>{packageName}</Text>
        </View>
        <TouchableOpacity
          onPress={onBookPress}
          disabled={disabled}
          activeOpacity={0.85}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel={`Book this puja for ${rupees(price)}`}
        >
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill}>
            <Text style={styles.buttonText}>{hi ? 'बुक करें' : 'Book now'}</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.6} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 12, backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 12, shadowColor: '#7C2D12', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: -4 } },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { fontSize: 22, lineHeight: 30, fontFamily: FONT.heading, color: THEME.colors.heading },
  name: { fontSize: 11.5, color: THEME.colors.mutedText },
  button: { borderRadius: 27, overflow: 'hidden' },
  fill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, paddingHorizontal: 30 },
  buttonText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
});
