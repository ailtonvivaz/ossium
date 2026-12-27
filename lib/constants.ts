export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://ossium.in";

export const APP_CONFIG = {
  name: "ossium",
  description:
    "Discover and track GitHub repositories, issues, and open source opportunities",
  defaultOgImage: "/demo/oss_og-toposspage.png",
} as const;

export const SOCIAL_URLS = {
  twitter: "https://twitter.com/ossium_inc",
  /** Org profile only — project source is MIT-licensed */
  github: "https://github.com/MxCorpIn",
  discord: "https://discord.gg/ossium",
  instagram: "https://www.instagram.com/manixh.dev/",
  linkedin: "https://www.linkedin.com/company/mxcorpin",
} as const;

/** Public source repository (MIT licensed). */
export const OSS_REPO_URL = "https://github.com/ig-imanish/ossium";
export const OSS_CONTRIBUTING_URL = `${OSS_REPO_URL}/blob/main/CONTRIBUTING.md`;

export const API_ENDPOINTS = {
  contributors: "/api/contributors",
  profile: "/api/profile",
  dashboard: "/api/dashboard",
  alerts: "/api/alerts",
  bounties: "/api/bounties",
} as const;
