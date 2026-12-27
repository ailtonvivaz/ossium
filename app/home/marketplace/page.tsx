import type { Metadata } from "next";
import MarketplaceClient from "./MarketplaceClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Open Source Jobs & Roles | Hire OSS Contributors | Ossium",
  description:
    "Find open source jobs and roles posted by verified maintainers. Browse hiring opportunities across open source projects on Ossium and apply directly.",
  keywords: [
    "open source marketplace",
    "hire oss contributors",
    "open source jobs",
    "ossium marketplace",
    "open source maintainers hiring",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/home/marketplace` },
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
    title: "Open Source Jobs | Hire OSS Contributors | Ossium",
    description:
      "Roles posted by maintainers of verified open source projects. Browse and apply to open source jobs directly on Ossium.",
    url: `${APP_URL}/home/marketplace`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        width: 1200,
        height: 630,
        alt: "ossium marketplace – hire open source contributors",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Open Source Jobs & Roles | Ossium",
    description:
      "Find open source jobs and roles posted by verified maintainers of open source projects, and apply directly on Ossium.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function MarketplacePage() {
  return <MarketplaceClient />;
}
