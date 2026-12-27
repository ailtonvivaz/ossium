import type { Metadata } from "next";
import TimelinesClient from "./TimelinesClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "GitHub Issue Timelines | Track Open Source Issues",
  description:
    "Build custom timelines of open issues from your favorite GitHub repos. Scroll, track, and discover issues from repositories you care about on Ossium.",
  keywords: [
    "custom timelines",
    "open source issue tracker",
    "ossium timelines",
    "github issues feed",
    "repo issue timeline",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/home/timelines` },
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
    title: "Custom GitHub Issue Timelines | Ossium",
    description:
      "Build custom timelines of open issues from your favorite repositories and scroll issues from repos you care about.",
    url: `${APP_URL}/home/timelines`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1786708031/20260814_171527_mhdprc.webp",
        width: 1200,
        height: 630,
        alt: "ossium custom timelines – track open source issues",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Issue Timelines | Track Open Source Issues",
    description:
      "Build custom timelines of open issues from your favorite repositories. Scroll issues from repos you care about.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1786708031/20260814_171527_mhdprc.webp",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function TimelinesPage() {
  return <TimelinesClient />;
}
