import type { MetadataRoute } from "next";
import { PLAY_URL } from "../lib/api";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VedRit - Puja & Kundli",
    short_name: "VedRit",
    description: "Book pujas, appointments and kundli consultations with Pandit Ji.",
    start_url: "/",
    display: "browser",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    lang: "en-IN",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
    related_applications: [{ platform: "play", url: PLAY_URL, id: "in.vedrit.app" }],
  };
}
