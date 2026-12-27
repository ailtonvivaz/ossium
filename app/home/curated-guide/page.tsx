import type { Metadata } from "next";
import CuratedGuideClient from "./CuratedGuideClient";
import { APP_URL } from "@/lib/constants";
import { curatedGuide } from "@/lib/data/curated-guide";

export const metadata: Metadata = {
  title: "Curated Open Source Repos by Category | Developer's Guide",
  description: curatedGuide.description,

  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },

  keywords: [
    "curated open source repositories",
    "best github repos 2026",
    "developer curated guide",
    "ai llm open source",
    "devops cloud native repos",
    "web development github",
    "cybersecurity open source",
    "ossium curated guide",
    "ultimate oss repos",
    "open source by category",
  ],

  alternates: {
    canonical: `${APP_URL}/home/curated-guide`,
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
    title: "The Developer's Curated Guide | 280+ Open Source Repos",
    description:
      "280+ high-impact open-source repos curated by category — AI/LLM, Web, DevOps, Security, and more. Find the best projects to explore and contribute to.",
    url: `${APP_URL}/home/curated-guide`,
    siteName: "ossium",
    images: [
      {
        url: "/demo/oss_og-toposspage.png",
        width: 1200,
        height: 630,
        alt: "ossium – The Developer's Curated Guide",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "The Developer's Curated Guide | 280+ Open Source Repos",
    description:
      "280+ high-impact open-source repos curated by category — AI/LLM, Web, DevOps, Security, and more.",
    images: ["/demo/oss_og-toposspage.png"],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function CuratedGuidePage() {
  return <CuratedGuideClient />;
}
