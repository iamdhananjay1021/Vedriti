import type { Metadata } from "next";
import { PlayButton } from "../../components/Buttons";
import { ProductCard } from "../../components/Cards";
import { getProducts, getSettings, rupees } from "../../lib/api";
import { breadcrumbs, JsonLd, pageMeta } from "../../lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Puja Samagri, Rudraksha, Gemstones & Yantra Online",
  description: "Order puja kits, rudraksha mala, gemstones, yantra and bracelets from VedRit.",
  path: "/store",
});

const CATEGORIES = [
  { id: "puja-kits", label: "Puja kits", keys: ["PUJA_KIT"] },
  { id: "rudraksha", label: "Rudraksha", keys: ["RUDRAKSHA"] },
  { id: "gemstones", label: "Gemstones", keys: ["GEMSTONE"] },
  { id: "yantra", label: "Yantra", keys: ["YANTRA"] },
  { id: "bracelets", label: "Bracelets", keys: ["BRACELET"] },
];

export default async function StorePage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  const known = CATEGORIES.flatMap((c) => c.keys);
  const groups = [
    ...CATEGORIES.map((c) => ({ ...c, items: products.filter((p) => c.keys.includes(p.category)) })),
    { id: "samagri", label: "Samagri", items: products.filter((p) => !known.includes(p.category)) },
  ].filter((g) => g.items.length);

  const graph = [
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Puja store", path: "/store" },
    ]),
    ...products
      .filter((p) => p.imageUrl)
      .map((p) => ({
        "@type": "Product",
        name: p.name,
        image: p.imageUrl,
        ...(p.tagline ? { description: p.tagline } : {}),
        offers: { "@type": "Offer", price: p.price, priceCurrency: "INR", availability: `https://schema.org/${p.inStock === false ? "OutOfStock" : "InStock"}` },
      })),
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd graph={graph} />
      <h1 className="text-3xl font-extrabold tracking-tight text-heading sm:text-4xl">Puja store</h1>
      {settings.freeDeliveryAbove ? <p className="mt-2 text-sm font-semibold text-saffron">Free delivery above {rupees(settings.freeDeliveryAbove)}</p> : null}

      {groups.length ? (
        <>
          <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
            {groups.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold text-heading hover:border-saffron hover:text-saffron">
                {g.label}
              </a>
            ))}
          </nav>
          {groups.map((g) => (
            <section key={g.id} id={g.id} className="scroll-mt-20 pt-10">
              <h2 className="text-xl font-extrabold text-heading">{g.label}</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {g.items.map((product) => (
                  <ProductCard key={product.slug} product={product} whatsapp={settings.whatsappNumber} />
                ))}
              </div>
            </section>
          ))}
        </>
      ) : (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-8 text-center">
          <p className="font-semibold text-body">The store could not be loaded. Please try again, or shop in the app.</p>
          <PlayButton className="mt-4" />
        </div>
      )}
    </main>
  );
}
