import React from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, TextInputProps, TextProps, TextStyle } from 'react-native';

export const FONT = {
  inter: 'Inter_400Regular',
  interItalic: 'Inter_400Regular_Italic',
  interMedium: 'Inter_500Medium',
  interSemi: 'Inter_600SemiBold',
  robotoBold: 'Roboto_700Bold',
  robotoBlack: 'Roboto_900Black',
  hind: 'Hind_400Regular',
  hindMedium: 'Hind_500Medium',
  hindSemi: 'Hind_600SemiBold',
  hindBold: 'Hind_700Bold',
  heading: 'Poppins_600SemiBold',
  brand: 'Poppins_800ExtraBold',
};

const DEVANAGARI = /[ऀ-ॿ]/;

const hasHindi = (node: React.ReactNode): boolean => {
  if (typeof node === 'string') return DEVANAGARI.test(node);
  if (Array.isArray(node)) return node.some(hasHindi);
  return false;
};

const resolve = (style: unknown, hindi: boolean) => {
  const flat = (StyleSheet.flatten(style as never) || {}) as TextStyle;
  if (flat.fontFamily === FONT.brand || flat.fontFamily === FONT.heading) return flat;
  const { fontWeight, fontStyle, ...rest } = flat;
  const weight = fontWeight === 'bold' ? 700 : Number(fontWeight ?? 400) || 400;

  if (hindi) {
    const family = weight >= 700 ? FONT.hindBold : weight >= 600 ? FONT.hindSemi : weight >= 500 ? FONT.hindMedium : FONT.hind;
    const size = rest.fontSize ?? 14;
    const lineHeight = rest.lineHeight ? Math.max(rest.lineHeight, Math.round(size * 1.5)) : undefined;
    return { ...rest, ...(lineHeight ? { lineHeight } : {}), letterSpacing: 0, fontFamily: family } as TextStyle;
  }

  let family = FONT.inter;
  if (weight >= 900) family = FONT.robotoBlack;
  else if (weight >= 700) family = FONT.robotoBold;
  else if (weight >= 600) family = FONT.interSemi;
  else if (weight >= 500) family = FONT.interMedium;
  else if (fontStyle === 'italic') family = FONT.interItalic;
  return { ...rest, fontFamily: family } as TextStyle;
};

export const Text = React.forwardRef<RNText, TextProps>(({ style, children, ...rest }, ref) => (
  <RNText ref={ref} {...rest} style={resolve(style, hasHindi(children))}>
    {children}
  </RNText>
));
Text.displayName = 'Text';

export const TextInput = React.forwardRef<RNTextInput, TextInputProps>(({ style, ...rest }, ref) => (
  <RNTextInput ref={ref} {...rest} style={resolve(style, DEVANAGARI.test(`${rest.value || ''}${rest.value ? '' : rest.placeholder || ''}`))} />
));
TextInput.displayName = 'TextInput';
