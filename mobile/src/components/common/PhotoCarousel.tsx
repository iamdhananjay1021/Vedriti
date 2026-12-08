import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

export const PhotoCarousel: React.FC<{ photos: string[] }> = ({ photos }) => {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => width && setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {photos.map((uri) => (
          <Image key={uri} source={{ uri }} style={[styles.photo, { width }]} resizeMode="cover" />
        ))}
      </ScrollView>
      {photos.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {photos.map((uri, i) => (
            <View key={uri} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  photo: { height: '100%' },
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotActive: { width: 18, backgroundColor: '#FFFFFF' },
});
