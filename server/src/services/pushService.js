import { User } from '../models/User.js';

const ENDPOINT = () => process.env.EXPO_PUSH_URL || 'https://exp.host/--/api/v2/push/send';

export const isPushToken = (token) => /^(ExponentPushToken|ExpoPushToken)\[[^\]]{10,200}\]$/.test(token);

export const sendPush = async (userId, { title, body, data = {} }) => {
  try {
    if (!userId) return;
    const user = await User.findById(userId).select('+pushTokens');
    const tokens = user?.pushTokens || [];
    if (!tokens.length) return;
    const res = await fetch(ENDPOINT(), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(tokens.map((to) => ({ to, title, body, data, sound: 'default', priority: 'high', channelId: 'default' }))),
      signal: AbortSignal.timeout(10000),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      console.error(`Push send failed with status ${res.status}`);
      return;
    }
    const dead = (json?.data || [])
      .map((ticket, index) => (ticket?.details?.error === 'DeviceNotRegistered' ? tokens[index] : null))
      .filter(Boolean);
    if (dead.length) await User.updateOne({ _id: userId }, { $pull: { pushTokens: { $in: dead } } });
    const failed = (json?.data || []).filter((t) => t?.status === 'error' && t?.details?.error !== 'DeviceNotRegistered');
    if (failed.length) console.error(`Push rejected: ${failed[0].details?.error || failed[0].message}`);
  } catch (error) {
    console.error(`Push send failed: ${error.message}`);
  }
};
