import React, { useEffect, useState } from 'react';
import { Alert, StyleProp, StyleSheet, Switch, View, ViewStyle } from 'react-native';
import { Text } from '../ui/Typography';
import { api, Preferences } from '../../services/api';
import { THEME } from '../../constants/theme';

export const ReminderSettings: React.FC<{ hi: boolean; style?: StyleProp<ViewStyle> }> = ({ hi, style }) => {
  const [value, setValue] = useState<Preferences | null>(null);

  useEffect(() => {
    api.preferences().then(setValue).catch(() => undefined);
  }, []);

  if (!value) return null;

  const change = (patch: Partial<Preferences>) => {
    const previous = value;
    setValue({ ...value, ...patch });
    api
      .updatePreferences(patch)
      .then(setValue)
      .catch((e) => {
        setValue(previous);
        Alert.alert('VedRit', e instanceof Error ? e.message : 'Could not save');
      });
  };

  const rows = [
    { key: 'offers' as const, label: hi ? 'ऑफ़र और रिमाइंडर' : 'Offers and reminders' },
    { key: 'whatsapp' as const, label: hi ? 'WhatsApp पर रिमाइंडर' : 'Reminders on WhatsApp' },
  ];

  return (
    <View style={style}>
      {rows.map((row, index) => (
        <View key={row.key} style={[styles.row, index === 0 && styles.border]}>
          <Text style={styles.label}>{row.label}</Text>
          <Switch
            value={value[row.key] && (row.key === 'offers' || value.offers)}
            disabled={row.key === 'whatsapp' && !value.offers}
            onValueChange={(next) => change({ [row.key]: next })}
            trackColor={{ false: '#E8DED2', true: '#FDBA74' }}
            thumbColor={value[row.key] ? THEME.colors.primarySaffron : '#FFFFFF'}
            accessibilityLabel={row.label}
          />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 62, gap: 12 },
  border: { borderBottomWidth: 1, borderBottomColor: '#F3EBE0' },
  label: { flex: 1, fontSize: 15, fontWeight: '600', color: THEME.colors.heading },
});
