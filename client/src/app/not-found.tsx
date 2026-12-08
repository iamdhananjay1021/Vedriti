import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-saffron">404</p>
      <h1 className="mt-3 text-2xl font-extrabold text-heading">Page not found</h1>
      <Link href="/" className="mt-6 inline-flex rounded-full bg-saffron px-6 py-3 text-sm font-bold text-white">
        Go to home
      </Link>
    </main>
  );
}
