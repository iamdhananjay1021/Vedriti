import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { AppBackground } from '../components/common/AppBackground';
import { AppHeader } from '../components/common/AppHeader';
import { PujaSearchBar } from '../components/puja/PujaSearchBar';
import { PujaCategoryChips } from '../components/puja/PujaCategoryChips';
import { PujaCard } from '../components/puja/PujaCard';
import { Button, EmptyState } from '../components/ui';
import { THEME } from '../constants/theme';
import { SPACE } from '../constants/ui';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
// Future Release: import { SamuhikSection } from '../components/samuhik/SamuhikSection';
import type { Puja } from '../data/mockData';
import { matchesPujaFilter } from '../utils/catalog';

interface PujasScreenProps {
  onSelectPuja: (puja: Puja) => void;
  onNotificationPress?: () => void;
}

export const PujasScreen: React.FC<PujasScreenProps> = ({ onSelectPuja, onNotificationPress }) => {
  const { pujas, loading, error, refresh } = useAppData();
  const { user } = useAuth();
  const hi = useLanguage().language === 'hi';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All Pujas');

  const categories = useMemo(() => ['All Pujas', ...Array.from(new Set(pujas.map((p) => p.category)))], [pujas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pujas.filter((p) => {
      if (!matchesPujaFilter(p, category)) return false;
      if (!q) return true;
      return [p.name, p.subtitle, p.description, p.deity, p.category].some((v) => v?.toLowerCase().includes(q));
    });
  }, [pujas, category, query]);

  const header = (
    <View>
      {/* Samuhik Section commented out for now - will be enabled in future release */}
      {/* <SamuhikSection
        userProfile={{
          name: user?.name,
          phone: user?.phone,
          gotra: user?.gotra,
        }}
      /> */}
      <PujaSearchBar value={query} onChangeText={setQuery} onClear={() => setQuery('')} placeholder={hi ? 'पूजा या देवता खोजें' : 'Search pujas or deities'} />
      <PujaCategoryChips categories={categories} selectedCategory={category} onSelectCategory={setCategory} />
    </View>
  );

  const empty = loading && !pujas.length ? (
    <ActivityIndicator color={THEME.colors.primarySaffron} style={styles.loader} />
  ) : error && !pujas.length ? (
    <EmptyState title="Could not load pujas" subtitle={error} action={<Button title="Retry" onPress={refresh} />} />
  ) : (
    <EmptyState title="No pujas found" subtitle="Try another search or choose All Pujas." />
  );

  return (
    <AppBackground variant="golden">
      <AppHeader title={hi ? 'पूजा' : 'Pujas'} onNotificationPress={onNotificationPress} />
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading && pujas.length > 0} onRefresh={refresh} />}
        renderItem={({ item, index }) => <PujaCard puja={item} index={index} onPress={onSelectPuja} />}
      />
    </AppBackground>
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: SPACE.xxl },
  loader: { marginTop: 48 },
});
