import type { Metadata } from "next";
import { Suspense } from "react";
import ClaimClient from "./ClaimClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Claim Your Open Source Project | Verified Badge | Ossium",
  description:
    "Claim your open source project on ossium, get a verified badge, and post hiring opportunities. Prove ownership via GitHub in minutes.",
  keywords: [
    "claim open source project",
    "verify oss project",
    "ossium verified badge",
    "claim github repo",
    "open source maintainer",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/home/claim` },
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
    title: "Claim Project | Verified Badge | Ossium",
    description:
      "Claim your open source project on ossium, verify ownership via GitHub, and unlock posting and hiring features.",
    url: `${APP_URL}/home/claim`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        width: 1200,
        height: 630,
        alt: "Claim your open source project on ossium",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Claim Your Open Source Project | Ossium",
    description:
      "Claim your open source project on ossium, get a verified badge, and post hiring opportunities. Prove ownership via GitHub.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function ClaimPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading…</div>}>
      <ClaimClient />
    </Suspense>
  );
}
