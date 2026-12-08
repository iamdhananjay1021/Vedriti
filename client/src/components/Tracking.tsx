"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { appIntentUrl, isAndroid, ItemType, itemPath, playUrl, track, TrackEvent, webItemUrl } from "../lib/track";

export function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    track({ type: "page_view" });
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      const item = link.closest<HTMLElement>("[data-item]")?.dataset.item?.split(":") ?? [];
      const target = item.length === 2 ? { itemType: item[0] as ItemType, itemSlug: item[1] } : {};
      if (href.startsWith("https://wa.me/")) track({ type: "whatsapp_click", ...target });
      else if (href.startsWith("tel:")) track({ type: "call_click", ...target });
      else if (href.startsWith("https://play.google.com/")) {
        track({ type: "play_click", ...target });
        link.href = playUrl(target.itemType, target.itemSlug);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

export function TrackView({ itemType, slug }: { itemType: ItemType; slug: string }) {
  useEffect(() => {
    const followUpId = new URLSearchParams(window.location.search).get("fu") ?? "";
    const view: TrackEvent["type"] = itemType === "puja" ? "puja_view" : "product_view";
    track({ type: view, itemType, itemSlug: slug });
    if (/^[a-f0-9]{24}$/.test(followUpId)) track({ type: "link_open", itemType, itemSlug: slug, followUpId });
  }, [itemType, slug]);
  return null;
}

export function ItemLink({ type, slug, className, children, label }: { type: ItemType; slug: string; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <Link
      href={itemPath(type, slug)}
      className={className}
      aria-label={label}
      onClick={(e) => {
        if (!isAndroid() || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        track({ type: "open_app", itemType: type, itemSlug: slug });
        window.location.href = appIntentUrl(type, slug, webItemUrl(type, slug));
      }}
    >
      {children}
    </Link>
  );
}

export function OpenInAppButton({ type, slug, className }: { type: ItemType; slug: string; className?: string }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-full bg-saffron px-6 py-3 text-sm font-bold text-white hover:bg-saffron-dark ${className ?? ""}`}
      onClick={() => {
        track({ type: "open_app", itemType: type, itemSlug: slug });
        const store = playUrl(type, slug);
        window.location.href = isAndroid() ? appIntentUrl(type, slug, store) : store;
      }}
    >
      Open in app
    </button>
  );
}
