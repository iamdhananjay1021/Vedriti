import { API_BASE_URL } from '../config/api';
import { session } from './session';
import type {
  SignupRequestResult,
  LoginOptions,
  LoginRequestResult,
  InboxNotification,
  ApiProduct,
  ApiPuja,
  ApiSamuhikPuja,
  AuthResult,
  Booking,
  PanditChatMessage,
  AssistantMessage,
  CalendarDay,
  HomeContent,
  DaySlots,
  FamilyMember,
  KundliRequest,
  Order,
  PublicSettings,
  SamuhikEnrollInput,
  ServiceType,
  UserProfile,
} from '../types/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Listener = () => void;
let unauthorizedListener: Listener | null = null;
export const onUnauthorized = (listener: Listener | null) => {
  unauthorizedListener = listener;
};

let profileRequiredListener: Listener | null = null;
export const onProfileRequired = (listener: Listener | null) => {
  profileRequiredListener = listener;
};

const REQUEST_TIMEOUT_MS = 20000;

async function request<T>(method: string, path: string, body?: unknown, auth = true, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const token = session.get();
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error: any) {
    throw new ApiError(
      error?.name === 'AbortError'
        ? 'Server is taking too long to respond. Please try again.'
        : 'No internet connection. Please check your network and try again.',
      0
    );
  } finally {
    clearTimeout(timer);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth && token) unauthorizedListener?.();
    if (res.status === 428) profileRequiredListener?.();
    throw new ApiError(json?.message || 'Something went wrong. Please try again.', res.status);
  }
  return (json?.data ?? json) as T;
}

