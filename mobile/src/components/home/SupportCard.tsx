import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, MessageCircle, MessagesSquare, Phone } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { SPACE } from '../../constants/ui';
import { useContact } from '../../hooks/useContact';
import { useLanguage } from '../../context/LanguageContext';
import { usePanditChat } from '../../context/PanditChatContext';
import { THEME } from '../../constants/theme';

export const SupportCard: React.FC<{ onAskAssistant: () => void }> = ({ onAskAssistant }) => {
  const contact = useContact();
  const hi = useLanguage().language === 'hi';
  const { openChat } = usePanditChat();

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.title}>{hi ? 'पंडित जी से बात करें' : 'Talk to Pandit Ji'}</Text>
        <TouchableOpacity onPress={openChat} activeOpacity={0.88} style={styles.chat} accessibilityRole="button">
          <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.chatFill}>
            <MessagesSquare size={20} color="#FFFFFF" />
            <Text style={styles.chatText}>{hi ? 'लाइव चैट' : 'Live chat'}</Text>
          </LinearGradient>
        </TouchableOpacity>
        <View style={styles.row}>
          <TouchableOpacity style={[styles.action, styles.call]} onPress={contact.call} accessibilityRole="button">
            <Phone size={18} color="#C2410C" />
            <Text style={[styles.actionText, styles.callText]}>{hi ? 'कॉल करें' : 'Call'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.action, styles.whatsapp]}
            onPress={() => contact.chat('Pranam Pandit Ji, I need guidance regarding puja muhurat.')}
            accessibilityRole="button"
          >
            <MessageCircle size={18} color="#15803D" />
            <Text style={[styles.actionText, styles.whatsappText]}>WhatsApp</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.ask} onPress={onAskAssistant} accessibilityRole="button">
          <Text style={styles.askText}>{hi ? 'AI सहायक से तुरंत पूछें' : 'Ask the AI Assistant'}</Text>
          <ChevronRight size={18} color="#C2410C" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACE.lg },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, padding: 16 },
  title: { fontSize: 18, lineHeight: 28, fontFamily: FONT.heading, color: THEME.colors.heading, textAlign: 'center', marginBottom: 12 },
  chat: { borderRadius: 26, overflow: 'hidden' },
  chatFill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52 },
  chatText: { fontSize: 15.5, fontWeight: '800', color: '#FFFFFF' },
  row: { flexDirection: 'row', gap: 10, marginTop: 10 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 24 },
  call: { backgroundColor: '#FFEBDD' },
  whatsapp: { backgroundColor: '#E3F7E9' },
  actionText: { fontSize: 14, fontWeight: '800' },
  callText: { color: '#C2410C' },
  whatsappText: { color: '#15803D' },
  ask: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 10, height: 44 },
  askText: { fontSize: 13.5, fontWeight: '800', color: '#C2410C' },
});
