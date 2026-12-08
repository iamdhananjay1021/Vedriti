import { cacheLife } from 'next/cache';

const API = (process.env.NEXT_PUBLIC_API_URL || 'https://api.vedrit.in/api/v1').replace(/\/+$/, '');
const FALLBACK_EMAIL = 'officialvedrit@gmail.com';

export async function publicContact(): Promise<{ email: string }> {
  'use cache';
  cacheLife('minutes');
  try {
    const res = await fetch(`${API}/settings`, { signal: AbortSignal.timeout(8000) });
    const json = res.ok ? await res.json() : null;
    return { email: json?.data?.supportEmail || FALLBACK_EMAIL };
  } catch {
    return { email: FALLBACK_EMAIL };
  }
}
