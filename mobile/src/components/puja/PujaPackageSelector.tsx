import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';
import { PujaPackage } from '../../data/mockData';
import { rupees } from '../../utils/format';

interface PujaPackageSelectorProps {
  packages: {
    panditOnly: PujaPackage;
    panditWithSamagri: PujaPackage;
  };
  selectedPackageId: 'pandit-only' | 'pandit-samagri';
  onSelectPackage: (pkg: PujaPackage) => void;
}

export const PujaPackageSelector: React.FC<PujaPackageSelectorProps> = ({ packages, selectedPackageId, onSelectPackage }) => {
  const hi = useLanguage().language === 'hi';
  const options = [packages.panditOnly, packages.panditWithSamagri].filter((p) => p.enabled);

  return (
    <View>
      <Text style={styles.title}>{hi ? 'पैकेज चुनें' : 'Choose package'}</Text>
      {options.map((pkg) => {
        const selected = selectedPackageId === pkg.id;
        return (
          <TouchableOpacity
            key={pkg.id}
            onPress={() => onSelectPackage(pkg)}
            activeOpacity={0.9}
            style={[styles.card, selected && styles.active]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${pkg.name}, ${rupees(pkg.price)}`}
          >
            <View style={styles.header}>
              <View style={styles.flex}>
                <Text style={styles.name}>{pkg.name}</Text>
                <Text style={styles.price}>{rupees(pkg.price)}</Text>
              </View>
              <View style={[styles.radio, selected && styles.radioActive]}>
                {selected ? <Check size={16} color="#FFFFFF" strokeWidth={3} /> : null}
              </View>
            </View>
            {selected ? (
              <View style={styles.features}>
                {pkg.features.map((feature, index) => (
                  <View key={index} style={styles.featureRow}>
                    <View style={styles.featureTick}>
                      <Check size={11} color="#FFFFFF" strokeWidth={3.4} />
                    </View>
                    <Text style={styles.feature}>{feature}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 19, lineHeight: 28, fontFamily: FONT.heading, color: THEME.colors.heading, marginBottom: 10 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, marginBottom: 10, borderWidth: 2, borderColor: '#FFFFFF' },
  active: { backgroundColor: '#FFF6F0', borderColor: '#FF7A45' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 15, fontWeight: '700', color: THEME.colors.heading },
  price: { fontSize: 22, lineHeight: 32, fontFamily: FONT.heading, color: '#E8590C', marginTop: 2 },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#E2D5C5', alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: '#F4693A', borderColor: '#F4693A' },
  features: { marginTop: 12, paddingTop: 12, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#FFD2BA', gap: 9 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  featureTick: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#16A571', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  feature: { flex: 1, fontSize: 13.5, lineHeight: 20, color: THEME.colors.bodyText },
});
