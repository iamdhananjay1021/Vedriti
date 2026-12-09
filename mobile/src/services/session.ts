import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'vedrit.session.token';
const USER_KEY = 'vedrit.session.user';

let cachedToken: string | null = null;

export const session = {
  async load(): Promise<string | null> {
    try {
      cachedToken = await SecureStore.getItemAsync(TOKEN_KEY);
    } catch {
      cachedToken = null;
    }
    return cachedToken;
  },
  async loadUser<T>(): Promise<T | null> {
    try {
      const saved = await SecureStore.getItemAsync(USER_KEY);
      return saved ? (JSON.parse(saved) as T) : null;
    } catch {
      return null;
    }
  },
  async saveUser(user: unknown): Promise<void> {
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch {}
  },
  get(): string | null {
    return cachedToken;
  },
  async set(token: string): Promise<void> {
    cachedToken = token;
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } catch {}
  },
  async clear(): Promise<void> {
    cachedToken = null;
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch {}
  },
};
