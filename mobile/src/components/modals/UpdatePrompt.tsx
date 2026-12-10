import React, { useEffect, useState } from 'react';
import { Linking, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Application from 'expo-application';
import * as SecureStore from 'expo-secure-store';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpCircle } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { GradientButton } from '../ui/GradientButton';
import { useAppData } from '../../context/AppDataContext';
import { BRAND_GRADIENT, THEME } from '../../constants/theme';

const DISMISSED_KEY = 'vedrit.update.dismissed';
const STORE_APP = 'market://details?id=in.vedrit.app';
const STORE_WEB = 'https://play.google.com/store/apps/details?id=in.vedrit.app';

const installedBuild = () => Number(Application.nativeBuildVersion) || 0;

export const UpdatePrompt: React.FC = () => {
  const { settings } = useAppData();
  const update = settings?.appUpdate ?? null;
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(DISMISSED_KEY)
      .then((value) => setDismissed(value ? Number(value) : null))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  const outdated = Boolean(update) && (update!.versionCode === 0 || installedBuild() < update!.versionCode);
  const visible = loaded && outdated && (update!.required || dismissed !== update!.revision);
  if (!update || !visible) return null;

  const skip = () => {
    setDismissed(update.revision);
    SecureStore.setItemAsync(DISMISSED_KEY, String(update.revision)).catch(() => undefined);
  };

  const openStore = () => Linking.openURL(STORE_APP).catch(() => Linking.openURL(STORE_WEB));

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={update.required ? undefined : skip}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <LinearGradient colors={BRAND_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
            <ArrowUpCircle size={30} color="#FFFFFF" strokeWidth={2.2} />
          </LinearGradient>
          <Text style={styles.title}>{update.title}</Text>
          {update.message ? <Text style={styles.message}>{update.message}</Text> : null}
          <GradientButton title="Update now" onPress={openStore} style={styles.primary} />
          {update.required ? null : (
            <TouchableOpacity onPress={skip} style={styles.later} accessibilityRole="button">
              <Text style={styles.laterText}>Later</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,10,4,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, alignItems: 'center' },
  icon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontWeight: '800', color: THEME.colors.heading, textAlign: 'center', marginTop: 18 },
  message: { fontSize: 14.5, lineHeight: 21, color: THEME.colors.bodyText, textAlign: 'center', marginTop: 8 },
  primary: { alignSelf: 'stretch', marginTop: 22 },
  later: { paddingVertical: 14, paddingHorizontal: 24, marginTop: 4 },
  laterText: { fontSize: 15, fontWeight: '700', color: THEME.colors.mutedText },
});
