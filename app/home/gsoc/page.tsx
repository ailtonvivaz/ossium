// app/gsoc/page.tsx (or app/gsoc-organizations/page.tsx)
// Metadata block for Google Summer of Code (GSoC) organizations page

import { Metadata } from "next";
import GsocClient from "./GsocClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "GSoC Organizations | Find Open Source Projects | Ossium",
    description:
        "Browse GSoC organizations — past and current — with project ideas, mentors, and accepted projects. Find beginner-friendly open source programs to contribute to.",

    // Consistent icons
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords focused on GSoC
    keywords: [
        "google summer of code",
        "gsoc organizations",
        "gsoc projects",
        "gsoc 2026",
        "open source internships",
        "gsoc ideas",
        "google summer of code organizations",
        "ossium gsoc",
        "gsoc mentors",
        "open source contributions",
        "student developer programs",
        "gsoc accepted organizations"
    ].join(", "),

    // Canonical for this specific page
    alternates: {
        canonical: `${APP_URL}/home/gsoc`,
    },

    // SEO robots – good to index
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

    // Open Graph – using your provided screenshot
    openGraph: {
        title: "GSoC Organizations | Find Open Source Projects | Ossium",
        description:
            "Browse Google Summer of Code organizations, project ideas, and mentors. Find beginner-friendly open source projects to contribute to this year.",
        url: `${APP_URL}/home/gsoc`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/gsoc.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Google Summer of Code Organizations page – Discover GSoC projects and mentors",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "GSoC Organizations | Find Open Source Projects",
        description:
            "Find Google Summer of Code organizations, project ideas, and mentors to help you contribute to open source this year.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/gsoc.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function GsocOrganizations() {
    return <GsocClient />;
}