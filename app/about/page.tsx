import AboutClient from "./AboutClient";
import { APP_URL } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "About Ossium | Open Source Discovery Platform & Team",
    description:
        "Learn who built Ossium and how it helps developers discover open source projects, find issues, and contribute faster. Get in touch with the team.",
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },
    keywords: [
        "about ossium",
        "ossium founder",
        "who made ossium",
        "manish kumar ossium",
        "open source contributor tools",
    ],
    openGraph: {
        title: "About Ossium | Open Source Discovery Platform & Team",
        description:
            "Who built Ossium, how it helps developers discover open source projects, and how to get in touch.",
        url: `${APP_URL}/about`,
        siteName: "ossium",
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "About Ossium | Open Source Discovery Platform & Team",
        description:
            "Who built Ossium, how it helps developers discover open source projects, and how to get in touch.",
    },
    alternates: {
        canonical: `${APP_URL}/about`,
    },
};

export default function AboutPage() {
    return <AboutClient />;
}
