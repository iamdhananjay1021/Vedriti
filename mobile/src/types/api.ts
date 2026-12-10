export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PAY_LATER';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type KundliStatus = 'SUBMITTED' | 'IN_REVIEW' | 'ANSWERED' | 'CLOSED';
export type KundliType = 'JANAM_KUNDLI' | 'GUNA_MILAN' | 'DOSHA_NIVARAN' | 'GENERAL_QUERY';
export type ServiceType = 'PUJA' | 'CONSULTATION';
export type PujaMode = 'ONLINE' | 'AT_HOME' | 'AT_TEMPLE';
export type ConsultationMode = 'AUDIO_CALL' | 'VIDEO_CALL' | 'IN_PERSON';
export type BookingMode = PujaMode | ConsultationMode;
export type PackageType = 'PANDIT_ONLY' | 'WITH_SAMAGRI';
export type ProductCategory = 'PUJA_KIT' | 'GEMSTONE' | 'RUDRAKSHA' | 'YANTRA' | 'BRACELET' | 'SAMAGRI' | 'DHOOP' | 'OTHER';

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  gotra: string;
  dateOfBirth: string;
  rashi: string;
  nakshatra: string;
}

export interface UserProfile {
  id: string;
  phone: string;
  email: string;
  authProvider: 'phone' | 'email' | 'google';
  emailVerified: boolean;
  avatarUrl: string;
  name: string;
  gender: Gender | '';
  dateOfBirth: string;
  timeOfBirth: string;
  placeOfBirth: string;
  gotra: string;
  rashi: string;
  city: string;
  state: string;
  address: string;
  pinCode: string;
  profileCompleted: boolean;
  familyMembers: FamilyMember[];
  dailyPujaStreak?: number;
  lastPujaDate?: string;
  totalDiyaLit?: number;
  totalJapaCount?: number;
  totalMalasCompleted?: number;
  favoriteDeity?: string;
  createdAt: string;
}

export interface AuthResult {
  token: string;
  user: UserProfile;
  isNewUser: boolean;
}

export interface OtpRequestResult {
  phone: string;
  resendInSeconds: number;
  expiresInMinutes: number;
  isNewUser: boolean;
}

export interface ApiPujaPackage {
  enabled: boolean;
  name: string;
  tagline: string;
  price: number;
  features: string[];
}

export interface ApiPuja {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  sanskritMantra: string;
  category: string;
  deity: string;
  durationMinutes: number;
  description: string;
  significance: string;
  items: string[];
  suitableOccasions: string[];
  occasionTags: string[];
  preparationSteps: string[];
  whatIsIncluded: {
    panditServices: string;
    guidance: string;
    samagriDetails: string;
    instructions: string;
  };
  packages: { panditOnly: ApiPujaPackage; withSamagri: ApiPujaPackage };
  modes: PujaMode[];
  gallery?: string[];
  imageUrl: string;
  rating: number;
  reviewsCount: number;
  isPopular: boolean;
  startingPrice: number;
}

export interface ApiProduct {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  price: number;
  originalPrice: number;
  description: string;
  itemsIncluded: string[];
  stockQuantity: number;
  inStock: boolean;
  gallery?: string[];
  imageUrl: string;
  badge: string;
  rating: number;
  reviewsCount: number;
  isAstroProduct?: boolean;
  astroType?: string;
  rashi?: string[];
  planet?: string;
  deity?: string;
  origin?: string;
  labCertified?: boolean;
  labCertificateUrl?: string;
  carats?: number;
  metalOptions?: { name: string; priceDelta: number }[];
  requiresSankalp?: boolean;
  wearingVidhi?: { day?: string; time?: string; finger?: string; mantra?: string };
}

export interface PublicSettings {
  panditName: string;
  panditTitle: string;
  panditBio: string;
  experienceYears: number;
  templeAddress: string;
  supportPhone: string;
  whatsappNumber: string;
  supportEmail: string;
  consultation: {
    enabled: boolean;
    title: string;
    fee: number;
    durationMinutes: number;
    modes: ConsultationMode[];
  };
  kundliFees: Record<KundliType, number>;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  allowPayLater: boolean;
  allowCod: boolean;
  onlinePayment?: boolean;
  userCancelHours: number;
  bookingWindowDays: number;
  appUpdate?: { title: string; message: string; required: boolean; versionCode: number; revision: number } | null;
}

export interface Slot {
  startTime: string;
  endTime: string;
  label: string;
  available: boolean;
}

export interface DaySlots {
  date: string;
  available: boolean;
  reason: string | null;
  slots: Slot[];
  durationMinutes: number;
}

export interface CalendarDay {
  date: string;
  available: boolean;
  freeSlots: number;
  reason: string | null;
}

export interface Booking {
  id: string;
  bookingId: string;
  serviceType: ServiceType;
  pujaId: string | null;
  title: string;
  packageType: PackageType | '';
  packageName: string;
  mode: BookingMode;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  devoteeName: string;
  phone: string;
  gotra: string;
  familyMembers: string[];
  sankalpNote: string;
  address: string;
  city: string;
  pinCode: string;
  amount: number;
  paymentMethod: 'ONLINE' | 'PAY_LATER';
  paymentStatus: PaymentStatus;
  paymentUrl: string | null;
  refundStatus?: string;
  status: BookingStatus;
  meetingLink: string;
  panditNote: string;
  cancelReason: string;
  cancelledBy: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  selectedMetal?: string;
  ringSize?: string;
}

