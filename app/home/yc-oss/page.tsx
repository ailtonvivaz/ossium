import type { Metadata } from "next";
import YCClient from "./YCClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Y Combinator Open Source Projects | Discover YC Repos",
    description:
        "Explore open source companies and projects from Y Combinator. Discover YC-backed startups, their repos, and contribution opportunities on Ossium today.",
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },
    keywords: [
        "y combinator",
        "yc open source",
        "ycombinator startups",
        "y c oss projects",
        "ossium yc",
        "y combinator open source companies",
        "yc backed startups",
        "y combinator companies",
        "y combinator github",
        "y combinator developers",
    ].join(", "),
    alternates: {
        canonical: `${APP_URL}/home/yc-oss`,
    },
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
    openGraph: {
        title: "Y Combinator Open Source | Ossium",
        description:
            "Open source companies from Y Combinator — YC-backed startups and the OSS projects they build, ready for contributors.",
        url: `${APP_URL}/home/yc-oss`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/yc-oss.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Y Combinator Open Source Companies",
            },
        ],
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Y Combinator Open Source Projects | Ossium",
        description:
            "Explore open source companies from Y Combinator — YC-backed startups and the OSS projects they build.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/yc-oss.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function Page() {
    return <YCClient />;
}
