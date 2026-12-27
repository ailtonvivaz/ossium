import type { Metadata } from "next";
import TimelineDetailClient from "./TimelineDetailClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Timeline feed | ossium",
  description:
    "Scroll open issues from the repositories in your custom timeline.",
  keywords: [
    "timeline feed",
    "open source issue feed",
    "ossium timeline",
    "custom repo timeline",
    "github issues scroll",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/home/timelines` },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  openGraph: {
    title: "Timeline feed | ossium",
    description:
      "Scroll open issues from the repositories in your custom timeline.",
    url: `${APP_URL}/home/timelines`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        width: 1200,
        height: 630,
        alt: "ossium timeline feed – scroll open source issues",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Timeline feed | ossium",
    description:
      "Scroll open issues from the repositories in your custom timeline.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default async function TimelineDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TimelineDetailClient timelineId={id} />;
}
