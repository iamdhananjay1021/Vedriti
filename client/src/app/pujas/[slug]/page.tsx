import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, MapPin } from "lucide-react";
import { CallButton, PlayButton, WhatsAppButton } from "../../../components/Buttons";
import { SafeImage } from "../../../components/SafeImage";
import { OpenInAppButton, TrackView } from "../../../components/Tracking";
import { duration, getPujas, getSettings, modeLabel, rupees } from "../../../lib/api";
import { absolute, breadcrumbs, JsonLd, ORG_ID, pageMeta } from "../../../lib/seo";

type Props = { params: Promise<{ slug: string }> };

const findPuja = async (slug: string) => (await getPujas()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const puja = await findPuja(slug);
  if (!puja) return { title: "Puja" };
  const price = puja.startingPrice ? `From ${rupees(puja.startingPrice)}.` : "";
  return pageMeta({
    title: `${puja.name} - Book Online`,
    description: [puja.subtitle || puja.description, price, "Book with Pandit Ji on VedRit."].filter(Boolean).join(" "),
    path: `/pujas/${slug}`,
    image: puja.imageUrl,
  });
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-extrabold text-heading">{title}</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={`${item}-${i}`} className="flex gap-2 text-sm leading-relaxed text-body">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-saffron" aria-hidden /> {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function PujaPage({ params }: Props) {
  const { slug } = await params;
  const [puja, settings] = await Promise.all([findPuja(slug), getSettings()]);
  if (!puja) notFound();

  const packages = [puja.packages?.panditOnly, puja.packages?.withSamagri].filter((p) => p?.enabled).map((p) => p!);
  const items = (puja.items ?? []).map((i) => (typeof i === "string" ? i : [i.name, i.quantity].filter(Boolean).join(" • ")));
  const graph = [
    {
      "@type": "Service",
      name: puja.name,
      description: puja.description || puja.subtitle,
      url: absolute(`/pujas/${puja.slug}`),
      ...(puja.imageUrl ? { image: puja.imageUrl } : {}),
      serviceType: "Puja",
      areaServed: "IN",
      provider: { "@type": "Organization", "@id": ORG_ID, name: "VedRit" },
      offers: packages.map((p) => ({ "@type": "Offer", name: p.name, price: p.price, priceCurrency: "INR" })),
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: puja.name, path: `/pujas/${puja.slug}` },
    ]),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <JsonLd graph={graph} />
      <TrackView itemType="puja" slug={puja.slug} />
      <Link href="/#pujas" className="inline-flex items-center gap-1.5 text-sm font-bold text-saffron">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All pujas
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-2" data-item={`puja:${puja.slug}`}>
        <div className="overflow-hidden rounded-3xl bg-soft">
          <SafeImage src={puja.imageUrl} fallback="/art/tile-puja.jpg" alt={puja.name} className="aspect-[4/3] w-full object-cover" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-heading">{puja.name}</h1>
          {puja.subtitle ? <p className="mt-2 text-body">{puja.subtitle}</p> : null}
          <p className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-saffron">
            {puja.durationMinutes ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden /> {duration(puja.durationMinutes)}
              </span>
            ) : null}
            {puja.modes?.length ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> {puja.modes.map(modeLabel).join(", ")}
              </span>
            ) : null}
          </p>
          {puja.description ? <p className="mt-4 leading-relaxed text-body">{puja.description}</p> : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <OpenInAppButton type="puja" slug={puja.slug} />
            <WhatsAppButton number={settings.whatsappNumber} message={`Namaste Pandit Ji, I would like to book ${puja.name}.`} label="Book on WhatsApp" />
            <CallButton phone={settings.supportPhone} />
            <PlayButton />
          </div>
        </div>
      </div>

      {packages.length ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {packages.map((pack) => (
            <section key={pack.name} className="flex flex-col rounded-3xl border border-line bg-surface p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-heading">{pack.name}</h2>
              <p className="mt-1 text-2xl font-extrabold text-saffron">{rupees(pack.price)}</p>
              {pack.tagline ? <p className="mt-1 text-sm text-muted">{pack.tagline}</p> : null}
              <ul className="mt-3 space-y-2">
                {(pack.features ?? []).map((f) => (
                  <li key={f} className="flex gap-2 text-sm text-body">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-saffron" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-4">
                <WhatsAppButton number={settings.whatsappNumber} message={`Namaste Pandit Ji, I would like to book ${puja.name} - ${pack.name} (${rupees(pack.price)}).`} label="Choose this" className="w-full" />
              </div>
            </section>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {puja.significance ? (
          <section className="rounded-3xl bg-soft p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-heading">Significance</h2>
            <p className="mt-2 text-sm leading-relaxed text-body">{puja.significance}</p>
          </section>
        ) : null}
        <List title="Samagri" items={items} />
        <List title="Preparation" items={puja.preparationSteps ?? []} />
        <List title="Suitable occasions" items={puja.suitableOccasions ?? []} />
      </div>
    </main>
  );
}
