import type { Metadata } from "next";
import BookmarksClient from "./BookmarksClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Bookmarked Repos | ossium",
  description:
    "Your saved open source repositories on ossium. Bookmark Top OSS projects to revisit later.",
  keywords: [
    "bookmarked repos",
    "saved repositories",
    "ossium bookmarks",
    "open source favorites",
    "saved open source projects",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/home/bookmarks` },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  openGraph: {
    title: "Bookmarked Repos | ossium",
    description:
      "Your saved open source repositories on ossium. Bookmark Top OSS projects to revisit later.",
    url: `${APP_URL}/home/bookmarks`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        width: 1200,
        height: 630,
        alt: "ossium bookmarked repositories",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bookmarked Repos | ossium",
    description:
      "Your saved open source repositories on ossium. Bookmark Top OSS projects to revisit later.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function BookmarksPage() {
  return <BookmarksClient />;
}
