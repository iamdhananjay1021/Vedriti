import type { Metadata } from "next";
import { OrderList } from "../../components/Orders";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="mx-auto min-h-[60vh] max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-heading">My orders</h1>
      <OrderList />
    </main>
  );
}
