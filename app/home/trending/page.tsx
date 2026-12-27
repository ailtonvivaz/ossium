import { Metadata } from "next";
import TrendingClient from "./TrendingClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Trending GitHub Repos Today | Discover Open Source Projects",
    description:
        "See trending GitHub repos and rising open source projects in real time. Discover popular repos by language, stars, and activity. Updated live on Ossium.",

    // Icons (consistent with your site)
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords optimized for trending page
    keywords: [
        "github trending",
        "trending repositories",
        "trending github repos",
        "top github projects today",
        "popular open source",
        "github trending today",
        "ossium trending",
        "rising github projects",
        "open source trending",
        "github stars today",
        "hot github repositories",
        "developer trending projects"
    ].join(", "),

    // Canonical URL for this page
    alternates: {
        canonical: `${APP_URL}/home/trending`,
    },

    // SEO robots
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

    // Open Graph – using your provided screenshot as hero image
    openGraph: {
        title: "Trending GitHub Repos Today | Discover Open Source Projects",
        description:
            "Real-time trending GitHub repositories and rising open source projects. Discover what developers are exploring today and find projects to contribute to.",
        url: `${APP_URL}/home/trending`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/trenidng.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Trending GitHub Repositories page – Discover hot open source projects",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "Trending GitHub Repos Today | Ossium",
        description:
            "Real-time trending repositories on GitHub. Find the most popular open source projects right now and discover issues to contribute to.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/trenidng.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function TrendingPage() {
    return <TrendingClient />;
}