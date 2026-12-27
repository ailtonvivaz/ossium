// app/home/bounties/page.tsx (or app/bounties/page.tsx)
// Metadata block for the Bounties / Paid Issues page on ossium.in

import { Metadata } from "next";
import BountiesPage from "./BountiesClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "GitHub Bounties | Get Paid for Open Source Issues | Ossium",
    description:
        "Find GitHub issues with bounties and get paid for open source contributions. Filter by reward amount, language, and difficulty, then solve and earn.",

    // Consistent icons across the site
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords optimized for bounties & paid contributions
    keywords: [
        "github bounties",
        "paid open source issues",
        "bounty issues github",
        "earn money open source",
        "github rewards",
        "ossium bounties",
        "open source bounties",
        "hacktoberfest bounties",
        "paid github contributions",
        "bounty hunter github",
        "open source bounties 2025",
        "monetized open source issues"
    ].join(", "),

    // Canonical URL for this page
    alternates: {
        canonical: `${APP_URL}/home/bounties`,
    },

    // SEO robots – this is a valuable feature page, index it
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
        title: "GitHub Bounties & Paid Issues | Ossium",
        description:
            "Find open source issues with bounties and get paid for your contributions. Filter by reward amount, language, and difficulty.",
        url: "https://ossium.in/home/bounties",
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/bounties.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Bounties Page – Search and earn rewards on open source issues",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "GitHub Bounties | Get Paid for Open Source Issues",
        description:
            "Discover paid GitHub issues and earn money by fixing bugs, adding features, and contributing to open source.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/bounties.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function Bounties() {
    return <BountiesPage />;
}