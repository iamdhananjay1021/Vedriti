import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { THEME } from '../../constants/theme';

interface PujaPreparationAccordionProps {
  steps: string[];
}

export const PujaPreparationAccordion: React.FC<PujaPreparationAccordionProps> = ({ steps }) => (
  <View style={styles.list}>
    {steps.map((step, index) => (
      <View key={index} style={styles.row}>
        <View style={styles.number}>
          <Text style={styles.numberText}>{index + 1}</Text>
        </View>
        <Text style={styles.step}>{step}</Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14 },
  number: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDEBDD', alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 14, fontWeight: '800', color: THEME.colors.deepTerracotta },
  step: { flex: 1, fontSize: 13.5, lineHeight: 20, color: THEME.colors.bodyText },
});
