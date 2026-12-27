import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import SelfhostProjectsClient from "./SelfhostProjectsClient";

export const metadata: Metadata = {
  title: "Self-Host Projects | Open Source Alternatives to SaaS",
  description:
    "Browse self-hostable open source projects — privacy-first analytics, databases, communication tools, and more. Self-host instead of paying for SaaS.",
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "self-hosted",
    "self host",
    "homelab",
    "self-hosted alternatives",
    "open source self-host",
    "awesome self-hosted",
    "ossium selfhost",
  ].join(", "),
  alternates: {
    canonical: `${APP_URL}/home/selfhost-projects`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Self-Host Projects | Ossium",
    description:
      "Browse self-hostable open source projects — analytics, databases, communication tools, and more.",
    url: `${APP_URL}/home/selfhost-projects`,
    siteName: "ossium",
    images: [
      {
        url: "/og/og-image-selfhost.png",
        width: 512,
        height: 512,
        alt: "ossium Selfhost Projects",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Self-Host Projects | Ossium",
    description:
      "Browse self-hostable open source projects — analytics, databases, communication tools, and more.",
    images: ["/og/og-image-selfhost.png"],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function Page() {
  return <SelfhostProjectsClient />;
}
