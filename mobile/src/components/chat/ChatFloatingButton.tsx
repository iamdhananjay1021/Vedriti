import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MessagesSquare } from 'lucide-react-native';
import { Text } from '../ui/Typography';
import { usePanditChat } from '../../context/PanditChatContext';

export const ChatFloatingButton: React.FC = () => {
  const { unread, openChat } = usePanditChat();

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={openChat} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel="Live chat with Pandit Ji">
        <LinearGradient colors={['#FF8A3D', '#F2546A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
          <MessagesSquare size={24} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
      {unread > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 14,
    right: 16,
    zIndex: 99,
    borderRadius: 20,
    backgroundColor: '#F4693A',
    elevation: 8,
    shadowColor: '#7C2D12',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  button: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 21, height: 21, borderRadius: 11, paddingHorizontal: 5, backgroundColor: '#DC2626', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10.5, fontWeight: '800', color: '#FFFFFF' },
});
