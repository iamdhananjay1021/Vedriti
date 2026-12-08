import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
import { api } from './api';
import { openTarget } from './attribution';

type Notifications = typeof import('expo-notifications');

export type PushType = 'chat' | 'booking' | 'order' | 'kundli';

let token: string | null = null;
let chatVisible = false;

const load = (): Notifications | null =>
  Platform.OS !== 'web' && requireOptionalNativeModule('ExpoPushTokenManager') ? (require('expo-notifications') as Notifications) : null;

const typeOf = (data: unknown): PushType | null => {
  const type = (data as { type?: string } | undefined)?.type;
  return type === 'chat' || type === 'booking' || type === 'order' || type === 'kundli' ? type : null;
};

export const setChatVisible = (visible: boolean) => {
  chatVisible = visible;
};

export const registerPush = async () => {
  const Notify = load();
  if (!Notify) return;
  try {
    Notify.setNotificationHandler({
      handleNotification: async (notification) => {
        const show = !(chatVisible && typeOf(notification.request.content.data) === 'chat');
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
      },
    });
    if (Platform.OS === 'android') {
      await Notify.setNotificationChannelAsync('default', {
        name: 'VedRit',
        importance: Notify.AndroidImportance.HIGH,
        lightColor: '#F4693A',
      });
    }
    let permission = await Notify.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await Notify.requestPermissionsAsync();
    if (!permission.granted) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const result = await Notify.getExpoPushTokenAsync({ projectId });
    await api.savePushToken(result.data);
    token = result.data;
  } catch (e) {
    console.warn('Notifications are not available:', e instanceof Error ? e.message : e);
  }
};

export const unregisterPush = async () => {
  if (!token) return;
  const current = token;
  token = null;
  await api.removePushToken(current).catch(() => undefined);
};

export const onPushOpened = (handler: (type: PushType) => void) => {
  const Notify = load();
  if (!Notify) return () => undefined;
  const open = (response: import('expo-notifications').NotificationResponse | null) => {
    const data = response?.notification.request.content.data as { type?: string; itemType?: string; slug?: string; followUpId?: string } | undefined;
    if (data?.type === 'item' && data.slug && (data.itemType === 'product' || data.itemType === 'puja')) {
      Notify.clearLastNotificationResponse();
      openTarget({ itemType: data.itemType, slug: data.slug, followUpId: data.followUpId });
      return;
    }
    const type = typeOf(data);
    if (type) {
      Notify.clearLastNotificationResponse();
      handler(type);
    }
  };
  open(Notify.getLastNotificationResponse());
  const sub = Notify.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
};

export const onPushReceived = (handler: (type: PushType) => void) => {
  const Notify = load();
  if (!Notify) return () => undefined;
  const sub = Notify.addNotificationReceivedListener((notification) => {
    const type = typeOf(notification.request.content.data);
    if (type) handler(type);
  });
  return () => sub.remove();
};
