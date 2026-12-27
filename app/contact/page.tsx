import ContactClient from "./ContactClient";
import { APP_URL } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Contact Us | Ossium Support & Feedback",
    description:
        "Have questions, feedback, or want to collaborate with ossium? Reach out to the team — we'd love to hear from developers like you.",
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },
    keywords: [
        "contact ossium",
        "ossium support",
        "open source help",
        "ossium feedback",
        "get in touch",
        "ossium team",
    ],
    openGraph: {
        title: "Contact Us | Ossium Support & Feedback",
        description:
            "Have questions, feedback, or want to collaborate with ossium? Reach out to the team — we'd love to hear from you.",
        url: `${APP_URL}/contact`,
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/contact.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "Contact ossium",
            },
        ],
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Contact Us | Ossium Support & Feedback",
        description:
            "Have questions, feedback, or want to collaborate with ossium? Reach out to the team — we'd love to hear from you.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/contact.jpg?raw=true"],
    },
    alternates: {
        canonical: `${APP_URL}/contact`,
    },
};

export default function ContactPage() {
    return <ContactClient />;
}
