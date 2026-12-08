import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, Star } from "lucide-react";
import { CallButton, PlayButton, WhatsAppButton } from "../components/Buttons";
import { ProductCard, PujaCard } from "../components/Cards";
import { SafeImage } from "../components/SafeImage";
import { getHome, getProducts, getPujas, getSettings, PLAY_URL, rupees, SITE_URL, waUrl } from "../lib/api";
import { absolute, JsonLd, ORG_ID } from "../lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const DEITIES = [
  { art: "deity-ganesha", name: "Lord Ganesha" },
  { art: "deity-shiva", name: "Lord Shiva" },
  { art: "deity-lakshmi", name: "Goddess Lakshmi" },
  { art: "deity-hanuman", name: "Lord Hanuman" },
];

const KUNDLI = [
  { key: "JANAM_KUNDLI", art: "janam-kundli", title: "Janam Kundli", text: "A complete reading of your birth chart with practical remedies." },
  { key: "GUNA_MILAN", art: "guna-milan", title: "Kundli Milan", text: "Match making for marriage with the 36 guna method." },
  { key: "DOSHA_NIVARAN", art: "dosha-nivaran", title: "Dosha Nivaran", text: "Guidance on Mangal, Kaal Sarp, Pitra and Shani Sade Sati." },
  { key: "GENERAL_QUERY", art: "general-query", title: "Ask a question", text: "Career, marriage, health, business or muhurat." },
];

const STEPS = [
  { n: "1", title: "Choose a service", text: "Pick a puja, an appointment, a puja kit or a kundli reading." },
  { n: "2", title: "Order or book", text: "Order puja items here or in the app. Book pujas in the app or on WhatsApp." },
  { n: "3", title: "Pandit Ji takes care of the rest", text: "Get your confirmation and track everything in the app." },
];

const FAQS = [
  { q: "Where can I get the app?", a: "VedRit is available on Google Play. Use the Google Play button on this page." },
  { q: "How do I sign up?", a: "Enter your email and mobile number in the app and confirm with the 6-digit code we send you." },
  { q: "Can the puja be done online?", a: "Many pujas can be attended by video. Some can also be performed at your home or at a temple. The options are shown on each puja." },
  { q: "Can I order without the app?", a: "Yes. You can order puja items on this website. To book a puja without the app, send us a WhatsApp message or call us." },
  { q: "Can I see my website order in the app?", a: "Yes. Login with the same email or mobile number and your orders appear in both places." },
  { q: "How does the kundli reading work?", a: "You send your date, time and place of birth along with your questions. Pandit Ji reviews them personally and replies." },
  { q: "Is my information safe?", a: "Your details are sent over encrypted connections and shared only with the people who need them to serve you. You can delete your account from the app at any time." },
];

