import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from '../ui/Typography';
import { useLanguage } from '../../context/LanguageContext';
import { THEME } from '../../constants/theme';

interface PujaCategoryChipsProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export const PujaCategoryChips: React.FC<PujaCategoryChipsProps> = ({ categories, selectedCategory, onSelectCategory }) => {
  const { language } = useLanguage();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.content}>
      {categories.map((category) => {
        const selected = selectedCategory === category;
        const label = category === 'All Pujas' ? (language === 'hi' ? 'सभी' : 'All') : category;
        return (
          <TouchableOpacity
            key={category}
            onPress={() => onSelectCategory(category)}
            activeOpacity={0.8}
            style={[styles.chip, selected && styles.active]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${category} filter`}
          >
            <Text style={[styles.text, selected && styles.activeText]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { marginBottom: 16 },
  content: { paddingHorizontal: 16, gap: 8 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#FFFFFF' },
  active: { backgroundColor: '#F4693A' },
  text: { fontSize: 13, fontWeight: '600', color: THEME.colors.heading },
  activeText: { color: '#FFFFFF', fontWeight: '800' },
});
