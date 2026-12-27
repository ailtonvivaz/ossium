import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import OSSAlternativesClient from "./OSSAlternativesClient";

export const metadata: Metadata = {
  title: "Open Source Alternatives to Proprietary Software | OSS Replacements",
  description:
    "Find open source alternatives to popular proprietary software. GitHub-hosted replacements for Auth0, Jira, Notion, Slack, and hundreds more.",
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "open source alternatives",
    "oss alternatives",
    "proprietary alternatives",
    "self-hosted alternative",
    "ossium alternatives",
    "replace proprietary software",
  ].join(", "),
  alternates: {
    canonical: `${APP_URL}/home/oss-alternatives`,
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
    title: "Open Source Alternatives | Ossium",
    description:
      "Find open source alternatives to proprietary software — hundreds of replacements curated from GitHub.",
    url: `${APP_URL}/home/oss-alternatives`,
    siteName: "ossium",
    images: [
      {
        url: `${APP_URL}/ossium_logo.webp`,
        width: 512,
        height: 512,
        alt: "ossium OSS Alternatives",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Open Source Alternatives | Ossium",
    description:
      "Find open source alternatives to proprietary software — curated replacements on GitHub.",
    images: [`${APP_URL}/ossium_logo.webp`],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function Page() {
  return <OSSAlternativesClient />;
}
