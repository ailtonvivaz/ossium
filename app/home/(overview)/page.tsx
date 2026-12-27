import { Metadata } from "next";
import HomeClient from "./HomeClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Open Source Discovery Dashboard | Find & Track Projects",
    description:
        "Your open source discovery hub — find trending repos, good first issues, GSoC orgs, and bounties in one place. Track projects and contribute faster.",

    // Favicon & icons
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords (optimized & not too long)
    keywords: [
        "open source projects",
        "github search",
        "find github projects",
        "github trending",
        "open source discovery",
        "github repositories",
        "ossium",
        "best github projects",
        "github explorer",
        "free developer tools",
        "trending repositories",
        "open source search",
        "github project finder",
        "developer productivity"
    ].join(", "),

    // Prevent duplicate content issues
    alternates: {
        canonical: `${APP_URL}/home`,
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

    // Open Graph (perfect for social sharing)
    openGraph: {
        title: "Open Source Discovery Dashboard | Find & Track Projects",
        description:
            "Discover, explore, and manage the best open source projects on GitHub in seconds — trending repos, good first issues, GSoC orgs, and bounties.",
        url: "https://ossium.in/home",
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/home.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium - Discover the best open source projects instantly",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "Open Source Discovery Dashboard | Ossium",
        description:
            "Find trending repos, good first issues, GSoC orgs, and bounties in one place — and track projects to contribute faster.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/home.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function HomePage() {
    return <HomeClient />;
}
