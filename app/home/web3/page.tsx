import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import Web3Client from "./Web3Client";

export const metadata: Metadata = {
  title: "Web3 Open Source Projects | Contribute to Crypto Repos",
  description:
    "Discover high-quality Web3 and crypto open source projects — protocols, DeFi, wallets, SDKs, and infrastructure curated for contribution potential.",
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "web3 open source",
    "crypto github",
    "blockchain oss",
    "ethereum open source",
    "solidity projects",
    "defi open source",
    "layer 2 github",
    "ossium web3",
    "crypto contribution",
    "web3 developer",
  ].join(", "),
  alternates: {
    canonical: `${APP_URL}/home/web3`,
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
    title: "Web3 Open Source Projects | Ossium",
    description:
      "Curated crypto, DeFi, and blockchain open source projects — protocols, wallets, SDKs, and infrastructure for contributors.",
    url: `${APP_URL}/home/web3`,
    siteName: "ossium",
    images: [
      {
        url: `${APP_URL}/ossium_logo.webp`,
        width: 512,
        height: 512,
        alt: "ossium Web3 OSS",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Web3 Open Source Projects | Ossium",
    description:
      "Curated crypto and blockchain open source projects — protocols, wallets, SDKs, and infrastructure for contributors.",
    images: [`${APP_URL}/ossium_logo.webp`],
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function Page() {
  return <Web3Client />;
}
