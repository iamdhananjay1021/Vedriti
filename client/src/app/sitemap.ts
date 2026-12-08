import type { MetadataRoute } from "next";
import { getProducts, getPujas, SITE_URL } from "../lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pujas, products] = await Promise.all([getPujas(), getProducts()]);
  const pages = ["", "/store", ...pujas.map((p) => `/pujas/${p.slug}`), ...products.map((p) => `/store/${p.slug}`), "/privacy-policy", "/terms", "/delete-account"];
  return pages.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "" || path.startsWith("/store") || path.startsWith("/pujas") ? "weekly" : "yearly",
    priority: path === "" ? 1 : path.startsWith("/store") || path.startsWith("/pujas") ? 0.8 : 0.4,
  }));
}
