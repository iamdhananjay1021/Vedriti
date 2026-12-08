import type { MetadataRoute } from "next";
import { getPujas, SITE_URL } from "../lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pujas = await getPujas();
  const pages = ["", "/store", ...pujas.map((p) => `/pujas/${p.slug}`), "/privacy-policy", "/terms", "/delete-account"];
  return pages.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "" || path === "/store" || path.startsWith("/pujas") ? "weekly" : "yearly",
    priority: path === "" ? 1 : path === "/store" || path.startsWith("/pujas") ? 0.8 : 0.4,
  }));
}