const qs = (params: Record<string, string | number | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');

export type ProfileUpdate = Partial<Omit<UserProfile, 'id' | 'authProvider' | 'profileCompleted' | 'familyMembers' | 'createdAt'>>;
export type FamilyMemberInput = Omit<FamilyMember, 'id'>;

export interface CreateBookingInput {
  serviceType: ServiceType;
  pujaId?: string;
  packageType?: 'PANDIT_ONLY' | 'WITH_SAMAGRI';
  mode: string;
  date: string;
  startTime: string;
  devoteeName: string;
  phone: string;
  gotra?: string;
  familyMembers?: string[];
  sankalpNote?: string;
  address?: string;
  city?: string;
  pinCode?: string;
  paymentMethod: 'ONLINE' | 'PAY_LATER';
}

export interface CreateOrderInput {
  items: {
    productId: string;
    quantity: number;
    selectedMetal?: string;
    ringSize?: string;
  }[];
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  paymentMethod: 'ONLINE' | 'COD';
  requestKey?: string;
  sankalpName?: string;
  sankalpGotra?: string;
  sankalpRashi?: string;
  devoteeNote?: string;
}

export interface CreateKundliInput {
  type: KundliRequest['type'];
  primaryPerson: KundliRequest['primaryPerson'];
  partnerPerson?: KundliRequest['primaryPerson'];
  questions: string;
  contactPhone: string;
  preferredLanguage: 'HINDI' | 'ENGLISH';
  paymentMethod: 'ONLINE' | 'PAY_LATER';
}

export type PaymentRefType = 'booking' | 'order' | 'kundli' | 'samuhik';

export interface EmailOtpResult {
  email: string;
  isNewUser?: boolean;
  resendInSeconds: number;
  expiresInMinutes: number;
}

export type EventType = 'product_view' | 'puja_view' | 'add_to_cart' | 'link_open';

export interface AppEvent {
  type: EventType;
  itemType: 'product' | 'puja';
  itemSlug: string;
  source?: string;
  medium?: string;
  campaign?: string;
  followUpId?: string;
}

export interface Preferences {
  offers: boolean;
  whatsapp: boolean;
}

export const api = {
  requestSignupOtp: (input: { email: string; phone: string }) => request<SignupRequestResult>('POST', '/auth/signup/request', input, false),
  verifySignupOtp: (input: { email: string; phone: string; otp: string; name?: string }) =>
    request<AuthResult>('POST', '/auth/signup/verify', input, false),
  googleAuth: (idToken: string) => request<AuthResult>('POST', '/auth/google', { idToken }, false),
  loginConfig: () => request<LoginOptions>('GET', '/auth/config', undefined, false),
  requestLoginOtp: (input: { identifier: string; email?: string; phone?: string }) =>
    request<LoginRequestResult>('POST', '/auth/login/request', input, false),
  verifyLoginOtp: (input: { identifier: string; otp: string; email?: string; phone?: string; name?: string }) =>
    request<AuthResult>('POST', '/auth/login/verify', input, false),
  requestEmailOtp: (email: string, phone?: string) => request<EmailOtpResult>('POST', '/auth/email/request-otp', { email, ...(phone ? { phone } : {}) }, false),
  verifyEmailOtp: (email: string, phone: string | undefined, otp: string) =>
    request<AuthResult>('POST', '/auth/email/verify-otp', { email, ...(phone ? { phone } : {}), otp }, false),
  signupEmail: (email: string, phone: string, password: string, otp: string, name?: string) =>
    request<AuthResult>('POST', '/auth/signup-email', { email, phone, password, otp, name }, false),
  forgotPassword: (email: string) => request<EmailOtpResult>('POST', '/auth/password/forgot', { email }, false),
  resetPassword: (email: string, otp: string, newPassword: string) =>
    request<AuthResult>('POST', '/auth/password/reset', { email, otp, newPassword }, false),
  loginEmail: (email: string, password: string) => request<AuthResult>('POST', '/auth/login-email', { email, password }, false),
  me: () => request<UserProfile>('GET', '/auth/me'),
  updateMe: (updates: ProfileUpdate) => request<UserProfile>('PATCH', '/auth/me', updates),
  uploadAvatar: async (blob: Blob): Promise<UserProfile> => {
    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}/auth/me/avatar`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'image/jpeg', Authorization: `Bearer ${session.get() ?? ''}` },
        body: blob,
      });
    } catch {
      throw new ApiError('No internet connection. Please check your network and try again.', 0);
    }
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(json?.message || 'Could not upload the photo. Please try again.', res.status);
    return json.data as UserProfile;
  },
  removeAvatar: () => request<UserProfile>('DELETE', '/auth/me/avatar'),
  deleteMe: () => request<{ message: string }>('DELETE', '/auth/me'),
  addFamilyMember: (member: FamilyMemberInput) => request<UserProfile>('POST', '/auth/me/family', member),
  updateFamilyMember: (id: string, member: FamilyMemberInput) => request<UserProfile>('PUT', `/auth/me/family/${id}`, member),
  removeFamilyMember: (id: string) => request<UserProfile>('DELETE', `/auth/me/family/${id}`),

  settings: () => request<PublicSettings>('GET', '/settings', undefined, false),
  home: () => request<HomeContent>('GET', '/home', undefined, false),
  pujas: () => request<ApiPuja[]>('GET', '/pujas', undefined, false),
  products: () => request<ApiProduct[]>('GET', '/products', undefined, false),
  slots: (params: { serviceType: ServiceType; pujaId?: string; date: string }) =>
    request<DaySlots>('GET', `/slots?${qs(params)}`, undefined, false),
  calendar: (params: { serviceType: ServiceType; pujaId?: string; days?: number }) =>
    request<CalendarDay[]>('GET', `/slots/calendar?${qs(params)}`, undefined, false),

  createBooking: (input: CreateBookingInput) => request<Booking>('POST', '/me/bookings', input),
  panditChat: () => request<{ messages: PanditChatMessage[] }>('GET', '/me/pandit-chat'),
  panditUnread: () => request<{ unread: number }>('GET', '/me/pandit-chat/unread'),
  sendPanditMessage: (text: string) => request<PanditChatMessage>('POST', '/me/pandit-chat', { text }),
  sendPanditPhoto: async (blob: Blob): Promise<PanditChatMessage> => {
    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}/me/pandit-chat/image`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'image/jpeg', Authorization: `Bearer ${session.get() ?? ''}` },
        body: blob,
      });
    } catch {
      throw new ApiError('No internet connection. Please check your network and try again.', 0);
    }
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(json?.message || 'Could not send the photo. Please try again.', res.status);
    return json.data as PanditChatMessage;
  },
  aiChat: () => request<{ available: boolean; remaining: number; messages: AssistantMessage[] }>('GET', '/ai/chat'),
  askAi: (text: string, language: 'hi' | 'en') =>
    request<{ question: AssistantMessage; reply: AssistantMessage; remaining: number }>('POST', '/ai/ask', { text, language }, true, 90000),
  resetAiChat: () => request<{ reset: boolean }>('DELETE', '/ai/chat'),
  rateAiMessage: (messageId: string, feedback: 'helpful' | 'unhelpful') => request<{ saved: boolean }>('POST', '/ai/feedback', { messageId, feedback }),
  trackEvents: (body: { visitorId?: string; events: AppEvent[] }) => request<void>('POST', '/me/events', body),
  saveAttribution: (body: { visitorId?: string; source?: string; medium?: string; campaign?: string }) => request<void>('POST', '/me/attribution', body),
  preferences: () => request<Preferences>('GET', '/me/preferences'),
  updatePreferences: (body: Partial<Preferences>) => request<Preferences>('PATCH', '/me/preferences', body),
  savePushToken: (token: string) => request<{ saved: boolean }>('POST', '/me/push-token', { token }),
  removePushToken: (token: string) => request<{ removed: boolean }>('DELETE', '/me/push-token', { token }),

  myBookings: () => request<Booking[]>('GET', '/me/bookings'),
  booking: (bookingId: string) => request<Booking>('GET', `/me/bookings/${bookingId}`),
  cancelBooking: (bookingId: string, reason?: string) => request<Booking>('POST', `/me/bookings/${bookingId}/cancel`, { reason }),

  createOrder: (input: CreateOrderInput) => request<Order>('POST', '/me/orders', input),
  myOrders: () => request<Order[]>('GET', '/me/orders'),
  cancelOrder: (orderId: string) => request<Order>('POST', `/me/orders/${orderId}/cancel`, {}),

  submitKundli: (input: CreateKundliInput) => request<KundliRequest>('POST', '/me/kundli', input),
  myKundli: () => request<KundliRequest[]>('GET', '/me/kundli'),

  payNow: (type: PaymentRefType, reference: string) =>
    request<{ paymentUrl: string }>('POST', '/me/payments/pay-now', { type, reference }),
  paymentStatus: (type: PaymentRefType, reference: string) =>
    request<{ paymentStatus: string; status: string }>('GET', `/me/payments/status/${type}/${reference}`),

  // Feature 1: Nitya Puja & Diya Lighting (Daily Mandir Streak)
  recordNityaPuja: (deity?: string) =>
    request<{ message: string; streak: number; totalDiyaLit: number; lastPujaDate: string }>('POST', '/devotee/nitya-puja', { deity }, true),

  // Feature 2: Smart Japa Mala Counter (108 beads)
  recordJapa: (input: { count: number; malasCompleted?: number; mantraId?: string }) =>
    request<{ message: string; totalJapaCount: number; totalMalasCompleted: number }>('POST', '/devotee/japa', input, true),

  // Feature 3: Samuhik Mahapujas (₹101 / ₹251 Micro-Dakshina)
  samuhikPujas: () => request<ApiSamuhikPuja[]>('GET', '/samuhik-pujas', undefined, false),
  samuhikPuja: (slugOrId: string) => request<ApiSamuhikPuja>('GET', `/samuhik-pujas/${slugOrId}`, undefined, false),
  enrollSamuhikPuja: (id: string, input: SamuhikEnrollInput) =>
    request<{ booking: any; paymentUrl: string | null }>('POST', `/me/samuhik-pujas/${id}/join`, input, true),
  mySamuhikBookings: () => request<any[]>('GET', '/me/samuhik-bookings', undefined, true),

  notifications: () => request<{ unreadCount: number; items: InboxNotification[] }>('GET', '/me/notifications', undefined, true),
  markNotificationsRead: (ids?: string[]) => request<{ success: boolean }>('POST', '/me/notifications/read', ids ? { ids } : {}, true),
};
