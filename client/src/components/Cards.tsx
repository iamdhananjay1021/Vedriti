import { ArrowRight, Clock } from "lucide-react";
import { duration, modeLabel, productArt, Product, Puja, rupees, waUrl } from "../lib/api";
import { SafeImage } from "./SafeImage";
import { ItemLink } from "./Tracking";

export function PujaCard({ puja }: { puja: Puja }) {
  return (
    <ItemLink type="puja" slug={puja.slug} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface transition-shadow hover:shadow-xl hover:shadow-saffron/10">
      <div className="aspect-[4/3] overflow-hidden bg-soft">
        <SafeImage src={puja.imageUrl} fallback="/art/tile-puja.jpg" alt={puja.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold leading-snug text-heading">{puja.name}</h3>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted">
          {puja.durationMinutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {duration(puja.durationMinutes)}
            </span>
          ) : null}
          <span>{(puja.modes ?? []).map(modeLabel).join(" • ")}</span>
        </p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-extrabold text-heading">{puja.startingPrice ? rupees(puja.startingPrice) : ""}</span>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-saffron text-white">
            <ArrowRight className="h-4 w-4" aria-hidden />
          </span>
        </div>
      </div>
    </ItemLink>
  );
}

export function ProductCard({ product, whatsapp }: { product: Product; whatsapp: string }) {
  const soldOut = product.inStock === false;
  return (
    <div data-item={`product:${product.slug}`} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface transition-shadow hover:shadow-xl hover:shadow-saffron/10">
      <ItemLink type="product" slug={product.slug} className="block aspect-square overflow-hidden bg-soft" label={product.name}>
        <SafeImage src={product.imageUrl} fallback={productArt(product.category)} alt={product.name} className="h-full w-full object-cover" />
      </ItemLink>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-heading">
          <ItemLink type="product" slug={product.slug}>{product.name}</ItemLink>
        </h3>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold text-heading">{rupees(product.price)}</span>
          {product.originalPrice && product.originalPrice > product.price ? <span className="text-xs text-muted line-through">{rupees(product.originalPrice)}</span> : null}
        </p>
        <div className="mt-auto pt-3">
          {soldOut ? (
            <span className="block rounded-full bg-soft py-2.5 text-center text-xs font-bold text-muted">Out of stock</span>
          ) : whatsapp ? (
            <a
              href={waUrl(whatsapp, `Namaste, I would like to order: ${product.name} (${rupees(product.price)})`)}
              target="_blank"
              rel="noopener"
              className="block rounded-full bg-saffron py-2.5 text-center text-xs font-bold text-white transition-colors hover:bg-saffron-dark"
            >
              Order on WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
