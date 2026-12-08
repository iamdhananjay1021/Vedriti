"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { rupees } from "../lib/api";
import { errorText, Order, request, signOut, useToken } from "../lib/shop";
import { primaryClass, SignIn } from "./SignIn";

const STATUS: Record<string, string> = {
  PLACED: "Order placed",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const label = (status: string) => STATUS[status] ?? status.replace(/_/g, " ").toLowerCase();
const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const paymentLabel = (order: Order) => {
  if (order.paymentStatus === "REFUNDED") return "Refunded";
  if (order.refundStatus) return "Refund in progress";
  if (order.paymentStatus === "PAID") return order.paymentMethod === "COD" ? "Paid" : "Paid online";
  if (order.paymentMethod === "COD") return "Cash on delivery";
  return order.status === "CANCELLED" ? "Not paid" : "Payment pending";
};

const bannerText = (order: Order, payment: string, placed: boolean) => {
  if (payment === "refunded" || (payment && order.refundStatus)) return "Your money is being returned to your original payment method.";
  if (payment && order.paymentStatus === "PAID") return "Payment successful. Your order is confirmed.";
  if (payment === "failed") return "Payment was not completed.";
  return placed ? "Your order is placed." : "";
};

function useLoad<T>(path: string | null) {
  const token = useToken();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    if (!token || !path) return;
    request<T>("GET", path)
      .then((value) => {
        setData(value);
        setError("");
      })
      .catch((e) => setError(errorText(e)));
  }, [token, path]);

  useEffect(reload, [reload]);

  return { token, data: token ? data : null, error, reload, setData };
}

export function OrderList() {
  const { token, data, error } = useLoad<Order[]>("/me/orders");
  if (token === null) return <p className="text-body">Loading…</p>;
  if (!token) return <div className="mx-auto max-w-md"><SignIn /></div>;
  if (error) return <p role="alert" className="font-semibold text-body">{error}</p>;
  if (!data) return <p className="text-body">Loading…</p>;
  return (
    <div className="space-y-3">
      {data.length ? (
        data.map((order) => (
          <Link key={order.orderId} href={`/orders/view?id=${order.orderId}`} className="block rounded-3xl border border-line bg-surface p-5 transition-shadow hover:shadow-lg hover:shadow-saffron/10">
            <div className="flex justify-between gap-3">
              <p className="font-extrabold text-heading">{label(order.status)}</p>
              <p className="font-extrabold text-heading">{rupees(order.totalAmount)}</p>
            </div>
            <p className="mt-1 line-clamp-1 text-sm text-body">{order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
            <p className="mt-1 text-xs font-semibold text-muted">#{order.orderId} • {day(order.createdAt)} • {paymentLabel(order)}</p>
          </Link>
        ))
      ) : (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center">
          <p className="font-semibold text-body">No orders yet</p>
          <Link href="/store" className="mt-4 inline-flex rounded-full bg-saffron px-6 py-3 text-sm font-bold text-white">Go to store</Link>
        </div>
      )}
      <button type="button" onClick={signOut} className="text-sm font-bold text-muted">Log out</button>
    </div>
  );
}

export function OrderDetail() {
  const [query, setQuery] = useState<{ id: string; payment: string; placed: boolean } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") ?? "";
    setQuery({ id: /^[A-Za-z0-9-]{4,40}$/.test(id) ? id : "", payment: params.get("payment") ?? "", placed: params.get("placed") === "1" });
  }, []);

  const { token, data: order, error, reload, setData } = useLoad<Order>(query?.id ? `/me/orders/${query.id}` : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [checks, setChecks] = useState(0);
  const waiting = Boolean(query?.payment) && order?.paymentStatus === "PENDING" && order.status !== "CANCELLED";

  useEffect(() => {
    if (!waiting || checks >= 5) return;
    const timer = setTimeout(() => {
      reload();
      setChecks((n) => n + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [waiting, checks, reload]);

  if (token === null || !query) return <p className="text-body">Loading…</p>;
  if (!token) return <div className="mx-auto max-w-md"><SignIn /></div>;
  if (!query.id || error) return <p role="alert" className="font-semibold text-body">{error || "Order not found"}</p>;
  if (!order) return <p className="text-body">Loading…</p>;

  const unpaid = order.paymentMethod === "ONLINE" && order.paymentStatus === "PENDING" && order.status !== "CANCELLED";
  const banner = bannerText(order, query.payment, query.placed);

  const act = async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await task();
    } catch (e) {
      setMessage(errorText(e));
      reload();
    } finally {
      setBusy(false);
    }
  };

  const pay = () =>
    act(async () => {
      const { paymentUrl } = await request<{ paymentUrl: string }>("POST", "/me/payments/pay-now", { type: "order", reference: order.orderId });
      window.location.assign(paymentUrl);
    });

  const cancel = () => {
    if (window.confirm("Cancel this order?")) act(async () => setData(await request<Order>("POST", `/me/orders/${order.orderId}/cancel`, {})));
  };

  return (
    <div className="space-y-4">
      {banner ? <p role="status" className="rounded-2xl bg-soft px-4 py-3 text-sm font-bold text-heading">{banner}</p> : null}
      <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <p className="text-xl font-extrabold text-heading">{label(order.status)}</p>
        <p className="mt-1 text-xs font-semibold text-muted">#{order.orderId} • {day(order.createdAt)} • {paymentLabel(order)}</p>
        {order.trackingNumber ? <p className="mt-2 text-sm text-body">{order.courierPartner} {order.trackingNumber}</p> : null}
        <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-body">
          {order.items.map((i) => (
            <li key={i.productId} className="flex justify-between gap-3"><span>{i.name} × {i.quantity}</span><span className="shrink-0 font-bold text-heading">{rupees(i.totalPrice)}</span></li>
          ))}
          <li className="flex justify-between"><span>Delivery</span><span>{order.deliveryCharge ? rupees(order.deliveryCharge) : "Free"}</span></li>
          <li className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-heading"><span>Total</span><span>{rupees(order.totalAmount)}</span></li>
        </ul>
      </section>
      <section className="rounded-3xl border border-line bg-surface p-5 text-sm leading-relaxed text-body sm:p-6">
        <p className="font-bold text-heading">{order.name}</p>
        <p>{order.address}, {order.city}, {order.state} - {order.pinCode}</p>
        <p>{order.phone}</p>
      </section>
      {message ? <p role="alert" className="text-sm font-semibold text-[#DC2626]">{message}</p> : null}
      {unpaid ? <button type="button" disabled={busy} onClick={pay} className={primaryClass}>Pay {rupees(order.totalAmount)}</button> : null}
      <div className="flex justify-between text-sm font-bold">
        <Link href="/orders" className="text-saffron">All orders</Link>
        {["PLACED", "CONFIRMED"].includes(order.status) ? <button type="button" disabled={busy} onClick={cancel} className="text-muted">Cancel order</button> : null}
      </div>
    </div>
  );
}
