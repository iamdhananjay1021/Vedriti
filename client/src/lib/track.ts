import { API, PLAY_URL, SITE_URL } from "./api";

export type ItemType = "product" | "puja";

export interface TrackEvent {
  type: "page_view" | "product_view" | "puja_view" | "open_app" | "add_to_cart" | "play_click" | "whatsapp_click" | "call_click" | "link_open";
  itemType?: ItemType | "";
  itemSlug?: string;
  followUpId?: string;
}

interface Attribution {
  source: string;
  medium: string;
  campaign: string;
  referrer: string;
  at: number;
}

const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
let memoryId = "";

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return;
  }
};

export const visitorId = () => {
  const saved = read("vr_vid") || memoryId;
  if (saved) return saved;
  memoryId = window.crypto?.randomUUID?.() ?? `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  write("vr_vid", memoryId);
  return memoryId;
};

const sourceOf = (host: string) => {
  const known = ["google", "instagram", "facebook", "youtube", "whatsapp", "bing", "twitter", "t.co", "linkedin"];
  const match = known.find((name) => host.includes(name));
  return match === "t.co" ? "twitter" : match ?? host.replace(/^www\./, "");
};

export const attribution = (): Attribution => {
  const params = new URLSearchParams(window.location.search);
  const external = document.referrer && !document.referrer.startsWith(window.location.origin) ? new URL(document.referrer).hostname : "";
  let saved: Attribution | null = null;
  try {
    saved = JSON.parse(read("vr_attr") || "null");
  } catch {
    saved = null;
  }
  const utm = params.get("utm_source");
  if (!utm && saved && (!external || Date.now() - saved.at < 30 * 60 * 1000) && Date.now() - saved.at < KEEP_MS) return saved;
  const next: Attribution = {
    source: (utm || (external ? sourceOf(external) : "direct")).slice(0, 60),
    medium: (params.get("utm_medium") || (external ? "referral" : "")).slice(0, 60),
    campaign: (params.get("utm_campaign") || "").slice(0, 80),
    referrer: external.slice(0, 200),
    at: Date.now(),
  };
  write("vr_attr", JSON.stringify(next));
  return next;
};

export const track = (event: TrackEvent) => {
  const { source, medium, campaign, referrer } = attribution();
  fetch(`${API}/events`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorId: visitorId(), events: [{ ...event, source, medium, campaign, referrer, page: window.location.pathname.slice(0, 200) }] }),
  }).catch(() => undefined);
};

export const itemPath = (type: ItemType, slug: string) => `/${type === "puja" ? "pujas" : "store"}/${slug}`;

export const playUrl = (type?: ItemType, slug?: string) => {
  const { source, campaign } = attribution();
  const referrer = new URLSearchParams({
    utm_source: source,
    utm_medium: "website",
    utm_campaign: campaign,
    vid: visitorId(),
    ...(type && slug ? { item: `${type}:${slug}` } : {}),
  });
  return `${PLAY_URL}&referrer=${encodeURIComponent(referrer.toString())}`;
};

export const appIntentUrl = (type: ItemType, slug: string, fallback: string) => {
  const { source, medium, campaign } = attribution();
  const params = new URLSearchParams({ vid: visitorId(), utm_source: source, utm_medium: medium, utm_campaign: campaign });
  const followUp = new URLSearchParams(window.location.search).get("fu");
  if (followUp) params.set("fu", followUp);
  return `intent://item/${type}/${slug}?${params}#Intent;scheme=vedrit;package=in.vedrit.app;S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
};

export const webItemUrl = (type: ItemType, slug: string) => `${window.location.origin || SITE_URL}${itemPath(type, slug)}`;

export const isAndroid = () => /Android/i.test(navigator.userAgent);