function Heading({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="text-2xl font-extrabold tracking-tight text-heading sm:text-3xl">{title}</h2>
      {href ? (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-saffron">
          {link} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

export default async function HomePage() {
  const [settings, pujas, products, home] = await Promise.all([getSettings(), getPujas(), getProducts(), getHome()]);
  const { whatsappNumber: whatsapp, supportPhone: phone, supportEmail: email, consultation, kundliFees } = settings;
  const testimonials = home.testimonials ?? [];
  const specialities = home.pandit?.specialities ?? [];

  const graph = [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "VedRit",
      url: SITE_URL,
      logo: absolute("/icon.png"),
      email,
      ...(phone ? { telephone: phone } : {}),
    },
    { "@type": "WebSite", name: "VedRit", url: SITE_URL, inLanguage: "en-IN", publisher: { "@id": ORG_ID } },
    ...(settings.templeAddress
      ? [
          {
            "@type": "ProfessionalService",
            name: "VedRit",
            url: SITE_URL,
            image: absolute("/og.png"),
            email,
            ...(phone ? { telephone: phone } : {}),
            address: { "@type": "PostalAddress", streetAddress: settings.templeAddress, addressCountry: "IN" },
          },
        ]
      : []),
    {
      "@type": "MobileApplication",
      name: "VedRit",
      operatingSystem: "Android",
      applicationCategory: "LifestyleApplication",
      downloadUrl: PLAY_URL,
      installUrl: PLAY_URL,
      offers: { "@type": "Offer", price: 0, priceCurrency: "INR" },
      publisher: { "@id": ORG_ID },
    },
    { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];

  return (
    <main>
      <JsonLd graph={graph} />

      <section className="overflow-hidden bg-gradient-to-br from-[#FFE8D2] via-[#FFF3EA] to-[#FFE3E6]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 md:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-heading sm:text-6xl">
              Pandit Ji, now <span className="bg-gradient-to-r from-[#F97316] to-[#E93E63] bg-clip-text text-transparent">one tap away</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-body sm:text-lg">
              Book pujas and appointments, order puja kits and send your kundli details to Pandit Ji.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PlayButton />
              <WhatsAppButton number={whatsapp} message="Namaste Pandit Ji, I would like to book a puja." label="Book on WhatsApp" />
              <CallButton phone={phone} />
            </div>
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
            {DEITIES.map((deity, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={deity.art}
                src={`/art/${deity.art}.jpg`}
                alt={deity.name}
                className={`aspect-[4/5] w-full rounded-t-full rounded-b-3xl border-4 border-white object-cover shadow-xl shadow-saffron/20 ${i % 2 ? "translate-y-5" : ""}`}
              />
            ))}
          </div>
        </div>
      </section>

      {pujas.length ? (
        <section id="pujas" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
          <Heading title="Pujas" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pujas.map((puja) => (
              <PujaCard key={puja.slug} puja={puja} />
            ))}
          </div>
        </section>
      ) : null}

      <section id="pandit" className="scroll-mt-20 bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[320px_1fr]">
          <div className="mx-auto w-full max-w-xs overflow-hidden rounded-t-full rounded-b-3xl border-4 border-white bg-soft shadow-xl shadow-saffron/20">
            <SafeImage src={home.pandit?.photoUrl} fallback="/art/tile-appointment.jpg" alt={settings.panditName} className="aspect-[4/5] w-full object-cover" />
          </div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-heading">{settings.panditName}</h2>
            {settings.panditTitle ? <p className="mt-1 font-semibold text-saffron">{settings.panditTitle}</p> : null}
            {settings.experienceYears ? (
              <p className="mt-4 inline-flex items-baseline gap-2 rounded-full bg-soft px-4 py-2">
                <span className="text-xl font-extrabold text-saffron">{settings.experienceYears}+</span>
                <span className="text-sm font-bold text-heading">years of experience</span>
              </p>
            ) : null}
            {home.pandit?.quote ? <blockquote className="mt-4 border-l-4 border-saffron pl-4 text-lg font-semibold text-heading">“{home.pandit.quote}”</blockquote> : null}
            {settings.panditBio ? <p className="mt-4 max-w-2xl leading-relaxed text-body">{settings.panditBio}</p> : null}
            {specialities.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {specialities.map((s) => (
                  <li key={s} className="rounded-full bg-soft px-3 py-1.5 text-xs font-bold text-saffron">{s}</li>
                ))}
              </ul>
            ) : null}
            {consultation?.enabled ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <WhatsAppButton
                  number={whatsapp}
                  message="Namaste Pandit Ji, I would like to book a consultation."
                  label={`Book consultation${consultation.fee ? ` • ${rupees(consultation.fee)}` : ""}`}
                />
                <CallButton phone={phone} />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {products.length ? (
        <section id="store" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
          <Heading title="Puja store" href="/store" link="View all" />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      <section id="kundli" className="scroll-mt-20 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <Heading title="Kundli & Jyotish" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KUNDLI.map((item) => {
              const fee = kundliFees?.[item.key];
              const body = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/art/kundli-${item.art}.jpg`} alt={item.title} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  <div className="p-4">
                    <h3 className="font-bold text-heading">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-body">{item.text}</p>
                    {fee ? <p className="mt-3 text-lg font-extrabold text-saffron">{rupees(fee)}</p> : null}
                  </div>
                </>
              );
              const style = "block overflow-hidden rounded-3xl border border-line bg-bg transition-shadow hover:shadow-xl hover:shadow-saffron/10";
              return whatsapp ? (
                <a key={item.key} href={waUrl(whatsapp, `Namaste Pandit Ji, I would like ${item.title}.`)} target="_blank" rel="noopener" className={style}>
                  {body}
                </a>
              ) : (
                <div key={item.key} className={style}>{body}</div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
        <Heading title="How it works" />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-3xl border border-line bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-saffron text-sm font-extrabold text-white">{s.n}</span>
              <h3 className="mt-4 text-lg font-bold text-heading">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-body">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {testimonials.length ? (
        <section className="bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <Heading title="Devotee reviews" />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {testimonials.map((t, i) => (
                <figure key={`${t.name}-${i}`} className="rounded-3xl border border-line bg-bg p-5">
                  <div className="flex gap-0.5 text-[#F59E0B]" aria-label={`${t.rating ?? 5} out of 5`}>
                    {Array.from({ length: t.rating ?? 5 }).map((_, n) => (
                      <Star key={n} className="h-4 w-4 fill-current" aria-hidden />
                    ))}
                  </div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-body">{t.text}</blockquote>
                  <figcaption className="mt-4 text-sm font-bold text-heading">
                    {t.name}
                    <span className="block text-xs font-medium text-muted">{[t.city, t.puja].filter(Boolean).join(" • ")}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
        <Heading title="FAQ" />
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-line bg-surface px-5 py-4 open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-heading [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-saffron transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-body">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="rounded-[2rem] bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#BE2D4E] px-5 py-10 text-center text-white sm:px-12 sm:py-14">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">Have a question?</h2>
          {settings.templeAddress ? <p className="mx-auto mt-3 max-w-xl text-white">{settings.templeAddress}</p> : null}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <PlayButton />
            <WhatsAppButton number={whatsapp} message="Namaste Pandit Ji, I have a question." />
            <CallButton phone={phone} />
            <a href={`mailto:${email}`} className="inline-flex items-center rounded-full bg-white px-5 py-3 text-sm font-bold text-saffron">
              {email}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
