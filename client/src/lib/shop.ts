"use client";

import { useSyncExternalStore } from "react";
import { API } from "./api";
import { attribution, track, visitorId } from "./track";

export const MAX_QTY = 20;

export interface CartLine {
  id: string;
  slug: string;
  quantity: number;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  gotra: string;
  rashi: string;
}

export interface Order {
  id: string;
  orderId: string;
  items: { productId: string; name: string; imageUrl: string; quantity: number; unitPrice: number; totalPrice: number }[];
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: "ONLINE" | "COD";
  paymentStatus: string;
  refundStatus?: string;
  status: string;
  courierPartner: string;
  trackingNumber: string;
  createdAt: string;
}

const CART_KEY = "vr_cart";
const TOKEN_KEY = "vr_token";
const CHANGE = "vr-store";

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

const write = (key: string, value: string) => {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE));
};

const subscribe = (callback: () => void) => {
  window.addEventListener(CHANGE, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE, callback);
    window.removeEventListener("storage", callback);
  };
};

const EMPTY: CartLine[] = [];
let cartRaw = "";
let cartValue: CartLine[] = EMPTY;

const cartSnapshot = () => {
  const raw = read(CART_KEY);
  if (raw === cartRaw) return cartValue;
  cartRaw = raw;
  try {
    const parsed = JSON.parse(raw || "[]");
    cartValue = Array.isArray(parsed) ? parsed.filter((l) => l?.id && l?.slug && l.quantity > 0) : EMPTY;
  } catch {
    cartValue = EMPTY;
  }
  return cartValue;
};

export const useCart = () => useSyncExternalStore(subscribe, cartSnapshot, () => EMPTY);

export const useToken = () => useSyncExternalStore<string | null>(subscribe, () => read(TOKEN_KEY), () => null);

const saveCart = (lines: CartLine[]) => write(CART_KEY, lines.length ? JSON.stringify(lines) : "");

export const setQuantity = (line: Pick<CartLine, "id" | "slug">, quantity: number) => {
  const lines = cartSnapshot();
  const next = Math.min(MAX_QTY, Math.max(0, quantity));
  const exists = lines.some((l) => l.id === line.id);
  const updated = exists ? lines.map((l) => (l.id === line.id ? { ...l, quantity: next } : l)) : [...lines, { id: line.id, slug: line.slug, quantity: next }];
  saveCart(updated.filter((l) => l.quantity > 0));
};

export const addToCart = (line: Pick<CartLine, "id" | "slug">) => {
  const current = cartSnapshot().find((l) => l.id === line.id)?.quantity ?? 0;
  setQuantity(line, current + 1);
  track({ type: "add_to_cart", itemType: "product", itemSlug: line.slug });
};

export const clearCart = () => saveCart([]);

export const signOut = () => write(TOKEN_KEY, "");

export class ShopError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = read(TOKEN_KEY);
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ShopError("No internet connection. Please try again.", 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) signOut();
    throw new ShopError(json?.message || "Something went wrong. Please try again.", res.status);
  }
  return json?.data as T;
}

export const completeSignIn = async (token: string) => {
  write(TOKEN_KEY, token);
  const { source, medium, campaign, referrer } = attribution();
  await request("POST", "/me/attribution", { visitorId: visitorId(), source, medium, campaign, referrer }).catch(() => undefined);
};

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
