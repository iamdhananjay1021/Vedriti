import React from 'react';
import { View, StyleSheet, TouchableOpacity, Share, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MessageCircle } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { useLanguage } from '../../context/LanguageContext';
import { TODAY_GEETA_SHLOKA } from '../../data/spiritualData';
import { useAppData } from '../../context/AppDataContext';
import { APP_SHARE_URL } from '../../config/api';
import { ShareIcon } from '../common/AppIcons';

export const GeetaSuvicharCard: React.FC = () => {
  const shloka = useAppData().home.geeta ?? TODAY_GEETA_SHLOKA;
  const { language } = useLanguage();
  const hi = language === 'hi';
  const lesson = shloka.lesson.replace(/^जीवन सूत्र:\s*/, '');
  const message = `श्रीमद्भगवद्गीता • अध्याय ${shloka.chapter}, श्लोक ${shloka.verse}\n\n${shloka.sanskrit}\n\nभावार्थ: ${shloka.hindi}\n\n${shloka.lesson ? `${shloka.lesson}\n\n` : ''}VedRit ऐप: ${APP_SHARE_URL}`;

  const share = async () => {
    try {
      await Share.share({ message });
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const shareOnWhatsApp = () => {
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`).catch(share);
  };

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={['#F98B2C', '#E8650F', '#C2410C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={styles.watermark}>ॐ</Text>

      <View style={styles.header}>
        <Text style={styles.title}>{hi ? 'गीता श्लोक' : 'Geeta Shloka'}</Text>
        <View style={styles.versePill}>
          <Text style={styles.verseText}>
            {hi ? 'गीता' : 'Gita'} {shloka.chapter}.{shloka.verse}
          </Text>
        </View>
      </View>

      <Text style={styles.sanskrit}>{shloka.sanskrit}</Text>

      <View style={styles.divider} />

      <Text style={styles.meaning}>{shloka.hindi}</Text>

      {lesson ? (
        <View style={styles.lesson}>
          <Text style={styles.lessonLabel}>{hi ? 'जीवन सूत्र' : 'Life lesson'}</Text>
          <Text style={styles.lessonText}>{lesson}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.shareButton} onPress={share} activeOpacity={0.85} accessibilityRole="button">
          <ShareIcon size={18} color="#C2410C" />
          <Text style={styles.shareText}>{hi ? 'शेयर करें' : 'Share'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.whatsApp}
          onPress={shareOnWhatsApp}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="WhatsApp"
        >
          <MessageCircle size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    borderRadius: 30,
    overflow: 'hidden',
    padding: 20,
  },
  watermark: {
    position: 'absolute',
    right: -18,
    top: 34,
    fontSize: 160,
    lineHeight: 240,
    color: 'rgba(255, 214, 165, 0.07)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  versePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  verseText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF7EA',
  },
  sanskrit: {
    marginTop: 20,
    fontSize: 20,
    lineHeight: 34,
    fontWeight: '700',
    color: '#FFE7C2',
    textAlign: 'center',
  },
  divider: {
    alignSelf: 'center',
    width: 48,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FFE1B5',
    marginVertical: 16,
  },
  meaning: {
    fontSize: 14,
    lineHeight: 23,
    color: 'rgba(255, 255, 255, 0.86)',
    textAlign: 'center',
  },
  lesson: {
    marginTop: 16,
    padding: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  lessonLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF1D6',
    marginBottom: 4,
  },
  lessonText: {
    fontSize: 13,
    lineHeight: 21,
    color: '#FFFFFF',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  shareButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF4E6',
  },
  shareText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#C2410C',
  },
  whatsApp: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1FA855',
  },
});
