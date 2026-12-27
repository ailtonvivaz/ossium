import type { Metadata } from "next";
import SubmitOssClient from "./SubmitOssClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Submit Your Open Source Project | Add to Ossium",
  description:
    "Submit your open source project to ossium for review. Add your repo to the directory and help developers discover and contribute to it.",
  keywords: [
    "submit open source project",
    "add open source software",
    "ossium submit",
    "list open source project",
    "open source directory submission",
  ].join(", "),
  alternates: { canonical: `${APP_URL}/submit-oss` },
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
    title: "Submit Your Open Source Software | Ossium",
    description:
      "Contribute to ossium by submitting a new open source project for review.",
    url: `${APP_URL}/submit-oss`,
    siteName: "ossium",
    images: [
      {
        url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        width: 1200,
        height: 630,
        alt: "Submit your open source project to ossium",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Submit Your Open Source Project | Ossium",
    description:
      "Add your open source project to ossium's directory and help developers discover and contribute to it.",
    images: [
      "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
    ],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function SubmitOssPage() {
  return <SubmitOssClient />;
}
