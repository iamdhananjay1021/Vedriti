import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandMark } from '../components/common/BrandLogo';

const MARK = 132;
const RING = 176;

export const SplashScreen: React.FC = () => {
  const pulse = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(reveal, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1900, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse, reveal]);

  const ring = (from: number, to: number) => ({
    opacity: pulse.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.5, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }],
  });

  return (
    <LinearGradient colors={['#FFF6F2', '#FFF6F2', '#FFDFD1']} locations={[0, 0.55, 1]} style={styles.container}>
      <View style={styles.stage}>
        <Animated.View style={[styles.ring, ring(0.8, 1.45)]} />
        <Animated.View style={[styles.ring, ring(0.8, 2)]} />
        <BrandMark size={MARK} />
        <Animated.View
          style={[styles.word, { opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}
        >
          <Image source={require('../../assets/images/wordmark.png')} style={styles.wordImage} fadeDuration={0} accessibilityLabel="VedRit" />
        </Animated.View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { width: MARK, height: MARK, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: '#FF8A65' },
  word: { position: 'absolute', top: MARK + 28, width: 168, alignItems: 'center' },
  wordImage: { width: 168, height: 42 },
});
