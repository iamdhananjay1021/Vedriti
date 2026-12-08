"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { addToCart, MAX_QTY, setQuantity, useCart } from "../lib/shop";

export function CartButton() {
  const count = useCart().reduce((sum, l) => sum + l.quantity, 0);
  return (
    <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-soft text-heading">
      <ShoppingBag className="h-5 w-5" aria-hidden />
      {count ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron px-1 text-[11px] font-bold text-white">{count}</span> : null}
    </Link>
  );
}

export function Stepper({ id, slug, quantity, max = MAX_QTY, wide }: { id: string; slug: string; quantity: number; max?: number; wide?: boolean }) {
  const limit = Math.min(MAX_QTY, max);
  return (
    <div className={`items-center gap-3 rounded-full border border-line bg-surface p-1 ${wide ? "flex justify-between" : "inline-flex"}`}>
      <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity({ id, slug }, quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-soft text-saffron">
        {quantity === 1 ? <Trash2 className="h-4 w-4" aria-hidden /> : <Minus className="h-4 w-4" aria-hidden />}
      </button>
      <span className="min-w-4 text-center text-sm font-extrabold text-heading">{quantity}</span>
      <button type="button" aria-label="Increase quantity" disabled={quantity >= limit} onClick={() => setQuantity({ id, slug }, quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-soft text-saffron disabled:opacity-40">
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

export function AddToCart({ id, slug, max, large }: { id: string; slug: string; max?: number; large?: boolean }) {
  const quantity = useCart().find((l) => l.id === id)?.quantity ?? 0;
  if (quantity && !large) return <Stepper id={id} slug={slug} quantity={quantity} max={max} wide />;
  if (quantity) {
    return (
      <div className="flex items-center gap-2">
        <Stepper id={id} slug={slug} quantity={quantity} max={max} />
        <Link href="/cart" className="rounded-full bg-soft px-6 py-3 text-sm font-bold text-saffron">
          Go to cart
        </Link>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => addToCart({ id, slug })}
      className={`rounded-full bg-saffron text-center font-bold text-white transition-colors hover:bg-saffron-dark ${large ? "px-6 py-3 text-sm" : "block w-full py-2.5 text-xs"}`}
    >
      Add to cart
    </button>
  );
}

export function BuyNow({ id, slug }: { id: string; slug: string }) {
  const router = useRouter();
  const lines = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        if (!lines.some((l) => l.id === id)) addToCart({ id, slug });
        router.push("/checkout");
      }}
      className="rounded-full bg-heading px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
    >
      Buy now
    </button>
  );
}
