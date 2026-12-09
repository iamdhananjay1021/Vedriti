import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Typography';
import type { TextInput as RNTextInput } from 'react-native';
import { THEME } from '../../constants/theme';

interface Props {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  autoFocus?: boolean;
  hasError?: boolean;
  glass?: boolean;
  onComplete?: (value: string) => void;
}

export const OtpInput = React.forwardRef<RNTextInput, Props>(({ value, onChange, length = 6, autoFocus, hasError, glass, onComplete }, ref) => {
  const inner = useRef<RNTextInput>(null);
  const [focused, setFocused] = useState(false);
  const setRef = (node: RNTextInput | null) => {
    inner.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<RNTextInput | null>).current = node;
  };

  const handleChange = (text: string) => {
    const clean = text.replace(/\D/g, '').slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const active = Math.min(value.length, length - 1);

  return (
    <View>
      <View style={styles.row}>
        {Array.from({ length }).map((_, i) => {
          const char = value[i] || '';
          const isActive = focused && i === active;
          return (
            <View
              key={i}
              style={[
                styles.box,
                glass && styles.boxGlass,
                char ? (glass ? styles.boxGlassFilled : styles.boxFilled) : null,
                isActive && (glass ? styles.boxGlassActive : styles.boxActive),
                hasError && styles.boxError,
              ]}
            >
              <Text style={[styles.digit, glass && styles.digitGlass]}>{char}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={setRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus={autoFocus}
        showSoftInputOnFocus
        caretHidden
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        accessibilityLabel="Verification code"
        style={styles.overlay}
      />
    </View>
  );
});

OtpInput.displayName = 'OtpInput';

const C = THEME.colors;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { borderColor: C.primarySaffron, backgroundColor: C.softSaffronBg },
  boxActive: { borderColor: C.primarySaffron, borderWidth: 2 },
  boxGlass: { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.45)' },
  boxGlassFilled: { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.8)' },
  boxGlassActive: { borderColor: '#FFFFFF', borderWidth: 2 },
  digitGlass: { color: '#FFFFFF' },
  boxError: { borderColor: '#B91C1C' },
  digit: { fontSize: 24, fontWeight: '800', color: C.heading },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, color: 'transparent', fontSize: 1 },
});
