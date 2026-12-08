import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../ui/Typography';
import { HomeTabIcon, KundliTabIcon, ProfileTabIcon, PujaTabIcon, StoreTabIcon } from '../common/AppIcons';
import { useLanguage } from '../../context/LanguageContext';

export type TabId = 'home' | 'pujas' | 'store' | 'kundli' | 'account' | 'chat';

const ACCENT: [string, string] = ['#FF8A3D', '#F2546A'];

interface BottomTabBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange }) => {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const tabs = [
    { id: 'home' as const, label: t.tabHome, Icon: HomeTabIcon },
    { id: 'pujas' as const, label: t.tabPujas, Icon: PujaTabIcon },
    { id: 'store' as const, label: t.tabStore, Icon: StoreTabIcon },
    { id: 'kundli' as const, label: t.tabKundli, Icon: KundliTabIcon },
    { id: 'account' as const, label: t.tabAccount, Icon: ProfileTabIcon },
  ];

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 14) }]}>
      <View style={styles.dock}>
      {tabs.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <TouchableOpacity
            key={id}
            onPress={() => onTabChange(id)}
            activeOpacity={0.75}
            style={[styles.tab, active && styles.tabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${label} tab`}
          >
            {active ? (
              <LinearGradient colors={ACCENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
                <Icon active color="#FFFFFF" size={21} />
                <Text style={styles.label} numberOfLines={1}>
                  {label}
                </Text>
              </LinearGradient>
            ) : (
              <Icon active={false} color="#9A8A7C" size={25} />
            )}
          </TouchableOpacity>
        );
      })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingTop: 6, backgroundColor: '#FAF6F0', zIndex: 20 },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    height: 64,
    paddingHorizontal: 8,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E7DC',
    elevation: 10,
    shadowColor: '#7C2D12',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tab: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' },
  tabActive: { flex: 2.1 },
  pill: { alignSelf: 'stretch', height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  label: { flexShrink: 1, fontSize: 13, lineHeight: 19, fontWeight: '800', color: '#FFFFFF' },
});
