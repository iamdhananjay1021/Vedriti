import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, CheckCheck, ImagePlus, Phone, SendHorizontal, X } from 'lucide-react-native';
import { FONT, Text, TextInput } from '../ui/Typography';
import { HeaderIconButton, ScreenHeader } from '../common/AppHeader';
import { SwipeBack } from '../common/SwipeBack';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import { useContact } from '../../hooks/useContact';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../services/api';
import { THEME } from '../../constants/theme';
import { formatDate, formatTime, toIsoDate } from '../../utils/format';
import type { PanditChatMessage } from '../../types/api';

const POLL_MS = 4000;
const PHOTO_SIDE = 1280;

const STARTERS = [
  { en: 'I need a muhurat for a puja', hi: 'मुझे पूजा का मुहूर्त चाहिए' },
  { en: 'Which puja is right for me?', hi: 'मेरे लिए कौन सी पूजा सही रहेगी?' },
  { en: 'I have a question about my kundli', hi: 'मुझे कुंडली के बारे में पूछना है' },
  { en: 'What samagri should I arrange?', hi: 'कौन सी सामग्री जुटानी होगी?' },
];

const clock = (value: string) => {
  const d = new Date(value);
  return formatTime(`${d.getHours()}:${d.getMinutes()}`);
};

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const PanditChatModal: React.FC<Props> = ({ visible, onClose }) => {
  const hi = useLanguage().language === 'hi';
  const contact = useContact();
  const { inset } = useKeyboardInset();
  const [messages, setMessages] = useState<PanditChatMessage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.panditChat();
      setMessages(data.messages);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    load();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [visible, load]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(text);
    setDraft('');
    try {
      const message = await api.sendPanditMessage(text);
      setMessages((current) => [...(current ?? []).filter((m) => m.id !== message.id), message]);
    } catch (e) {
      setDraft(text);
      Alert.alert(hi ? 'संदेश नहीं गया' : 'Message not sent', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSending(null);
    }
  };

  const sendPhoto = async () => {
    if (photo) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
      const asset = result.canceled ? null : result.assets?.[0];
      if (!asset) return;
      setPhoto(asset.uri);
      const context = ImageManipulator.manipulate(asset.uri);
      if (Math.max(asset.width, asset.height) > PHOTO_SIDE) {
        context.resize(asset.width >= asset.height ? { width: PHOTO_SIDE } : { height: PHOTO_SIDE });
      }
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
      const blob = await (await fetch(saved.uri)).blob();
      const message = await api.sendPanditPhoto(blob);
      setMessages((current) => [...(current ?? []).filter((m) => m.id !== message.id), message]);
    } catch (e) {
      Alert.alert(hi ? 'फोटो नहीं गई' : 'Photo not sent', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setPhoto(null);
    }
  };

  const today = toIsoDate(new Date());
  let lastDay = '';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <SwipeBack onBack={onClose}>
          <ScreenHeader
            title={contact.panditName}
            onBack={onClose}
            right={
              <HeaderIconButton onPress={contact.call} label="Call">
                <Phone size={19} color="#E8590C" />
              </HeaderIconButton>
            }
          />

          <ScrollView
            ref={scroll}
            style={styles.flex}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
            onLayout={() => scroll.current?.scrollToEnd({ animated: false })}
          >
            {messages === null ? (
              failed ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>{hi ? 'चैट नहीं खुल पाई' : 'Could not open the chat'}</Text>
                  <TouchableOpacity style={styles.retry} onPress={load} accessibilityRole="button">
                    <Text style={styles.retryText}>{hi ? 'फिर कोशिश करें' : 'Try again'}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <ActivityIndicator color="#E8590C" style={styles.loader} />
              )
            ) : null}

            {messages?.length === 0 && !sending && !photo ? (
              <View style={styles.empty}>
                <LinearGradient colors={['#FFB347', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
                  <Text style={styles.om}>ॐ</Text>
                </LinearGradient>
                <Text style={styles.emptyTitle}>{hi ? 'प्रणाम' : 'Pranam'}</Text>
                <Text style={styles.emptyText}>{hi ? 'अपना प्रश्न लिखें, पंडित जी यहीं उत्तर देंगे।' : 'Write your question. Pandit Ji will reply here.'}</Text>
                <View style={styles.starters}>
                  {STARTERS.map((s) => (
                    <TouchableOpacity key={s.en} style={styles.starter} onPress={() => setDraft(hi ? s.hi : s.en)} accessibilityRole="button">
                      <Text style={styles.starterText}>{hi ? s.hi : s.en}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            {messages?.map((m) => {
              const mine = m.sender === 'USER';
              const day = toIsoDate(new Date(m.createdAt));
              const showDay = day !== lastDay;
              lastDay = day;
              return (
                <View key={m.id}>
                  {showDay ? <Text style={styles.day}>{day === today ? (hi ? 'आज' : 'Today') : formatDate(day)}</Text> : null}
                  {mine ? (
                    <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bubble, styles.mine]}>
                      {m.imageUrl ? (
                        <TouchableOpacity onPress={() => setViewing(m.imageUrl)} activeOpacity={0.9} accessibilityLabel="Open photo">
                          <Image source={{ uri: m.imageUrl }} style={styles.photo} />
                        </TouchableOpacity>
                      ) : null}
                      {m.text ? <Text style={styles.mineText} selectable>{m.text}</Text> : null}
                      <View style={styles.meta}>
                        <Text style={styles.mineTime}>{clock(m.createdAt)}</Text>
                        {m.readAt ? <CheckCheck size={14} color="#FFFFFF" /> : <Check size={14} color="rgba(255,255,255,0.75)" />}
                      </View>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.bubble, styles.theirs]}>
                      {m.imageUrl ? (
                        <TouchableOpacity onPress={() => setViewing(m.imageUrl)} activeOpacity={0.9} accessibilityLabel="Open photo">
                          <Image source={{ uri: m.imageUrl }} style={styles.photo} />
                        </TouchableOpacity>
                      ) : null}
                      {m.text ? <Text style={styles.theirText} selectable>{m.text}</Text> : null}
                      <Text style={styles.theirTime}>{clock(m.createdAt)}</Text>
                    </View>
                  )}
                </View>
              );
            })}

            {photo ? (
              <View style={[styles.bubble, styles.mine, styles.pending]}>
                <Image source={{ uri: photo }} style={styles.photo} />
                <ActivityIndicator color="#FFFFFF" style={StyleSheet.absoluteFill} />
              </View>
            ) : null}

            {sending ? (
              <View style={[styles.bubble, styles.mine, styles.pending]}>
                <Text style={styles.mineText}>{sending}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.composer, { marginBottom: inset }]}>
            <TouchableOpacity style={styles.attach} onPress={sendPhoto} disabled={Boolean(photo)} accessibilityRole="button" accessibilityLabel="Send photo">
              <ImagePlus size={22} color="#E8590C" />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder={hi ? 'संदेश लिखें' : 'Type a message'}
              placeholderTextColor={THEME.colors.mutedText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity onPress={send} disabled={!draft.trim() || Boolean(sending)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Send">
              <LinearGradient colors={['#FF8A3D', '#F2546A']} style={[styles.send, !draft.trim() && styles.sendOff]}>
                <SendHorizontal size={22} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </SwipeBack>
      </SafeAreaView>

      <Modal visible={Boolean(viewing)} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
        <View style={styles.viewer}>
          {viewing ? <Image source={{ uri: viewing }} style={styles.flex} resizeMode="contain" /> : null}
          <TouchableOpacity style={styles.viewerClose} onPress={() => setViewing(null)} accessibilityRole="button" accessibilityLabel="Close">
            <X size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </Modal>
    </Modal>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FAF6F0' },
  list: { flexGrow: 1, paddingHorizontal: 16, paddingVertical: 12 },
  loader: { marginTop: 40 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  om: { fontSize: 44, lineHeight: 70, color: '#FFFFFF' },
  emptyTitle: { fontSize: 22, lineHeight: 32, fontFamily: FONT.heading, color: C.heading, marginTop: 14 },
  emptyText: { fontSize: 14, lineHeight: 21, color: C.mutedText, textAlign: 'center', marginTop: 4 },
  starters: { alignSelf: 'stretch', marginTop: 22, gap: 8 },
  starter: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1.5, borderColor: '#FFD9C2', paddingHorizontal: 16, paddingVertical: 13 },
  starterText: { fontSize: 13.5, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  retry: { marginTop: 14, height: 44, paddingHorizontal: 24, borderRadius: 22, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  retryText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  day: { alignSelf: 'center', fontSize: 11.5, fontWeight: '700', color: C.mutedText, backgroundColor: '#F0E7DB', borderRadius: 999, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 4, marginVertical: 10 },
  bubble: { maxWidth: '82%', borderRadius: 22, paddingHorizontal: 15, paddingVertical: 10, marginBottom: 8 },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', borderBottomLeftRadius: 6, backgroundColor: '#FFFFFF' },
  pending: { backgroundColor: '#F4693A', opacity: 0.6 },
  mineText: { fontSize: 14.5, lineHeight: 21, color: '#FFFFFF' },
  theirText: { fontSize: 14.5, lineHeight: 21, color: C.heading },
  meta: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4, marginTop: 3 },
  mineTime: { fontSize: 10.5, color: 'rgba(255,255,255,0.85)' },
  theirTime: { alignSelf: 'flex-end', fontSize: 10.5, color: C.mutedText, marginTop: 3 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 10 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 24, backgroundColor: '#FAF4EC', paddingHorizontal: 18, paddingVertical: 12, fontSize: 14.5, color: C.heading },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.45 },
  attach: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF1E6', alignItems: 'center', justifyContent: 'center' },
  photo: { width: 220, height: 220, borderRadius: 16, backgroundColor: '#F0E7DB', marginVertical: 2 },
  viewer: { flex: 1, backgroundColor: '#000000' },
  viewerClose: { position: 'absolute', top: 44, right: 18, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
});
