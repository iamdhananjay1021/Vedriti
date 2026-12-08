"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { productArt, Product, rupees, Settings } from "../lib/api";
import { clearCart, errorText, MAX_QTY, Order, request, setQuantity, ShopError, signOut, useCart, User, useToken } from "../lib/shop";
import { SafeImage } from "./SafeImage";
import { Stepper } from "./Shop";
import { fieldClass, primaryClass, SignIn } from "./SignIn";

const ASTRO = ["GEMSTONE", "RUDRAKSHA", "YANTRA", "BRACELET"];

function useShop() {
  const lines = useCart();
  const [data, setData] = useState<{ products: Product[]; settings: Settings } | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([request<Product[]>("GET", "/products"), request<Settings>("GET", "/settings")])
      .then(([products, settings]) => {
        if (!active) return;
        setData({ products, settings });
        setError("");
      })
      .catch((e) => active && setError(errorText(e)));
    return () => {
      active = false;
    };
  }, [version]);

  const items = data
    ? lines.flatMap((line) => {
        const product = data.products.find((p) => p.id === line.id);
        if (!product || product.inStock === false) return [];
        const max = Math.min(MAX_QTY, product.stockQuantity ?? MAX_QTY);
        return [{ ...line, quantity: Math.min(line.quantity, max), max, product }];
      })
    : [];

  useEffect(() => {
    if (!data) return;
    lines.forEach((line) => {
      const product = data.products.find((p) => p.id === line.id);
      if (!product || product.inStock === false) setQuantity(line, 0);
      else if (line.quantity > (product.stockQuantity ?? MAX_QTY)) setQuantity(line, product.stockQuantity ?? MAX_QTY);
    });
  }, [data, lines]);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const delivery = data && items.length && subtotal < (data.settings.freeDeliveryAbove ?? 0) ? (data.settings.deliveryCharge ?? 0) : 0;

  return { items, subtotal, delivery, total: subtotal + delivery, settings: data?.settings, ready: Boolean(data), error, reload: () => setVersion((v) => v + 1) };
}

