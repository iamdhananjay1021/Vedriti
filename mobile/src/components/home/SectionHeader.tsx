import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { THEME } from '../../constants/theme';
import { SPACE, TYPE } from '../../constants/ui';

interface Props {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const SectionHeader: React.FC<Props> = ({ title, subtitle, actionLabel, onAction }) => (
  <View style={styles.row}>
    <View style={styles.text}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {actionLabel && onAction ? (
      <TouchableOpacity onPress={onAction} hitSlop={8} style={styles.action} accessibilityRole="button" accessibilityLabel={actionLabel}>
        <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.6} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACE.lg, marginBottom: SPACE.md, marginTop: SPACE.sm },
  text: { flex: 1, paddingRight: SPACE.md },
  title: { fontSize: 20, lineHeight: 30, fontFamily: FONT.heading, color: THEME.colors.heading },
  subtitle: { ...TYPE.caption, marginTop: 2 },
  action: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
});
