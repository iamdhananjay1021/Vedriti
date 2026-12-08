import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { CallButton, PlayButton, WhatsAppButton } from "../../../components/Buttons";
import { ProductCard } from "../../../components/Cards";
import { SafeImage } from "../../../components/SafeImage";
import { OpenInAppButton, TrackView } from "../../../components/Tracking";
import { AddToCart, BuyNow } from "../../../components/Shop";
import { getProducts, getSettings, productArt, rupees } from "../../../lib/api";
import { absolute, breadcrumbs, JsonLd, pageMeta } from "../../../lib/seo";

type Props = { params: Promise<{ slug: string }> };

const findProduct = async (slug: string) => (await getProducts()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) return { title: "Product" };
  return pageMeta({
    title: `${product.name} - ${rupees(product.price)}`,
    description: [product.tagline || product.description, `Order ${product.name} from VedRit.`].filter(Boolean).join(" ").slice(0, 160),
    path: `/store/${slug}`,
    image: product.imageUrl,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = products.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 4);
  const soldOut = product.inStock === false;
  const included = (product.itemsIncluded ?? []).map((i) => (typeof i === "string" ? i : [i.name, i.quantity].filter(Boolean).join(" • ")));
  const graph = [
    {
      "@type": "Product",
      name: product.name,
      url: absolute(`/store/${product.slug}`),
      ...(product.imageUrl ? { image: product.imageUrl } : {}),
      ...(product.description ? { description: product.description } : {}),
      brand: { "@type": "Brand", name: "VedRit" },
      offers: { "@type": "Offer", price: product.price, priceCurrency: "INR", availability: `https://schema.org/${soldOut ? "OutOfStock" : "InStock"}` },
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Puja store", path: "/store" },
      { name: product.name, path: `/store/${product.slug}` },
    ]),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <JsonLd graph={graph} />
      <TrackView itemType="product" slug={product.slug} />
      <Link href="/store" className="inline-flex items-center gap-1.5 text-sm font-bold text-saffron">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Puja store
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-2" data-item={`product:${product.slug}`}>
        <div className="overflow-hidden rounded-3xl bg-soft">
          <SafeImage src={product.imageUrl} fallback={productArt(product.category)} alt={product.name} className="aspect-square w-full object-cover" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-heading">{product.name}</h1>
          {product.tagline ? <p className="mt-2 text-body">{product.tagline}</p> : null}
          <p className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-saffron">{rupees(product.price)}</span>
            {product.originalPrice && product.originalPrice > product.price ? <span className="text-muted line-through">{rupees(product.originalPrice)}</span> : null}
          </p>
          {soldOut ? <p className="mt-3 inline-block rounded-full bg-soft px-4 py-2 text-sm font-bold text-muted">Out of stock</p> : null}
          {soldOut ? null : (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <AddToCart id={product.id} slug={product.slug} max={product.stockQuantity} large />
              <BuyNow id={product.id} slug={product.slug} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            <OpenInAppButton type="product" slug={product.slug} />
            {soldOut ? null : <WhatsAppButton number={settings.whatsappNumber} message={`Namaste, I would like to order: ${product.name} (${rupees(product.price)})`} label="Order on WhatsApp" />}
            <CallButton phone={settings.supportPhone} />
          </div>
          <div className="mt-3">
            <PlayButton />
          </div>
          {product.description ? <p className="mt-6 whitespace-pre-line leading-relaxed text-body">{product.description}</p> : null}
        </div>
      </div>

      {included.length ? (
        <section className="mt-8 rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-heading">In this pack</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {included.map((item, i) => (
              <li key={`${item}-${i}`} className="flex gap-2 text-sm text-body">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-saffron" aria-hidden /> {item}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {related.length ? (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-heading">More like this</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
