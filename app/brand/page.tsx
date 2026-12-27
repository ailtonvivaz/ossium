import BrandClient from "./BrandClient";
import { APP_URL } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brand Guidelines | Ossium",
  description:
    "Official Ossium brand guidelines — logo, wordmark, colors, and product screenshots for accurate and consistent brand use.",
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "ossium brand",
    "ossium logo",
    "ossium brand guidelines",
    "ossium assets",
    "ossium media kit",
  ],
  openGraph: {
    title: "Brand Guidelines | Ossium",
    description:
      "Logo, wordmark, colors, and product screenshots for accurate Ossium brand representation.",
    url: `${APP_URL}/brand`,
    siteName: "ossium",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Brand Guidelines | Ossium",
    description:
      "Logo, wordmark, colors, and product screenshots for accurate Ossium brand representation.",
  },
  alternates: {
    canonical: `${APP_URL}/brand`,
  },
};

export default function BrandPage() {
  return <BrandClient />;
}
