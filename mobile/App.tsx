import React, { useCallback, useEffect, useState, useRef } from 'react';
import { BackHandler, Modal, StyleSheet, View } from 'react-native';
import { Text } from './src/components/ui/Typography';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { useFonts, Inter_400Regular, Inter_400Regular_Italic, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Roboto_700Bold, Roboto_900Black } from '@expo-google-fonts/roboto';
import { Hind_400Regular, Hind_500Medium, Hind_600SemiBold, Hind_700Bold } from '@expo-google-fonts/hind';
import { Poppins_600SemiBold, Poppins_800ExtraBold } from '@expo-google-fonts/poppins';

import { BottomTabBar, TabId } from './src/components/navigation/BottomTabBar';
import { HomeScreen } from './src/screens/HomeScreen';
import { PujasScreen } from './src/screens/PujasScreen';
import { PujaDetailScreen } from './src/screens/PujaDetailScreen';
import { StoreScreen } from './src/screens/StoreScreen';
import { KundliScreen } from './src/screens/KundliScreen';
import { AccountScreen, AccountSection } from './src/screens/AccountScreen';
import { VedicChatScreen } from './src/screens/VedicChatScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { ProfileSetupScreen } from './src/screens/ProfileSetupScreen';
import { ProfileOnboardingScreen } from './src/screens/ProfileOnboardingScreen';
import * as SecureStore from 'expo-secure-store';
import { onProfileRequired } from './src/services/api';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AppDataProvider, useAppData } from './src/context/AppDataContext';
import { CartProvider, useCart } from './src/context/CartContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { InboxProvider } from './src/context/InboxContext';
import { PanditChatProvider, usePanditChat } from './src/context/PanditChatContext';
import { onPushOpened, registerPush } from './src/services/push';
import { ItemTarget, onTarget, setSignedIn, startLinks, trackItem } from './src/services/attribution';
import { BookingModal, BookingRequest } from './src/components/booking/BookingModal';
import { CartModal } from './src/components/store/CartModal';
import { SupportModal } from './src/components/modals/SupportModal';
import { CallSheet } from './src/components/modals/CallSheet';
import { Button } from './src/components/ui';
import { THEME } from './src/constants/theme';

import { Puja, PujaPackage } from './src/data/mockData';

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_SPLASH_MS = 1600;

function MainApp() {
  const { kits, pujas } = useAppData();
  const { syncWithCatalog } = useCart();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activePujaDetail, setActivePujaDetail] = useState<Puja | null>(null);
  const [bookingRequest, setBookingRequest] = useState<BookingRequest | null>(null);
  const [cartVisible, setCartVisible] = useState(false);
  const [supportVisible, setSupportVisible] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [accountSection, setAccountSection] = useState<AccountSection | null>(null);

  const [target, setTarget] = useState<ItemTarget | null>(null);
  const [storeSlug, setStoreSlug] = useState<string | null>(null);
  const clearStoreSlug = useCallback(() => setStoreSlug(null), []);

  const { openChat } = usePanditChat();
  const visited = useRef(new Set<TabId>()).current;
  visited.add(activeTab);

  useEffect(() => {
    syncWithCatalog(kits);
  }, [kits, syncWithCatalog]);

  const handleTabChange = useCallback((tab: TabId) => {
    setActivePujaDetail(null);
    setAccountSection(null);
    setActiveTab(tab);
  }, []);

  const openAccount = useCallback(
    (section: AccountSection) => {
      handleTabChange('account');
      setAccountSection(section);
    },
    [handleTabChange]
  );

  useEffect(() => {
    registerPush();
    setSignedIn(true);
    const stop = onTarget(setTarget);
    return () => {
      stop();
      setSignedIn(false);
    };
  }, []);

  useEffect(() => {
    if (!target) return;
    const isPuja = target.itemType === 'puja';
    if (!(isPuja ? pujas : kits).length) return;
    setBookingRequest(null);
    setCartVisible(false);
    handleTabChange(isPuja ? 'pujas' : 'store');
    if (isPuja) setActivePujaDetail(pujas.find((p) => p.slug === target.slug) ?? null);
    else setStoreSlug(target.slug);
    if (target.followUpId) trackItem('link_open', target.itemType, target.slug, target.followUpId);
    setTarget(null);
  }, [target, pujas, kits, handleTabChange]);

  const viewedPuja = activePujaDetail?.slug;
  useEffect(() => {
    if (viewedPuja) trackItem('puja_view', 'puja', viewedPuja);
  }, [viewedPuja]);

  useEffect(
    () =>
      onPushOpened((type) => {
        if (type === 'chat') openChat();
        else openAccount(type === 'booking' ? 'bookings' : type === 'order' ? 'orders' : 'kundli');
      }),
    [openChat, openAccount]
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activePujaDetail) {
        setActivePujaDetail(null);
        return true;
      }
      if (activeTab === 'account' && accountSection) {
        setAccountSection(null);
        return true;
      }
      if (activeTab !== 'home') {
        handleTabChange('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activePujaDetail, activeTab, accountSection, handleTabChange]);

  const handleBookFromDetail = (puja: Puja, pkg: PujaPackage) => {
    setBookingRequest({
      serviceType: 'PUJA',
      puja,
      packageType: pkg.id === 'pandit-samagri' ? 'WITH_SAMAGRI' : 'PANDIT_ONLY',
    });
  };

  const bookAppointment = () => setBookingRequest({ serviceType: 'CONSULTATION' });
  const showBookings = () => openAccount('bookings');

  const keep = (tab: TabId, screen: React.ReactNode) =>
    visited.has(tab) ? <View style={!activePujaDetail && activeTab === tab ? styles.contentContainer : styles.hidden}>{screen}</View> : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.contentContainer}>
        {keep(
          'home',
          <HomeScreen
            focused={!activePujaDetail && activeTab === 'home'}
            onSelectPuja={setActivePujaDetail}
            onNavigateTab={handleTabChange}
            onBookAppointment={bookAppointment}
            onOpenBookings={showBookings}
          />
        )}
        {keep('pujas', <PujasScreen onSelectPuja={setActivePujaDetail} onNotificationPress={showBookings} />)}
        {keep('store', <StoreScreen onOpenCart={() => setCartVisible(true)} onNotificationPress={showBookings} openSlug={storeSlug} onOpened={clearStoreSlug} />)}

        {activePujaDetail ? (
          <PujaDetailScreen
            puja={activePujaDetail}
            onBackPress={() => setActivePujaDetail(null)}
            onBookPuja={handleBookFromDetail}
          />
        ) : (
          <>
            {activeTab === 'kundli' && (
              <KundliScreen
                onViewRequests={() => openAccount('kundli')}
                onNotificationPress={showBookings}
                onNavigateStore={() => setActiveTab('store')}
              />
            )}

            {activeTab === 'account' && (
              <AccountScreen
                section={accountSection}
                onSectionChange={setAccountSection}
                onEditProfile={() => setEditingProfile(true)}
                onContactSupport={() => setSupportVisible(true)}
                onBookPuja={() => handleTabChange('pujas')}
                onShop={() => handleTabChange('store')}
              />
            )}

            {activeTab === 'chat' && (
              <VedicChatScreen
                onBack={() => handleTabChange('home')}
                onOpenPuja={(slug) => {
                  const puja = pujas.find((p) => p.slug === slug);
                  if (puja) setActivePujaDetail(puja);
                  else handleTabChange('pujas');
                }}
                onOpenStore={() => handleTabChange('store')}
                onOpenKundli={() => handleTabChange('kundli')}
              />
            )}
          </>
        )}
      </View>

      {!activePujaDetail && activeTab !== 'chat' ? <BottomTabBar activeTab={activeTab} onTabChange={handleTabChange} /> : null}

      <BookingModal request={bookingRequest} onClose={() => setBookingRequest(null)} onViewBookings={showBookings} />
      <CartModal visible={cartVisible} onClose={() => setCartVisible(false)} onViewOrders={() => openAccount('orders')} />
      <SupportModal
        visible={supportVisible}
        onClose={() => setSupportVisible(false)}
        onBookConsultation={bookAppointment}
        onQuickAnswers={() => handleTabChange('chat')}
      />
      <CallSheet />
      <Modal visible={editingProfile} animationType="slide" onRequestClose={() => setEditingProfile(false)}>
        <ProfileSetupScreen mode="edit" onDone={() => setEditingProfile(false)} />
      </Modal>
    </SafeAreaView>
  );
}

