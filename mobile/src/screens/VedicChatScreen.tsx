import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Flag, MessagesSquare, RotateCcw, SendHorizontal, ThumbsUp } from 'lucide-react-native';
import { FONT, Text, TextInput } from '../components/ui/Typography';
import { HeaderIconButton, ScreenHeader } from '../components/common/AppHeader';
import { SwipeBack } from '../components/common/SwipeBack';
import { ShareIcon } from '../components/common/AppIcons';
import { useKeyboardInset } from '../hooks/useKeyboardInset';
import { useLanguage } from '../context/LanguageContext';
import { usePanditChat } from '../context/PanditChatContext';
import { api } from '../services/api';
import { THEME } from '../constants/theme';
import type { AssistantAction, AssistantMessage } from '../types/api';

const STARTERS = [
  { en: 'How do I do a simple daily puja at home?', hi: 'घर पर रोज़ की सरल पूजा कैसे करें?' },
  { en: 'What samagri is needed for Satyanarayan Katha?', hi: 'सत्यनारायण कथा में क्या सामग्री लगती है?' },
  { en: 'Which puja is done before moving into a new house?', hi: 'नए घर में प्रवेश से पहले कौन सी पूजा होती है?' },
  { en: 'What is the meaning of the Gayatri Mantra?', hi: 'गायत्री मंत्र का अर्थ क्या है?' },
];

interface Props {
  onBack: () => void;
  onOpenPuja: (slug: string) => void;
  onOpenStore: () => void;
  onOpenKundli: () => void;
}

const failure = (e: unknown) => (e instanceof Error ? e.message : 'Please try again.');

