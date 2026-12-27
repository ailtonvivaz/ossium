import { Metadata } from "next";
import IssuesClient from "./IssuesClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Good First Issues | Find Open Source Issues to Contribute",
    description:
        "Find good first issues and help-wanted GitHub issues across open source repos. Filter by language and difficulty, then contribute to real projects today.",

    // Consistent icons
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords optimized for issues search
    keywords: [
        "github issues search",
        "open source issues",
        "good first issue",
        "help wanted",
        "github issue finder",
        "contribute to open source",
        "ossium issues",
        "search github issues",
        "open issues github",
        "beginner friendly issues",
        "hacktoberfest issues",
        "github contributions"
    ].join(", "),

    // Canonical URL
    alternates: {
        canonical: `${APP_URL}/home/issues`,
    },

    // SEO robots – indexable page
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

    // Open Graph – using your provided screenshot as preview
    openGraph: {
        title: "Good First Issues | Find Open Source Issues to Contribute",
        description:
            "Search good first issues and help-wanted labels across GitHub. Filter by language and difficulty, and start contributing to open source today.",
        url: `${APP_URL}/home/issues`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/issues.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium GitHub Issues Search Page – Find and filter open source issues",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "Good First Issues | Find Open Source Issues",
        description:
            "Search and filter open GitHub issues by good first issue, help wanted, language, and difficulty — then start contributing.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/issues.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function Issues() {
    return <IssuesClient />;
}