export interface Order {
  id: string;
  orderId: string;
  items: OrderItem[];
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  sankalpName?: string;
  sankalpGotra?: string;
  sankalpRashi?: string;
  devoteeNote?: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: 'ONLINE' | 'COD';
  paymentStatus: PaymentStatus;
  paymentUrl: string | null;
  refundStatus?: string;
  status: OrderStatus;
  courierPartner: string;
  trackingNumber: string;
  adminNote: string;
  cancelReason: string;
  createdAt: string;
}

export interface KundliPerson {
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  timeOfBirth: string;
  timeUnknown: boolean;
  placeOfBirth: string;
}

export interface KundliRequest {
  id: string;
  requestId: string;
  type: KundliType;
  primaryPerson: KundliPerson;
  partnerPerson: KundliPerson | null;
  questions: string;
  contactPhone: string;
  preferredLanguage: 'HINDI' | 'ENGLISH';
  amount: number;
  paymentMethod: 'ONLINE' | 'PAY_LATER';
  paymentStatus: PaymentStatus;
  paymentUrl: string | null;
  status: KundliStatus;
  panditResponse: string;
  respondedAt: string | null;
  createdAt: string;
}

export type BannerTarget = 'NONE' | 'PUJAS' | 'PUJA' | 'STORE' | 'KUNDLI' | 'APPOINTMENT';

export interface ApiBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetType: BannerTarget;
  targetRef: string;
}

export interface PanchangWords {
  city: string;
  month: string;
  paksha: string;
  tithi: string;
  nakshatra: string;
  yoga: string;
  karana: string;
}

export interface HomeVrat {
  id: string;
  date: string;
  name: string;
  nameHindi: string;
  pujaSlug: string;
}

export interface HomeRashifal {
  rashi: string;
  prediction: string;
  luckyColor: string;
  luckyNumber: string;
  remedy: string;
}

export interface HomePanchang extends PanchangWords {
  date: string;
  en: PanchangWords;
  tithiEnds: string;
  nakshatraEnds: string;
  yogaEnds: string;
  moonrise: string;
  choghadiya: { name: string; english: string; good: boolean; time: string }[];
  abhijitMuhurat: string;
  rahuKaal: string;
  sunrise: string;
  sunset: string;
  note: string;
}

export interface HomeContent {
  banners: ApiBanner[];
  announcement: string | null;
  panchang: HomePanchang | null;
  vrats: HomeVrat[];
  rashifal: HomeRashifal[];
  images: { key: string; url: string }[];
  geeta: { chapter: number; verse: number; sanskrit: string; hindi: string; lesson: string } | null;
  sections: Record<string, boolean>;
  sectionOrder: string[];
  quickActions: { id: string; enabled: boolean }[];
  pandit: HomePandit;
  testimonials: HomeTestimonial[];
}

export interface HomePandit {
  name: string;
  title: string;
  bio: string;
  experienceYears: number;
  photoUrl: string;
  languages: string[];
  specialities: string[];
  quote: string;
  showStats: boolean;
  stats: { label: string; value: string }[];
}

export interface HomeTestimonial {
  id: string;
  name: string;
  city: string;
  puja: string;
  rating: number;
  text: string;
}

export interface ApiSamuhikTier {
  id: string;
  name: string;
  dakshina: number;
  maxFamilyMembers: number;
  prasadIncluded: boolean;
  description?: string;
}

export interface ApiSamuhikPuja {
  id: string;
  _id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  deity: string;
  templeVenue: string;
  eventDate: string;
  muhuratTime: string;
  imageUrl?: string;
  description?: string;
  benefits?: string[];
  vidhiInclusions?: string[];
  tiers: ApiSamuhikTier[];
  maxDevotees: number;
  enrolledCount: number;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  sankalpVideoUrl?: string;
  sankalpPhotos?: string[];
  isFeatured: boolean;
}

export interface SamuhikEnrollInput {
  devoteeName: string;
  phone: string;
  gotra: string;
  rashi?: string;
  familyMembers?: { name: string; relation: string }[];
  sankalpWish?: string;
  tierId: string;
  paymentMethod: 'ONLINE' | 'PAY_LATER';
}

export interface InboxNotification {
  id: string;
  type: 'ANNOUNCEMENT' | 'OFFER' | 'FESTIVAL' | 'REMINDER' | 'NOTICE';
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  read: boolean;
  createdAt: string;
}

export interface LoginRequestResult {
  channel: 'email' | 'sms';
  target?: string;
  isNewUser: boolean;
  needsDetails: 'email' | 'phone' | null;
  resendInSeconds?: number;
  expiresInMinutes?: number;
}

export interface LoginOptions {
  email: boolean;
  sms: boolean;
  password: boolean;
  google?: boolean;
  googleClientId?: string;
}

export interface SignupRequestResult {
  email: string;
  phone: string;
  channels: ('email' | 'sms')[];
  isNewUser: boolean;
  resendInSeconds: number;
  expiresInMinutes: number;
}

export interface PanditChatMessage {
  id: string;
  sender: 'USER' | 'PANDIT';
  text: string;
  imageUrl: string;
  createdAt: string;
  readAt: string | null;
}

export interface AssistantAction {
  type: 'puja' | 'product' | 'kundli' | 'pandit';
  title: string;
  targetId: string;
}

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  mantra: string;
  source: string;
  remedy: string;
  action: AssistantAction | null;
  followUps: string[];
  feedback: 'helpful' | 'unhelpful' | null;
  createdAt: string;
}
