import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BrandMark } from '../components/common/BrandLogo';

export const SplashScreen: React.FC = () => (
  <View style={styles.container}>
    <BrandMark size={132} />
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF6F2' },
});
