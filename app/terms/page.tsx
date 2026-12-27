import TermsClient from "./TermsClient";
import { APP_URL } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Terms of Service | ossium",
    description:
        "Read the Ossium Terms of Service: rules for using ossium.in, accounts, content, and acceptable use.",
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },
    keywords: [
        "ossium terms",
        "terms of service",
        "ossium legal",
        "user agreement",
    ],
    openGraph: {
        title: "Terms of Service | ossium",
        description:
            "Rules for using ossium.in, accounts, content, and acceptable use.",
        url: `${APP_URL}/terms`,
        siteName: "ossium",
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Terms of Service | ossium",
        description:
            "Rules for using ossium.in, accounts, content, and acceptable use.",
    },
    alternates: {
        canonical: `${APP_URL}/terms`,
    },
};

export default function TermsPage() {
    return <TermsClient />;
}
