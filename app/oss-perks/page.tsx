import OssPerksClient from "./OssPerksClient";
import { APP_URL } from "@/lib/constants";
import { OSS_PERKS_TOTAL } from "@/lib/data/oss-perks";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OSS Perks | Free Tools & Credits for Open Source | Ossium",
  description: `Browse ${OSS_PERKS_TOTAL}+ free tools, services, and credits for open source projects and maintainers — AI, hosting, CI/CD, security, and more.`,
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "oss perks",
    "open source free tools",
    "open source credits",
    "maintainer benefits",
    "github maintainer perks",
    "free hosting open source",
    "ossium oss perks",
  ],
  openGraph: {
    title: "OSS Perks | Free Tools & Credits for Open Source | Ossium",
    description: `Browse ${OSS_PERKS_TOTAL}+ free tools, services, and credits for open-source projects and maintainers — AI, hosting, CI/CD, security, and more.`,
    url: `${APP_URL}/oss-perks`,
    siteName: "ossium",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OSS Perks | Free Tools & Credits for Open Source | Ossium",
    description: `Browse ${OSS_PERKS_TOTAL}+ free tools, services, and credits for open-source projects and maintainers.`,
  },
  alternates: {
    canonical: `${APP_URL}/oss-perks`,
  },
};

export default function OssPerksPage() {
  return <OssPerksClient />;
}
