import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, MessageCircle, Phone } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { displayNumber, useContact } from '../../hooks/useContact';
import { useLanguage } from '../../context/LanguageContext';
import { onCallSheet } from '../../services/callSheet';
import { THEME } from '../../constants/theme';

export const CallSheet: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const contact = useContact();
  const hi = useLanguage().language === 'hi';
  const insets = useSafeAreaInsets();

  useEffect(() => onCallSheet(() => setVisible(true)), []);

  const then = (action: () => void) => () => {
    setVisible(false);
    action();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
      <Pressable style={styles.backdrop} onPress={() => setVisible(false)} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.handle} />
        <Text style={styles.name}>{contact.panditName}</Text>
        <Text style={styles.number} selectable>{displayNumber(contact.phone)}</Text>

        <TouchableOpacity onPress={then(contact.dial)} activeOpacity={0.88} style={styles.call} accessibilityRole="button">
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.callFill}>
            <Phone size={20} color="#FFFFFF" />
            <Text style={styles.callText}>{hi ? 'कॉल करें' : 'Call now'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        {contact.whatsapp ? (
          <TouchableOpacity style={[styles.row, styles.whatsapp]} onPress={then(() => contact.chat('Pranam Pandit Ji'))} accessibilityRole="button">
            <MessageCircle size={20} color="#15803D" />
            <View style={styles.flex}>
              <Text style={styles.rowLabel}>WhatsApp</Text>
              <Text style={styles.rowValue}>{displayNumber(contact.whatsapp)}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={[styles.row, styles.mail]} onPress={then(contact.mail)} accessibilityRole="button">
          <Mail size={20} color="#2563EB" />
          <View style={styles.flex}>
            <Text style={styles.rowLabel}>{hi ? 'ईमेल' : 'Email'}</Text>
            <Text style={styles.rowValue} numberOfLines={1}>{contact.email}</Text>
          </View>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,10,5,0.45)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 18, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#E7DCCD', marginBottom: 14 },
  name: { fontSize: 15, lineHeight: 24, fontFamily: FONT.heading, color: THEME.colors.mutedText, textAlign: 'center' },
  number: { fontSize: 28, lineHeight: 40, fontWeight: '900', color: THEME.colors.heading, textAlign: 'center' },
  call: { borderRadius: 27, overflow: 'hidden', marginTop: 16 },
  callFill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54 },
  callText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 12, marginTop: 10 },
  whatsapp: { backgroundColor: '#E3F7E9' },
  mail: { backgroundColor: '#E7F1FE' },
  rowLabel: { fontSize: 12, color: THEME.colors.mutedText },
  rowValue: { fontSize: 15, fontWeight: '800', color: THEME.colors.heading },
});
