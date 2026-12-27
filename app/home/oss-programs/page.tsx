import type { Metadata } from "next";
import OssProgramsClient from "./OssProgramsClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Open Source Internships & Programs | Find GSoC Alternatives",
  description:
    "Find open source programs and paid internships: Outreachy, LFX Mentorship, MLH Fellowship, Season of Docs, OSPP, and more with timelines and eligibility.",

  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },

  keywords: [
    "open source programs",
    "oss internships",
    "open source mentorship",
    "outreachy",
    "lfx mentorship",
    "mlh fellowship",
    "google season of docs",
    "ospp",
    "season of kde",
    "open source internships",
    "paid open source programs",
    "ossium oss programs",
    "open source fellowships",
    "gsoc alternatives",
  ],

  alternates: {
    canonical: `${APP_URL}/home/oss-programs`,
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
    title: "Open Source Internships & Programs | Ossium",
    description:
      "Discover open source internships, fellowships, and mentorship programs like Outreachy, LFX, and MLH — with stipends, timelines, and application links.",
    url: `${APP_URL}/home/oss-programs`,
    siteName: "ossium",
    images: [
      {
        url: "/og/oss-programs.png",
        width: 1200,
        height: 630,
        alt: "ossium OSS Programs – Discover open source internships, mentorships, and fellowships",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Open Source Internships & Programs | Ossium",
    description:
      "Find paid open source internships and mentorship programs like Outreachy, LFX, and MLH — with timelines and application links.",
    images: ["/og/oss-programs.png"],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function OssProgramsPage() {
  return <OssProgramsClient />;
}
