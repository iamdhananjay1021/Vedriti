import Link from "next/link";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { PLAY_URL } from "../lib/api";
import { CartButton } from "./Shop";

const LINKS = [
  { href: "/#pujas", label: "Pujas" },
  { href: "/store", label: "Store" },
  { href: "/#kundli", label: "Kundli" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

const MENU = [...LINKS, { href: "/orders", label: "My orders" }];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="VedRit home">
          <Logo size={38} />
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-body md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="transition-colors hover:text-saffron">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/orders" className="hidden text-sm font-semibold text-body hover:text-saffron lg:block">
            My orders
          </Link>
          <CartButton />
          <a href={PLAY_URL} target="_blank" rel="noopener" className="rounded-full bg-saffron px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-saffron-dark">
            Get the app
          </a>
          <MobileMenu links={MENU} />
        </div>
      </div>
    </header>
  );
}
