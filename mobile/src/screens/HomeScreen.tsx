import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/ui/Typography';
import { AppBackground } from '../components/common/AppBackground';
import { AppHeader } from '../components/common/AppHeader';
import { AnnouncementStrip } from '../components/home/AnnouncementStrip';
import { BannerCarousel } from '../components/home/BannerCarousel';
import { QuickActions } from '../components/home/QuickActions';
import { NextBookingCard } from '../components/home/NextBookingCard';
import { PanchangCard } from '../components/home/PanchangCard';
import { GeetaSuvicharCard } from '../components/home/GeetaSuvicharCard';
import { VratFestivalTracker } from '../components/home/VratFestivalTracker';
import { ReviewsRail } from '../components/home/ReviewsRail';
import { KundliPromo } from '../components/home/KundliPromo';
import { PopularPujas } from '../components/home/PopularPujas';
import { KitRail } from '../components/home/KitRail';
import { PanditHero } from '../components/home/PanditHero';
import { SupportCard } from '../components/home/SupportCard';
import { ChatFloatingButton } from '../components/chat/ChatFloatingButton';
import { VirtualMandirModal } from '../components/mandir/VirtualMandirModal';
import { SmartJapaModal } from '../components/japa/SmartJapaModal';
import { DailyRashifalModal } from '../components/home/DailyRashifalModal';
import { AartiSangrahModal } from '../components/aarti/AartiSangrahModal';
import { SPACE } from '../constants/ui';
import { THEME } from '../constants/theme';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import type { Puja } from '../data/mockData';
import type { ApiBanner } from '../types/api';
import type { TabId } from '../components/navigation/BottomTabBar';

interface HomeScreenProps {
  onSelectPuja: (puja: Puja) => void;
  onNavigateTab: (tab: TabId) => void;
  onBookAppointment: () => void;
  onOpenBookings: () => void;
  focused?: boolean;
  onChatPress?: () => void;
}

const Block: React.FC<{ order: number; children: React.ReactNode }> = ({ order, children }) => {
  const [height, setHeight] = useState(0);
  return (
    <View style={height > 0 ? styles.block : undefined}>
      <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>{children}</View>
    </View>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectPuja,
  onNavigateTab,
  onBookAppointment,
  onOpenBookings,
  focused,
  onChatPress,
}) => {
  const { home, pujas, loading, refresh } = useAppData();
  const { user } = useAuth();
  const { sections } = home;

  const [mandirModalOpen, setMandirModalOpen] = useState(false);
  const [japaModalOpen, setJapaModalOpen] = useState(false);
  const [rashifalModalOpen, setRashifalModalOpen] = useState(false);
  const [aartiModalOpen, setAartiModalOpen] = useState(false);

  const openBanner = useCallback(
    (banner: ApiBanner) => {
      switch (banner.targetType) {
        case 'PUJAS':
          return onNavigateTab('pujas');
        case 'PUJA': {
          const puja = pujas.find((p) => p.slug === banner.targetRef);
          return puja ? onSelectPuja(puja) : onNavigateTab('pujas');
        }
        case 'STORE':
          return onNavigateTab('store');
        case 'KUNDLI':
          return onNavigateTab('kundli');
        case 'APPOINTMENT':
          return onBookAppointment();
        default:
          return undefined;
      }
    },
    [pujas, onNavigateTab, onSelectPuja, onBookAppointment]
  );

  const handleSelectVratPuja = (pujaSlug: string) => {
    const puja = pujas.find((p) => p.slug === pujaSlug);
    if (puja) {
      onSelectPuja(puja);
    } else {
      onNavigateTab('pujas');
    }
  };

  const renderers: Record<string, () => React.ReactNode> = {
    banners: () => <BannerCarousel banners={home.banners} onPressBanner={openBanner} />,
    panchang: () => (home.panchang ? <PanchangCard panchang={home.panchang} /> : null),
    quickActions: () => (
      <QuickActions
        order={home.quickActions}
        onBookPujaPress={() => onNavigateTab('pujas')}
        onAppointmentPress={onBookAppointment}
        onKundliPress={() => onNavigateTab('kundli')}
        onStorePress={() => onNavigateTab('store')}
        onMandirPress={() => setMandirModalOpen(true)}
        onJapaPress={() => setJapaModalOpen(true)}
        onRashifalPress={() => setRashifalModalOpen(true)}
        onAartiPress={() => setAartiModalOpen(true)}
      />
    ),
    nextBooking: () => <NextBookingCard onPress={onOpenBookings} focused={focused} />,
    pandit: () => <PanditHero onBookAppointment={onBookAppointment} />,
    popularPujas: () => <PopularPujas onSelectPuja={onSelectPuja} onViewAllPress={() => onNavigateTab('pujas')} />,
    vrat: () => <VratFestivalTracker onSelectVratPuja={handleSelectVratPuja} />,
    kits: () => <KitRail onViewAll={() => onNavigateTab('store')} />,
    kundli: () => <KundliPromo onPress={() => onNavigateTab('kundli')} />,
    geeta: () => <GeetaSuvicharCard />,
    testimonials: () => <ReviewsRail />,
    support: () => <SupportCard onAskAssistant={() => onNavigateTab('chat')} />,
  };

  const visible = home.sectionOrder.filter((key) => renderers[key] && sections[key] !== false);

  return (
    <AppBackground variant="golden">
      <AppHeader
        isHome
        onProfilePress={() => onNavigateTab('account')}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      >
        {home.announcement ? (
          <Block order={0}>
            <AnnouncementStrip text={home.announcement} />
          </Block>
        ) : null}

        {visible.map((key, i) => (
          <Block key={key} order={i + 1}>
            {renderers[key]()}
          </Block>
        ))}

        {/* Minimal Sacred Brand Signature */}
        <View style={styles.brandFooter}>
          <Text style={styles.brandFooterOm}>ॐ</Text>
          <Text style={styles.brandFooterText}>वेदरीति • VedRit Spiritual Services</Text>
          <Text style={styles.brandFooterSub}>Managed by Urbexon Software Solutions LLP</Text>
        </View>

        <View style={styles.footerSpacing} />
      </ScrollView>

      {/* Feature 1: Virtual Mandir Modal */}
      <VirtualMandirModal
        visible={mandirModalOpen}
        onClose={() => setMandirModalOpen(false)}
      />

      {/* Feature 2: Smart Japa Mala Modal */}
      <SmartJapaModal
        visible={japaModalOpen}
        onClose={() => setJapaModalOpen(false)}
      />

      {/* Feature 3: Daily Rashifal Modal */}
      <DailyRashifalModal
        visible={rashifalModalOpen}
        onClose={() => setRashifalModalOpen(false)}
      />

      {/* Feature 4: Aarti & Chalisa Sangrah Modal */}
      <AartiSangrahModal
        visible={aartiModalOpen}
        onClose={() => setAartiModalOpen(false)}
      />

      <ChatFloatingButton />
    </AppBackground>
  );
};

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: 0, paddingBottom: SPACE.xxl },
  block: { marginTop: SPACE.lg },
  footerSpacing: { height: 48 },
  brandFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.xl,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.15)',
    marginHorizontal: SPACE.xl,
  },
  brandFooterOm: {
    fontSize: 24,
    color: THEME.colors.primarySaffron,
    opacity: 0.6,
    marginBottom: 4,
  },
  brandFooterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#786B60',
    letterSpacing: 0.2,
  },
  brandFooterSub: {
    fontSize: 10,
    color: '#A89A8D',
    marginTop: 2,
  },
});
