import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { FONT, Text } from '../ui/Typography';
import { Bell, CalendarCheck, Languages, Search, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME } from '../../constants/theme';
import { SPACE } from '../../constants/ui';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useInbox } from '../../context/InboxContext';
import { Avatar } from './Avatar';
import { BrandLogo } from './BrandLogo';
import { BackIcon } from './AppIcons';

interface AppHeaderProps {
  showLanguage?: boolean;
  showInbox?: boolean;
  title?: string;
  subtitle?: string;
  isHome?: boolean;
  showBack?: boolean;
  onBackPress?: () => void;
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
  onProfilePress?: () => void;
  rightActions?: React.ReactNode;
}

export const HeaderIconButton: React.FC<{ onPress: () => void; label: string; children: React.ReactNode }> = ({ onPress, label, children }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={label}>
    {children}
  </TouchableOpacity>
);

export const BackButton: React.FC<{ onPress: () => void; close?: boolean }> = ({ onPress, close }) => (
  <HeaderIconButton onPress={onPress} label={close ? 'Close' : 'Back'}>
    {close ? <X size={20} color={THEME.colors.heading} /> : <BackIcon size={22} color={THEME.colors.heading} />}
  </HeaderIconButton>
);

const HeaderBackdrop: React.FC = () => {
  const insets = useSafeAreaInsets();
  return <View style={[styles.backdrop, { top: -insets.top }]} pointerEvents="none" />;
};

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, onBack, right }) => (
  <View style={styles.row}>
    <HeaderBackdrop />
    {onBack ? <BackButton onPress={onBack} /> : null}
    <View style={styles.titleWrap}>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
    </View>
    {right ? <View style={styles.actions}>{right}</View> : null}
  </View>
);

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  showLanguage = true,
  showInbox = true,
  isHome = false,
  showBack = false,
  onBackPress,
  onSearchPress,
  onNotificationPress,
  onProfilePress,
  rightActions,
}) => {
  const { user } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { unreadCount, open: openInbox } = useInbox();
  const heading = title || 'VedRit';

  return (
    <View style={styles.row}>
      <HeaderBackdrop />
      {showBack && onBackPress ? <BackButton onPress={onBackPress} /> : null}

      {isHome ? (
        <View style={styles.brand}>
          <BrandLogo size={40} />
        </View>
      ) : (
        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {heading}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      )}

      <View style={styles.actions}>
        {showLanguage ? (
          <TouchableOpacity onPress={toggleLanguage} activeOpacity={0.75} style={styles.lang} accessibilityRole="button" accessibilityLabel="Switch language">
            <Languages size={17} color="#F4593F" />
            <Text style={[styles.langText, language === 'hi' && styles.langHindi]}>{language === 'hi' ? 'हिं' : 'EN'}</Text>
          </TouchableOpacity>
        ) : null}

        {onSearchPress ? (
          <HeaderIconButton onPress={onSearchPress} label={t.searchPlaceholder}>
            <Search size={18} color={THEME.colors.heading} />
          </HeaderIconButton>
        ) : null}
        {onNotificationPress ? (
          <HeaderIconButton onPress={onNotificationPress} label={t.myBookings}>
            <CalendarCheck size={18} color={THEME.colors.heading} />
          </HeaderIconButton>
        ) : null}
        {showInbox ? (
          <View>
            <HeaderIconButton onPress={openInbox} label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}>
              <Bell size={18} color={THEME.colors.heading} />
            </HeaderIconButton>
            {unreadCount > 0 ? (
              <View style={styles.badge} pointerEvents="none">
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {rightActions}
        {onProfilePress ? (
          <TouchableOpacity onPress={onProfilePress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={t.yourProfile}>
            <View style={styles.avatarRing}>
              <Avatar uri={user?.avatarUrl} name={user?.name} size={36} />
            </View>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    minHeight: 66,
    paddingHorizontal: SPACE.lg,
    marginBottom: SPACE.sm,
  },
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E7DC',
  },
  avatarRing: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: '#F4693A', alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1 },
  subtitle: { fontSize: 12, color: THEME.colors.mutedText, marginTop: 1 },
  title: {
    fontSize: 21,
    lineHeight: 31,
    fontFamily: FONT.heading,
    color: '#24130B',
  },
  brand: { flex: 1 },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 13, borderRadius: 20, backgroundColor: '#FFF3EA' },
  langText: { fontSize: 13, lineHeight: 19, fontWeight: '800', color: '#24130B' },
  langHindi: { marginTop: 3 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
