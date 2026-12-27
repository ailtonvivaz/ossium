import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import RepoDetailClient from "./RepoDetailClient";

type Props = { params: Promise<{ owner: string; repo: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { owner, repo } = await params;
  const full = `${owner}/${repo}`;
  const title = `${full} | Open Source Project · Issues & Contributors`;
  const description = `Explore ${full} on Ossium — overview, open issues, pull requests, and top contributors. Find good first issues and start contributing.`;
  const ogImageUrl = `${APP_URL}/api/og/repo?owner=${owner}&repo=${repo}`;
  return {
    title,
    description,
    keywords: [
      `${owner} ${repo}`,
      "github repository",
      "open source repo",
      "ossium repo analyzer",
    ].join(", "),
    alternates: {
      canonical: `${APP_URL}/home/repos/${owner}/${repo}`,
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
      title,
      description,
      url: `${APP_URL}/home/repos/${owner}/${repo}`,
      siteName: "ossium",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `ossium repository detail – ${full}`,
        },
      ],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
      creator: "@ossium",
      site: "@ossium",
    },
  };
}

export default async function RepoDetailPage({ params }: Props) {
  const { owner, repo } = await params;
  return <RepoDetailClient owner={owner} repo={repo} />;
}
