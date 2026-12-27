import type { Metadata } from "next";
import ForumClient from "./ForumClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Open Source Community Forum | Discuss GSoC & Contributions",
  description:
    "Join the ossium community forum to discuss open source, GSoC projects, and contributions. Ask questions, share ideas, and connect with developers today.",

  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },

  keywords: [
    "open source forum",
    "ossium forum",
    "community forum",
    "gsoc discussion",
    "open source community",
    "discuss oss",
    "open source contributions",
    "gsoc help",
    "open source questions",
    "ossium community",
    "open source chat",
    "contributor forum",
    "open source help",
    "gsoc community",
  ],

  alternates: {
    canonical: `${APP_URL}/home/forum`,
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
    title: "Open Source Community Forum | Ossium",
    description:
      "Discuss open source, GSoC, and contributions with the ossium community. Share ideas and get help from fellow developers.",
    url: `${APP_URL}/home/forum`,
    siteName: "ossium",
    images: [
      {
        url: "/og/forum.png",
        width: 1200,
        height: 630,
        alt: "ossium Community Forum – Discuss open source, GSoC, and contributions with the community",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Open Source Community Forum | Ossium",
    description:
      "Discuss open source, GSoC, contributions and more with the ossium community. Share ideas and get help from fellow developers.",
    images: ["/og/forum.png"],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function ForumPage() {
  return <ForumClient />;
}