function OfflineScreen() {
  const { retry, logout } = useAuth();
  return (
    <View style={styles.center}>
      <Text style={styles.om}>ॐ</Text>
      <Text style={styles.offlineTitle}>Can't reach VedRit</Text>
      <Text style={styles.offlineText}>Please check your internet connection and try again.</Text>
      <Button title="Try again" onPress={retry} style={styles.offlineBtn} />
      <Button title="Logout" variant="ghost" onPress={logout} />
    </View>
  );
}

function Root() {
  const { status, user } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_400Regular_Italic, Inter_500Medium, Inter_600SemiBold, Roboto_700Bold, Roboto_900Black, Hind_400Regular, Hind_500Medium, Hind_600SemiBold, Hind_700Bold, Poppins_600SemiBold, Poppins_800ExtraBold });
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [skipped, setSkipped] = useState<boolean | null>(null);
  const userId = user?.id;
  const skipKey = userId ? `vedrit.profile.skip.${userId}` : null;

  useEffect(() => {
    if (!skipKey) {
      setSkipped(null);
      return;
    }
    SecureStore.getItemAsync(skipKey)
      .then((v) => setSkipped(v === '1'))
      .catch(() => setSkipped(false));
  }, [skipKey]);

  useEffect(() => {
    onProfileRequired(() => {
      setSkipped(false);
      if (skipKey) SecureStore.deleteItemAsync(skipKey).catch(() => undefined);
    });
    return () => onProfileRequired(null);
  }, [skipKey]);

  const skipProfile = () => {
    setSkipped(true);
    if (skipKey) SecureStore.setItemAsync(skipKey, '1').catch(() => undefined);
  };

  useEffect(() => {
    startLinks();
  }, []);

  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {});
    const t = setTimeout(() => setMinSplashDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  if (status === 'loading' || !minSplashDone || (!fontsLoaded && !fontError)) return <SplashScreen />;
  if (status === 'offline') return <OfflineScreen />;
  if (status === 'signedOut' || !user) return <LoginScreen />;
  if (!user.profileCompleted && skipped === null) return <SplashScreen />;
  if (!user.profileCompleted && skipped !== true) return <ProfileOnboardingScreen onSkip={skipProfile} />;
  return (
    <InboxProvider>
      <PanditChatProvider>
        <MainApp />
      </PanditChatProvider>
    </InboxProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <AppDataProvider>
          <CartProvider>
            <LanguageProvider>
              <Root />
            </LanguageProvider>
          </CartProvider>
        </AppDataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.primaryBg,
  },
  contentContainer: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: THEME.colors.primaryBg },
  om: { fontSize: 56, color: THEME.colors.primarySaffron },
  offlineTitle: { fontSize: 20, fontWeight: '800', color: THEME.colors.heading, marginTop: 8 },
  offlineText: { fontSize: 14, color: THEME.colors.bodyText, textAlign: 'center', marginTop: 6 },
  offlineBtn: { alignSelf: 'stretch', marginTop: 20 },
});
