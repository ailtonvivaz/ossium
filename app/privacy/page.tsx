import { Metadata } from "next";
import PrivacyClient from "./PrivacyClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Ossium Privacy Policy | Your Data & Security",
    description:
        "How Ossium collects and uses data, cookies, third-party services, and your privacy rights.",
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },
    keywords: [
        "ossium privacy",
        "privacy policy",
        "data protection",
        "cookies",
        "user data",
        "security",
        "data rights",
    ],
    openGraph: {
        title: "Ossium Privacy Policy | Your Data & Security",
        description:
            "How Ossium collects and uses data, cookies, and your privacy rights.",
        url: `${APP_URL}/privacy`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/privicy.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Privacy Policy",
            },
        ],
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Ossium Privacy Policy | Your Data & Security",
        description:
            "Read the Ossium privacy policy to learn how we protect your data, what information we collect, and your rights as a user.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/privicy.jpg?raw=true"],
    },
    alternates: {
        canonical: `${APP_URL}/privacy`,
    },
};

export default function PrivacyPage() {
    return <PrivacyClient />;
}
