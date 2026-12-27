import { Metadata } from "next";
import ContributorsPage from "./ContributorsClient";
import { APP_URL } from "@/lib/constants";
export const metadata: Metadata = {
    title: "Open Source Leaderboard | Top GitHub Contributors | Ossium",
    description:
        "See the top open source contributors, developers, and organizations on GitHub. Real-time leaderboards for stars, PRs, issues solved, and contributions.",

    // Consistent icons across the site
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords optimized for leaderboards
    keywords: [
        "github leaderboard",
        "open source contributors",
        "top github developers",
        "github contributors ranking",
        "ossium leaderboard",
        "top open source organizations",
        "github stars leaderboard",
        "pull requests leaderboard",
        "best open source contributors",
        "github contribution ranking",
        "open source leaderboard 2025",
        "top github users"
    ].join(", "),

    // Canonical URL
    alternates: {
        canonical: `${APP_URL}/home/contributors`,
    },

    // SEO robots – this is a public, high-value page, index it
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

    // Open Graph – using your provided screenshot as social preview
    openGraph: {
        title: "Top Open Source Contributors | Ossium Leaderboard",
        description:
            "Rankings of the most active GitHub contributors and organizations — stars, PRs, and issues solved, updated in real time.",
        url: `${APP_URL}/home/contributors`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/contributors.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Contributors – Top Contributors and Organizations on GitHub",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "Open Source Leaderboard | Top GitHub Contributors",
        description:
            "Rankings of the most active GitHub contributors and organizations. Find out who's making the biggest impact in open source.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/contributors.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function LeaderboardPage() {
    return <ContributorsPage />;
}