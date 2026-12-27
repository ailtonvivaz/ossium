import { Metadata } from "next";
import ResourcesClient from "./ResourcesClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Open Source Resources & Guides | Learn to Contribute",
    description:
        "Curated open source resources: tutorials, guides, and tools for developers. Learn how to contribute to open source and level up your skills on Ossium.",

    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    keywords: [
        "open source resources",
        "github tutorials",
        "open source learning",
        "developer resources",
        "ossium resources",
        "programming guides",
        "open source tools",
        "developer learning",
    ],

    openGraph: {
        title: "Open Source Resources & Guides | Ossium",
        description:
            "Curated tutorials, guides, and tools for open source development — recommended by the community. Start contributing today.",
        url: `${APP_URL}/home/resources`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/resources.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium – Open Source Resources",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    twitter: {
        card: "summary_large_image",
        title: "Open Source Resources & Guides | Ossium",
        description:
            "Curated tutorials, guides, and tools for open source development — recommended by the community.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/resources.jpg?raw=true"],
    },

    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },

    alternates: {
        canonical: `${APP_URL}/home/resources`,
    },
};

export default function ResourcesPage() {
    return <ResourcesClient />;
}
