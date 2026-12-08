import React from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpen, CalendarCheck, ChevronRight, Mail, MessageCircle, MessagesSquare, Phone } from 'lucide-react-native';
import { FONT, Text } from '../ui/Typography';
import { ScreenHeader } from '../common/AppHeader';
import { SwipeBack } from '../common/SwipeBack';
import { useContact } from '../../hooks/useContact';
import { useLanguage } from '../../context/LanguageContext';
import { useAppData } from '../../context/AppDataContext';
import { usePanditChat } from '../../context/PanditChatContext';
import { THEME } from '../../constants/theme';
import { rupees } from '../../utils/format';

interface SupportModalProps {
  visible: boolean;
  onClose: () => void;
  onBookConsultation: () => void;
  onQuickAnswers: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ visible, onClose, onBookConsultation, onQuickAnswers }) => {
  const contact = useContact();
  const hi = useLanguage().language === 'hi';
  const { settings } = useAppData();
  const { unread, openChat } = usePanditChat();
  const consultation = settings?.consultation;

  const then = (action: () => void) => () => {
    onClose();
    action();
  };

  const rows = [
    ...(consultation?.enabled
      ? [
          {
            key: 'book',
            icon: CalendarCheck,
            bg: '#FFF1E0',
            fg: '#E8730C',
            label: hi ? 'परामर्श बुक करें' : 'Book consultation',
            value: consultation.fee ? rupees(consultation.fee) : '',
            onPress: then(onBookConsultation),
          },
        ]
      : []),
    { key: 'answers', icon: BookOpen, bg: '#EEEDFE', fg: '#5B57D9', label: hi ? 'AI सहायक' : 'AI Assistant', value: '', onPress: then(onQuickAnswers) },
    { key: 'mail', icon: Mail, bg: '#E7F1FE', fg: '#2563EB', label: hi ? 'ईमेल' : 'Email', value: contact.email, onPress: contact.mail },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <SwipeBack onBack={onClose}>
          <ScreenHeader title={hi ? 'संपर्क करें' : 'Contact'} onBack={onClose} />
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <LinearGradient colors={['#FFB347', '#FF7A45', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <View style={styles.ring} />
              <View style={styles.avatar}>
                <Text style={styles.om}>ॐ</Text>
              </View>
              <Text style={styles.name}>{contact.panditName}</Text>
              {settings?.panditTitle ? <Text style={styles.title}>{settings.panditTitle}</Text> : null}
              <TouchableOpacity style={styles.chat} onPress={then(openChat)} activeOpacity={0.88} accessibilityRole="button">
                <MessagesSquare size={20} color="#C2410C" />
                <Text style={styles.chatText}>{hi ? 'लाइव चैट' : 'Live chat'}</Text>
                {unread > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            </LinearGradient>

            <View style={styles.tiles}>
              <TouchableOpacity style={[styles.tile, styles.callTile]} onPress={contact.call} activeOpacity={0.88} accessibilityRole="button">
                <View style={styles.tileIcon}>
                  <Phone size={22} color="#E8590C" />
                </View>
                <Text style={styles.tileLabel}>{hi ? 'कॉल करें' : 'Call'}</Text>
                {contact.phone ? <Text style={styles.tileValue} numberOfLines={1}>{contact.phone}</Text> : null}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tile, styles.whatsappTile]}
                onPress={() => contact.chat('Pranam Pandit Ji, I would like guidance.')}
                activeOpacity={0.88}
                accessibilityRole="button"
              >
                <View style={styles.tileIcon}>
                  <MessageCircle size={22} color="#16A34A" />
                </View>
                <Text style={styles.tileLabel}>WhatsApp</Text>
                {contact.whatsapp ? <Text style={styles.tileValue} numberOfLines={1}>{contact.whatsapp}</Text> : null}
              </TouchableOpacity>
            </View>

            <View style={styles.list}>
              {rows.map((row, index) => {
                const Icon = row.icon;
                return (
                  <TouchableOpacity key={row.key} style={[styles.row, index < rows.length - 1 && styles.rowBorder]} onPress={row.onPress} accessibilityRole="button">
                    <View style={[styles.rowIcon, { backgroundColor: row.bg }]}>
                      <Icon size={19} color={row.fg} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.rowLabel}>{row.label}</Text>
                      {row.value ? <Text style={styles.rowValue} numberOfLines={1}>{row.value}</Text> : null}
                    </View>
                    <ChevronRight size={20} color="#B4A697" />
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </SwipeBack>
      </SafeAreaView>
    </Modal>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FAF6F0' },
  body: { padding: 16 },
  hero: { alignItems: 'center', borderRadius: 30, padding: 22, overflow: 'hidden' },
  ring: { position: 'absolute', right: -60, top: -70, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.16)' },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  om: { fontSize: 38, lineHeight: 60, color: '#E8590C' },
  name: { fontSize: 22, lineHeight: 32, fontFamily: FONT.heading, color: '#FFFFFF', marginTop: 10 },
  title: { fontSize: 13.5, color: '#FFFFFF', textAlign: 'center' },
  chat: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54, borderRadius: 27, backgroundColor: '#FFFFFF', marginTop: 18 },
  chatText: { fontSize: 16, fontWeight: '800', color: '#C2410C' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, borderRadius: 26, padding: 16 },
  callTile: { backgroundColor: '#FFEBDD' },
  whatsappTile: { backgroundColor: '#E3F7E9' },
  tileIcon: { width: 46, height: 46, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tileLabel: { fontSize: 16, lineHeight: 24, fontFamily: FONT.heading, color: C.heading },
  tileValue: { fontSize: 12.5, color: '#6E6053' },
  list: { backgroundColor: '#FFFFFF', borderRadius: 24, paddingHorizontal: 16, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#F3EBE0' },
  rowIcon: { width: 40, height: 40, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 14.5, fontWeight: '700', color: C.heading },
  rowValue: { fontSize: 12.5, color: C.mutedText, marginTop: 1 },
});
