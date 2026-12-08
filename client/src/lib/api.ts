export const API = (process.env.NEXT_PUBLIC_API_URL || "https://api.vedrit.in/api/v1").replace(/\/+$/, "");

export const PLAY_URL = "https://play.google.com/store/apps/details?id=in.vedrit.app";
export const SITE_URL = "https://vedrit.in";
const FALLBACK_EMAIL = "officialvedrit@gmail.com";

export interface Package {
  enabled: boolean;
  name: string;
  tagline?: string;
  price: number;
  features?: string[];
}

export interface Puja {
  slug: string;
  name: string;
  subtitle?: string;
  category?: string;
  description?: string;
  significance?: string;
  durationMinutes?: number;
  modes?: string[];
  imageUrl?: string;
  startingPrice?: number;
  packages?: { panditOnly?: Package; withSamagri?: Package };
  items?: (string | { name: string; quantity?: string })[];
  preparationSteps?: string[];
  suitableOccasions?: string[];
}

export interface Product {
  id: string;
  stockQuantity?: number;
  slug: string;
  name: string;
  tagline?: string;
  category: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  inStock?: boolean;
  description?: string;
  itemsIncluded?: (string | { name: string; quantity?: string })[];
}

export interface Settings {
  panditName: string;
  panditTitle: string;
  panditBio: string;
  experienceYears: number;
  templeAddress: string;
  supportPhone: string;
  whatsappNumber: string;
  supportEmail: string;
  consultation?: { enabled: boolean; fee: number; durationMinutes: number };
  kundliFees?: Record<string, number>;
  freeDeliveryAbove?: number;
  deliveryCharge?: number;
  allowCod?: boolean;
  onlinePayment?: boolean;
}

export interface HomeContent {
  pandit?: { photoUrl?: string; languages?: string[]; specialities?: string[]; quote?: string };
  testimonials?: { name: string; city?: string; puja?: string; rating?: number; text: string }[];
}

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(20000) });
    const data = res.ok ? (await res.json())?.data : null;
    return (data as T) ?? fallback;
  } catch {
    return fallback;
  }
}

const EMPTY_SETTINGS: Settings = {
  panditName: "Pandit Ji",
  panditTitle: "",
  panditBio: "",
  experienceYears: 0,
  templeAddress: "",
  supportPhone: "",
  whatsappNumber: "",
  supportEmail: FALLBACK_EMAIL,
};

export const getSettings = async (): Promise<Settings> => {
  const settings = await get<Settings>("/settings", EMPTY_SETTINGS);
  return { ...settings, supportEmail: settings.supportEmail || FALLBACK_EMAIL };
};
export const getPujas = () => get<Puja[]>("/pujas", []);
export const getProducts = () => get<Product[]>("/products", []);
export const getHome = () => get<HomeContent>("/home", {});

const digits = (value: string) => {
  const only = value.replace(/\D/g, "");
  return only.length === 10 ? `91${only}` : only;
};
export const telUrl = (phone: string) => `tel:+${digits(phone)}`;
export const waUrl = (number: string, message: string) => `https://wa.me/${digits(number)}?text=${encodeURIComponent(message)}`;

export const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export const duration = (minutes?: number) => {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
};

const MODE_LABELS: Record<string, string> = { ONLINE: "Online", AT_HOME: "At home", HOME: "At home", AT_TEMPLE: "At temple", TEMPLE: "At temple" };
export const modeLabel = (mode: string) => MODE_LABELS[mode] ?? mode;

const PRODUCT_ART: Record<string, string> = {
  GEMSTONE: "gemstone",
  RUDRAKSHA: "rudraksha",
  YANTRA: "yantra",
  BRACELET: "bracelet",
  PUJA_KIT: "puja-kit",
};
export const productArt = (category: string) => `/art/store-${PRODUCT_ART[category] ?? "samagri"}.jpg`;
