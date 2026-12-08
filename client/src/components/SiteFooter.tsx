import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Logo } from "./Logo";
import { PlayButton } from "./Buttons";
import { getSettings, telUrl, waUrl } from "../lib/api";

const LEGAL = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/delete-account", label: "Delete account" },
];

const EXPLORE = [
  { href: "/#pujas", label: "Pujas" },
  { href: "/store", label: "Puja store" },
  { href: "/#kundli", label: "Kundli" },
  { href: "/#faq", label: "FAQ" },
];

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-heading">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-body transition-colors hover:text-saffron">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function SiteFooter() {
  const { supportEmail, supportPhone, whatsappNumber, templeAddress } = await getSettings();
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo size={36} />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">Puja, appointments and kundli with Pandit Ji, made simple.</p>
          <PlayButton className="mt-4" />
        </div>
        <Column title="Explore" links={EXPLORE} />
        <Column title="Legal" links={LEGAL} />
        <div className="space-y-1.5 text-sm text-body">
          <h3 className="mb-3 text-sm font-bold text-heading">Contact</h3>
          <p>
            <a href={`mailto:${supportEmail}`} className="break-all hover:text-saffron">{supportEmail}</a>
          </p>
          {supportPhone ? (
            <p>
              <a href={telUrl(supportPhone)} className="hover:text-saffron">{supportPhone}</a>
            </p>
          ) : null}
          {templeAddress ? <p className="text-muted">{templeAddress}</p> : null}
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">© {new Date().getFullYear()} VedRit. All rights reserved.</div>
      {whatsappNumber ? (
        <a
          href={waUrl(whatsappNumber, "Namaste Pandit Ji, I have a question.")}
          target="_blank"
          rel="noopener"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-xl shadow-black/20 transition-transform hover:scale-105"
        >
          <MessageCircle className="h-7 w-7" aria-hidden />
        </a>
      ) : null}
    </footer>
  );
}
