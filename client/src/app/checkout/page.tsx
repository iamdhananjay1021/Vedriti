import type { Metadata } from "next";
import { CheckoutView } from "../../components/Checkout";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-heading">Checkout</h1>
      <CheckoutView />
    </main>
  );
}
