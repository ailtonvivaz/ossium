import { Metadata } from "next";
import RepoAnalyzerClient from "./RepoAnalyzerClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "AI GitHub Repo Analyzer | Health Score & Insights | Ossium",
  description:
    "Analyze any public GitHub repo with AI. Get a health score, architecture, security insights, and dependency analysis with actionable recommendations.",
  icons: {
    icon: "/ossium_logo.webp",
    apple: "/ossium_logo_64.png",
    shortcut: "/ossium_logo.webp",
  },
  keywords: [
    "github repository analyzer",
    "repo health score",
    "code quality analysis",
    "architecture diagram",
    "ossium repo analyzer",
    "AI code analysis",
    "open source audit",
  ].join(", "),
  alternates: {
    canonical: `${APP_URL}/home/repo-analyzer`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "AI GitHub Repo Analyzer | Ossium",
    description:
      "AI-powered GitHub repository analysis — health scores, architecture, security insights, and dependency recommendations.",
    url: `${APP_URL}/home/repo-analyzer`,
    siteName: "ossium",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI GitHub Repo Analyzer | Ossium",
    description:
      "AI-powered GitHub repository analysis — health scores, architecture, security insights, and dependency recommendations.",
    creator: "@ossium",
    site: "@ossium",
  },
};

export default function RepoAnalyzerPage() {
  return <RepoAnalyzerClient />;
}
