import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import OSSAlternativesDetailClient from "./OSSAlternativesDetailClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const name = slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    title: `Open Source Alternatives to ${name} | Ossium`,
    description: `Find open source alternatives to ${name}. Browse GitHub-hosted replacements and self-hosted alternatives curated by Ossium.`,
    icons: {
      icon: "/ossium_logo.webp",
      apple: "/ossium_logo_64.png",
      shortcut: "/ossium_logo.webp",
    },
    alternates: {
      canonical: `${APP_URL}/home/oss-alternatives/${slug}`,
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
      title: `Open Source Alternatives to ${name} | Ossium`,
      description: `Find open source alternatives to ${name} — curated GitHub-hosted replacements.`,
      url: `${APP_URL}/home/oss-alternatives/${slug}`,
      siteName: "ossium",
      images: [
        {
          url: `${APP_URL}/ossium_logo.webp`,
          width: 512,
          height: 512,
          alt: `ossium OSS Alternatives – ${name}`,
        },
      ],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `Open Source Alternatives to ${name} | Ossium`,
      description: `Find open source alternatives to ${name} — curated GitHub-hosted replacements.`,
      images: [`${APP_URL}/ossium_logo.webp`],
      creator: "@ossium",
      site: "@ossium",
    },
  };
}

export default async function OSSAlternativesDetailPage({ params }: Props) {
  const { slug } = await params;
  return <OSSAlternativesDetailClient slug={slug} />;
}