function Bill({ subtotal, delivery, total }: { subtotal: number; delivery: number; total: number }) {
  return (
    <dl className="space-y-2 rounded-3xl border border-line bg-surface p-5 text-sm">
      <div className="flex justify-between text-body"><dt>Items</dt><dd>{rupees(subtotal)}</dd></div>
      <div className="flex justify-between text-body"><dt>Delivery</dt><dd>{delivery ? rupees(delivery) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-heading"><dt>To pay</dt><dd>{rupees(total)}</dd></div>
    </dl>
  );
}

function Empty() {
  return (
    <div className="rounded-3xl border border-line bg-surface p-8 text-center">
      <p className="font-semibold text-body">Your cart is empty</p>
      <Link href="/store" className="mt-4 inline-flex rounded-full bg-saffron px-6 py-3 text-sm font-bold text-white">Go to store</Link>
    </div>
  );
}

function Problem({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="rounded-3xl border border-line bg-surface p-6 text-center">
      <p className="font-semibold text-body">{message}</p>
      <button type="button" onClick={retry} className="mt-3 text-sm font-bold text-saffron">Try again</button>
    </div>
  );
}

export function CartView() {
  const shop = useShop();
  const lines = useCart();
  if (shop.error) return <Problem message={shop.error} retry={shop.reload} />;
  if (!shop.ready && lines.length) return <p className="text-body">Loading…</p>;
  if (!shop.items.length) return <Empty />;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {shop.items.map((item) => (
          <li key={item.id} className="flex gap-4 rounded-3xl border border-line bg-surface p-3">
            <Link href={`/store/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-soft">
              <SafeImage src={item.product.imageUrl} fallback={productArt(item.product.category)} alt={item.product.name} className="h-full w-full object-cover" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-bold text-heading">{item.product.name}</p>
              <p className="mt-1 font-extrabold text-heading">{rupees(item.product.price * item.quantity)}</p>
              <div className="mt-2"><Stepper id={item.id} slug={item.slug} quantity={item.quantity} max={item.max} /></div>
            </div>
          </li>
        ))}
      </ul>
      <div className="space-y-3">
        <Bill subtotal={shop.subtotal} delivery={shop.delivery} total={shop.total} />
        <Link href="/checkout" className={`${primaryClass} block text-center`}>Checkout</Link>
      </div>
    </div>
  );
}

const FIELDS = [
  { key: "name", label: "Full name", auto: "name" },
  { key: "phone", label: "Mobile number", auto: "tel-national" },
  { key: "address", label: "Address", auto: "street-address" },
  { key: "city", label: "City", auto: "address-level2" },
  { key: "state", label: "State", auto: "address-level1" },
  { key: "pinCode", label: "PIN code", auto: "postal-code" },
] as const;

type Form = Record<(typeof FIELDS)[number]["key"], string>;

function AddressForm({ shop }: { shop: ReturnType<typeof useShop> }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [sankalp, setSankalp] = useState({ name: "", gotra: "", rashi: "" });
  const [method, setMethod] = useState<"ONLINE" | "COD" | "">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestKey] = useState(() => `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    request<User>("GET", "/auth/me")
      .then((u) => {
        setForm({ name: u.name || "", phone: (u.phone || "").replace(/^\+91/, ""), address: u.address || "", city: u.city || "", state: u.state || "", pinCode: u.pinCode || "" });
        setSankalp({ name: u.name || "", gotra: u.gotra || "", rashi: u.rashi || "" });
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  if (!form) return <p className="text-body">{error || "Loading…"}</p>;

  const online = Boolean(shop.settings?.onlinePayment);
  const options = [
    { id: "ONLINE" as const, label: online ? "Pay online" : "Pay online • Coming soon", disabled: !online },
    ...(shop.settings?.allowCod ? [{ id: "COD" as const, label: "Cash on delivery", disabled: false }] : []),
  ];
  const available = options.filter((o) => !o.disabled);
  const selected = available.find((o) => o.id === method)?.id ?? available[0]?.id;
  const astro = shop.items.some((i) => ASTRO.includes(i.product.category));

  const place = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const order = await request<Order & { paymentUrl: string | null }>("POST", "/me/orders", {
        ...form,
        items: shop.items.map((i) => ({ productId: i.id, quantity: i.quantity })),
        paymentMethod: selected,
        channel: "web",
        requestKey,
        ...(astro ? { sankalpName: sankalp.name, sankalpGotra: sankalp.gotra, sankalpRashi: sankalp.rashi } : {}),
      });
      clearCart();
      if (order.paymentUrl) window.location.assign(order.paymentUrl);
      else router.replace(`/orders/view?id=${order.orderId}&placed=1`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
      if (e instanceof ShopError && (e.status === 409 || e.status === 404)) shop.reload();
    }
  };

  return (
    <form onSubmit={place} className="space-y-4">
      <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-heading">Delivery address</h2>
        {FIELDS.map((f) => (
          <label key={f.key} className="block text-xs font-bold text-muted">
            {f.label}
            <input
              className={`${fieldClass} mt-1`}
              autoComplete={f.auto}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              inputMode={f.key === "phone" || f.key === "pinCode" ? "numeric" : undefined}
              pattern={f.key === "pinCode" ? "[1-9][0-9]{5}" : f.key === "phone" ? "[6-9][0-9]{9}" : undefined}
              maxLength={f.key === "pinCode" ? 6 : f.key === "phone" ? 10 : f.key === "address" ? 300 : 80}
              minLength={f.key === "address" ? 5 : 2}
              required
            />
          </label>
        ))}
      </section>

      {astro ? (
        <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-heading">Sankalp details (optional)</h2>
          {(["name", "gotra", "rashi"] as const).map((key) => (
            <input key={key} className={fieldClass} placeholder={key === "name" ? "Name" : key === "gotra" ? "Gotra" : "Rashi"} aria-label={`Sankalp ${key}`} value={sankalp[key]} onChange={(e) => setSankalp({ ...sankalp, [key]: e.target.value })} maxLength={60} />
          ))}
        </section>
      ) : null}

      <section className="space-y-2 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-heading">Payment</h2>
        {options.map((o) => (
          <label key={o.id} className={`flex  items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-bold text-heading ${selected === o.id ? "border-saffron bg-soft" : "border-line"} ${o.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
            <input type="radio" name="payment" disabled={o.disabled} checked={selected === o.id} onChange={() => setMethod(o.id)} className="accent-[#D9480F]" />
            {o.label}
          </label>
        ))}
        {available.length ? null : <p className="text-sm text-body">Online ordering is paused. Please order on WhatsApp.</p>}
      </section>

      {error ? <p role="alert" className="text-sm font-semibold text-[#DC2626]">{error}</p> : null}
      <button type="submit" disabled={busy || !selected} className={primaryClass}>
        {busy ? "Please wait…" : `${selected === "ONLINE" ? "Pay" : "Place order"} • ${rupees(shop.total)}`}
      </button>
      <button type="button" onClick={signOut} className="w-full text-sm font-bold text-muted">Use another account</button>
    </form>
  );
}

export function CheckoutView() {
  const shop = useShop();
  const token = useToken();
  const lines = useCart();
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    if (lines.length) setPlaced(true);
  }, [lines.length]);

  if (shop.error) return <Problem message={shop.error} retry={shop.reload} />;
  if (token === null || (!shop.ready && lines.length)) return <p className="text-body">Loading…</p>;
  if (!lines.length) return placed ? <p className="text-body">Please wait…</p> : <Empty />;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div>{token ? <AddressForm shop={shop} /> : <SignIn />}</div>
      <div className="space-y-3">
        <ul className="space-y-1.5 rounded-3xl border border-line bg-surface p-5 text-sm text-body">
          {shop.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3"><span className="line-clamp-1">{i.product.name} × {i.quantity}</span><span className="shrink-0 font-bold text-heading">{rupees(i.product.price * i.quantity)}</span></li>
          ))}
        </ul>
        <Bill subtotal={shop.subtotal} delivery={shop.delivery} total={shop.total} />
      </div>
    </div>
  );
}
