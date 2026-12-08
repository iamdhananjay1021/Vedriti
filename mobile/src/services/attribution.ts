import { Linking, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { api, EventType } from './api';

export type ItemType = 'product' | 'puja';

export interface ItemTarget {
  itemType: ItemType;
  slug: string;
  followUpId?: string;
}

interface Attribution {
  visitorId?: string;
  source?: string;
  medium?: string;
  campaign?: string;
}

const ATTRIBUTION_KEY = 'vedrit.attribution';
const REFERRER_KEY = 'vedrit.referrer.read';

let attribution: Attribution = {};
let pending: ItemTarget | null = null;
let listener: ((target: ItemTarget) => void) | null = null;
let started: Promise<void> | null = null;

const read = (key: string) => (Platform.OS === 'web' ? Promise.resolve(null) : SecureStore.getItemAsync(key).catch(() => null));
const write = (key: string, value: string) => (Platform.OS === 'web' ? Promise.resolve() : SecureStore.setItemAsync(key, value).catch(() => undefined));

const parseQuery = (query: string) => {
  const out: Record<string, string> = {};
  query.split('&').forEach((pair) => {
    const [key, value = ''] = pair.split('=');
    if (!key) return;
    try {
      out[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
    } catch {
      return;
    }
  });
  return out;
};

export const parseItemUrl = (url: string): { target: ItemTarget; params: Record<string, string> } | null => {
  const match = url.match(/^(?:vedrit:\/\/item\/(product|puja)|https:\/\/(?:www\.)?vedrit\.in\/(store|pujas))\/([a-z0-9-]+)\/?(?:\?([^#]*))?/i);
  if (!match) return null;
  const itemType: ItemType = match[1] === 'puja' || match[2] === 'pujas' ? 'puja' : 'product';
  const params = parseQuery(match[4] ?? '');
  const followUpId = /^[a-f0-9]{24}$/.test(params.fu ?? '') ? params.fu : undefined;
  return { target: { itemType, slug: match[3].toLowerCase(), followUpId }, params };
};

export const openTarget = (target: ItemTarget) => {
  if (listener) listener(target);
  else pending = target;
};

export const onTarget = (handler: (target: ItemTarget) => void) => {
  listener = handler;
  if (pending) {
    const target = pending;
    pending = null;
    handler(target);
  }
  return () => {
    listener = null;
  };
};

const remember = (params: Record<string, string>) => {
  const next: Attribution = {
    visitorId: /^[A-Za-z0-9-]{8,64}$/.test(params.vid ?? '') ? params.vid : attribution.visitorId,
    source: (params.utm_source || attribution.source || '').slice(0, 60),
    medium: (params.utm_medium || attribution.medium || '').slice(0, 60),
    campaign: (params.utm_campaign || attribution.campaign || '').slice(0, 80),
  };
  attribution = next;
  write(ATTRIBUTION_KEY, JSON.stringify(next));
};

export const handleUrl = (url: string | null) => {
  const parsed = url ? parseItemUrl(url) : null;
  if (!parsed) return false;
  remember(parsed.params);
  openTarget(parsed.target);
  syncAttribution();
  return true;
};

const readInstallReferrer = async () => {
  if (Platform.OS !== 'android' || (await read(REFERRER_KEY))) return;
  if (!requireOptionalNativeModule('ExpoApplication')) return;
  try {
    const Application = require('expo-application') as typeof import('expo-application');
    const params = parseQuery(await Application.getInstallReferrerAsync());
    await write(REFERRER_KEY, '1');
    if (!params.utm_source && !params.vid) return;
    remember(params);
    const [itemType, slug] = (params.item ?? '').split(':');
    if ((itemType === 'product' || itemType === 'puja') && slug && !pending) openTarget({ itemType, slug });
  } catch {
    return;
  }
};

export const startLinks = () => {
  started ??= (async () => {
    const saved = await read(ATTRIBUTION_KEY);
    try {
      attribution = saved ? JSON.parse(saved) : {};
    } catch {
      attribution = {};
    }
    Linking.addEventListener('url', ({ url }) => handleUrl(url));
    const initial = await Linking.getInitialURL().catch(() => null);
    if (!handleUrl(initial)) await readInstallReferrer();
  })();
  return started;
};

let signedIn = false;

export const syncAttribution = async () => {
  if (!signedIn || (!attribution.visitorId && !attribution.source)) return;
  await api.saveAttribution(attribution).catch(() => undefined);
};

export const setSignedIn = (value: boolean) => {
  signedIn = value;
  if (value) startLinks().then(syncAttribution);
};

export const trackItem = (type: EventType, itemType: ItemType, slug: string, followUpId?: string) => {
  if (!signedIn || !slug) return;
  api
    .trackEvents({
      visitorId: attribution.visitorId,
      events: [{ type, itemType, itemSlug: slug, source: attribution.source || 'app', medium: attribution.medium, campaign: attribution.campaign, followUpId }],
    })
    .catch(() => undefined);
};
