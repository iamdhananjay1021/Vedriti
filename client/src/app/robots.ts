import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/orders"] },
    sitemap: "https://vedrit.in/sitemap.xml",
  };
}
