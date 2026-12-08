import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions } from 'react-native';

const EDGE = 48;
const TRIGGER = 90;

interface Props {
  onBack: () => void;
  enter?: boolean;
  children: React.ReactNode;
}

export const SwipeBack: React.FC<Props> = ({ onBack, enter = false, children }) => {
  const { width } = useWindowDimensions();
  const offset = useRef(new Animated.Value(enter ? width * 0.18 : 0)).current;
  const back = useRef(onBack);
  back.current = onBack;

  useEffect(() => {
    if (enter) Animated.timing(offset, { toValue: 0, duration: 140, useNativeDriver: true }).start();
  }, [enter, offset]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => g.x0 <= EDGE && g.dx > 12 && g.dx > Math.abs(g.dy) * 1.5,
        onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dx)),
        onPanResponderRelease: (_, g) => {
          if (g.dx > TRIGGER || g.vx > 0.6) {
            Animated.timing(offset, { toValue: width, duration: 160, useNativeDriver: true }).start(() => {
              back.current();
              requestAnimationFrame(() => offset.setValue(0));
            });
          } else {
            Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [offset, width]
  );

  return (
    <Animated.View style={[styles.flex, { transform: [{ translateX: offset }] }]} {...responder.panHandlers}>
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({ flex: { flex: 1 } });