export const VedicChatScreen: React.FC<Props> = ({ onBack, onOpenPuja, onOpenStore, onOpenKundli }) => {
  const hi = useLanguage().language === 'hi';
  const { openChat } = usePanditChat();
  const { inset } = useKeyboardInset();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<AssistantMessage[] | null>(null);
  const [available, setAvailable] = useState(true);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState('');
  const [asking, setAsking] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const data = await api.aiChat();
      setMessages(data.messages);
      setAvailable(data.available);
      setRemaining(data.remaining);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const ask = async (value: string) => {
    const question = value.trim();
    if (question.length < 2 || asking || !messages) return;
    setAsking(question);
    setDraft('');
    try {
      const data = await api.askAi(question, hi ? 'hi' : 'en');
      setMessages((current) => [...(current ?? []), data.question, data.reply]);
      setRemaining(data.remaining);
    } catch (e) {
      setDraft(question);
      Alert.alert(hi ? 'उत्तर नहीं मिला' : 'No answer', failure(e));
    } finally {
      setAsking(null);
    }
  };

  const startOver = () => {
    if (!messages?.length || asking) return;
    Alert.alert(hi ? 'नई बातचीत शुरू करें?' : 'Start a new chat?', undefined, [
      { text: hi ? 'रद्द करें' : 'Cancel', style: 'cancel' },
      {
        text: hi ? 'शुरू करें' : 'Start',
        onPress: () => {
          api
            .resetAiChat()
            .then(() => setMessages([]))
            .catch((e) => Alert.alert(hi ? 'नहीं हो पाया' : 'Could not start', failure(e)));
        },
      },
    ]);
  };

  const rate = async (message: AssistantMessage, feedback: 'helpful' | 'unhelpful') => {
    try {
      await api.rateAiMessage(message.id, feedback);
      setMessages((current) => (current ?? []).map((m) => (m.id === message.id ? { ...m, feedback } : m)));
      if (feedback === 'unhelpful') Alert.alert(hi ? 'रिपोर्ट दर्ज हो गई' : 'Reported', hi ? 'धन्यवाद।' : 'Thank you.');
    } catch (e) {
      Alert.alert(hi ? 'नहीं हो पाया' : 'Could not save', failure(e));
    }
  };

  const share = (m: AssistantMessage) => {
    Share.share({ message: [m.text, m.mantra, m.remedy, 'VedRit'].filter(Boolean).join('\n\n') }).catch(() => undefined);
  };

  const open = (action: AssistantAction) => {
    if (action.type === 'puja') onOpenPuja(action.targetId);
    else if (action.type === 'product') onOpenStore();
    else if (action.type === 'kundli') onOpenKundli();
    else openChat();
  };

  const lastId = messages?.[messages.length - 1]?.id;

  return (
    <View style={styles.root}>
      <SwipeBack onBack={onBack}>
        <ScreenHeader
          title={hi ? 'AI सहायक' : 'AI Assistant'}
          onBack={onBack}
          right={
            <>
              {messages?.length ? (
                <HeaderIconButton onPress={startOver} label={hi ? 'नई बातचीत' : 'New chat'}>
                  <RotateCcw size={18} color={THEME.colors.heading} />
                </HeaderIconButton>
              ) : null}
              <HeaderIconButton onPress={openChat} label={hi ? 'पंडित जी से चैट' : 'Chat with Pandit Ji'}>
                <MessagesSquare size={19} color="#E8590C" />
              </HeaderIconButton>
            </>
          }
        />

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          {messages === null ? (
            failed ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>{hi ? 'पेज नहीं खुल पाया' : 'Could not open this page'}</Text>
                <TouchableOpacity style={styles.retry} onPress={load} accessibilityRole="button">
                  <Text style={styles.retryText}>{hi ? 'फिर कोशिश करें' : 'Try again'}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ActivityIndicator color="#E8590C" style={styles.loader} />
            )
          ) : null}

          {messages?.length === 0 && !asking && available ? (
            <View style={styles.empty}>
              <LinearGradient colors={['#FFB347', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
                <Text style={styles.om}>ॐ</Text>
              </LinearGradient>
              <Text style={styles.emptyTitle}>{hi ? 'क्या जानना चाहते हैं?' : 'What would you like to know?'}</Text>
              <View style={styles.starters}>
                {STARTERS.map((s) => (
                  <TouchableOpacity key={s.en} style={styles.starter} onPress={() => ask(hi ? s.hi : s.en)} accessibilityRole="button">
                    <Text style={styles.starterText}>{hi ? s.hi : s.en}</Text>
                    <ChevronRight size={18} color="#E8590C" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}

          {messages?.map((m) =>
            m.sender === 'user' ? (
              <LinearGradient key={m.id} colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bubble, styles.mine]}>
                <Text style={styles.mineText} selectable>{m.text}</Text>
              </LinearGradient>
            ) : (
              <View key={m.id}>
                <View style={[styles.bubble, styles.theirs]}>
                  <Text style={styles.theirText} selectable>{m.text}</Text>

                  {m.mantra ? (
                    <View style={styles.mantra}>
                      <Text style={styles.mantraText} selectable>{m.mantra}</Text>
                      {m.source ? <Text style={styles.source}>{m.source}</Text> : null}
                    </View>
                  ) : null}

                  {m.remedy ? (
                    <View style={styles.remedy}>
                      <Text style={styles.remedyTitle}>{hi ? 'सरल उपाय' : 'Simple practice'}</Text>
                      <Text style={styles.remedyText} selectable>{m.remedy}</Text>
                    </View>
                  ) : null}

                  {m.action ? (
                    <TouchableOpacity style={styles.action} onPress={() => m.action && open(m.action)} activeOpacity={0.85} accessibilityRole="button">
                      <Text style={styles.actionText} numberOfLines={2}>{m.action.title}</Text>
                      <ChevronRight size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : null}

                  <View style={styles.tools}>
                    <TouchableOpacity style={styles.tool} onPress={() => rate(m, 'helpful')} accessibilityRole="button" accessibilityLabel="Helpful">
                      <ThumbsUp size={16} color={m.feedback === 'helpful' ? '#12936B' : THEME.colors.mutedText} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tool} onPress={() => rate(m, 'unhelpful')} accessibilityRole="button" accessibilityLabel="Report answer">
                      <Flag size={16} color={m.feedback === 'unhelpful' ? '#DC2626' : THEME.colors.mutedText} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tool} onPress={() => share(m)} accessibilityRole="button" accessibilityLabel="Share">
                      <ShareIcon size={16} color={THEME.colors.mutedText} />
                    </TouchableOpacity>
                  </View>
                </View>

                {m.id === lastId && !asking && available
                  ? m.followUps.map((f) => (
                      <TouchableOpacity key={f} style={styles.followUp} onPress={() => ask(f)} accessibilityRole="button">
                        <Text style={styles.followUpText}>{f}</Text>
                      </TouchableOpacity>
                    ))
                  : null}
              </View>
            )
          )}

          {asking ? (
            <>
              <View style={[styles.bubble, styles.mine, styles.pending]}>
                <Text style={styles.mineText}>{asking}</Text>
              </View>
              <View style={[styles.bubble, styles.theirs]}>
                <ActivityIndicator color="#E8590C" />
              </View>
            </>
          ) : null}

          {messages !== null && !available ? (
            <View style={styles.unavailable}>
              <Text style={styles.emptyText}>{hi ? 'AI सहायक अभी उपलब्ध नहीं है।' : 'The AI assistant is not available right now.'}</Text>
              <TouchableOpacity style={styles.retry} onPress={openChat} accessibilityRole="button">
                <Text style={styles.retryText}>{hi ? 'पंडित जी से पूछें' : 'Ask Pandit Ji'}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>

        {available ? (
          <View style={[styles.dock, { paddingBottom: (inset > 0 ? 0 : insets.bottom) + 8, marginBottom: inset }]}>
            <Text style={styles.note}>
              {remaining !== null && remaining <= 3
                ? hi ? `आज ${remaining} प्रश्न बाकी` : `${remaining} questions left today`
                : hi ? 'AI के उत्तर गलत हो सकते हैं। मुहूर्त पंडित जी से पक्का करें।' : 'AI answers can be wrong. Confirm muhurat with Pandit Ji.'}
            </Text>
            <View style={styles.composer}>
              <TextInput
                style={styles.input}
                value={draft}
                onChangeText={setDraft}
                placeholder={hi ? 'अपना प्रश्न लिखें' : 'Type your question'}
                placeholderTextColor={THEME.colors.mutedText}
                multiline
                maxLength={500}
              />
              <TouchableOpacity onPress={() => ask(draft)} disabled={draft.trim().length < 2 || Boolean(asking)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Send">
                <LinearGradient colors={['#FF8A3D', '#F2546A']} style={[styles.send, (draft.trim().length < 2 || Boolean(asking)) && styles.sendOff]}>
                  <SendHorizontal size={22} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </SwipeBack>
    </View>
  );
};

const C = THEME.colors;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#FAF6F0' },
  list: { flexGrow: 1, paddingHorizontal: 16, paddingVertical: 12 },
  loader: { marginTop: 40 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  om: { fontSize: 44, lineHeight: 70, color: '#FFFFFF' },
  emptyTitle: { fontSize: 21, lineHeight: 32, fontFamily: FONT.heading, color: C.heading, marginTop: 14, textAlign: 'center' },
  emptyText: { fontSize: 14, lineHeight: 21, color: C.mutedText, textAlign: 'center' },
  starters: { alignSelf: 'stretch', marginTop: 22, gap: 10 },
  starter: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 15 },
  starterText: { flex: 1, fontSize: 14, lineHeight: 21, fontWeight: '700', color: C.heading },
  retry: { marginTop: 14, height: 46, paddingHorizontal: 26, borderRadius: 23, backgroundColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  retryText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  unavailable: { alignItems: 'center', paddingVertical: 28 },
  bubble: { borderRadius: 22, paddingHorizontal: 15, paddingVertical: 11, marginBottom: 10 },
  mine: { alignSelf: 'flex-end', maxWidth: '82%', borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', maxWidth: '94%', borderBottomLeftRadius: 6, backgroundColor: '#FFFFFF' },
  pending: { backgroundColor: '#F4693A', opacity: 0.6 },
  mineText: { fontSize: 14.5, lineHeight: 22, color: '#FFFFFF' },
  theirText: { fontSize: 14.5, lineHeight: 23, color: C.heading },
  mantra: { marginTop: 10, borderRadius: 16, backgroundColor: '#FFF1E6', padding: 14 },
  mantraText: { fontSize: 15.5, lineHeight: 27, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  source: { fontSize: 11.5, color: C.mutedText, textAlign: 'center', marginTop: 6 },
  remedy: { marginTop: 10, borderRadius: 16, backgroundColor: '#E8F7F0', padding: 14 },
  remedyTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONT.heading, color: '#12936B' },
  remedyText: { fontSize: 13.5, lineHeight: 21, color: C.heading, marginTop: 2 },
  action: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, borderRadius: 23, backgroundColor: '#F4693A', paddingHorizontal: 18, paddingVertical: 10 },
  actionText: { flexShrink: 1, fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  tools: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4, marginTop: 6 },
  tool: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center' },
  followUp: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1.5, borderColor: '#FFD9C2', paddingHorizontal: 14, paddingVertical: 9, marginBottom: 8 },
  followUpText: { fontSize: 13, lineHeight: 20, fontWeight: '700', color: '#C2410C' },
  dock: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 12, paddingTop: 8, elevation: 10 },
  note: { fontSize: 11, lineHeight: 17, color: C.mutedText, textAlign: 'center', marginBottom: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 24, backgroundColor: '#FAF4EC', paddingHorizontal: 18, paddingVertical: 12, fontSize: 14.5, color: C.heading },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.45 },
});
