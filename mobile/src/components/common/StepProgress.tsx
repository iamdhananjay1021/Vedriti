import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  step: number;
  total: number;
}

export const StepProgress: React.FC<Props> = ({ step, total }) => (
  <View style={styles.row} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: total, now: step }}>
    {Array.from({ length: total }, (_, index) => (
      <View key={index} style={styles.segment}>
        {index < step ? <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill} /> : null}
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 4 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#F1E4D4', overflow: 'hidden' },
  fill: { flex: 1 },
});
