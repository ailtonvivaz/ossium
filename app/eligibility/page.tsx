import { Metadata } from "next";
import EligibilityClient from "./EligibilityClient";

export const metadata: Metadata = {
    title: "Submit Your Open Source Project | Eligibility Criteria",
    description:
        "Learn the eligibility criteria for adding your open source project to ossium. Check if your project qualifies, then submit it for review today.",

    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    keywords: [
        "open source eligibility",
        "submit oss project",
        "ossium project submission",
        "add project to ossium",
        "oss criteria",
        "open source requirements",
        "github project submission",
        "ossium submission",
    ],

    openGraph: {
        title: "OSS Eligibility Criteria | Ossium",
        description:
            "Learn the eligibility criteria to add your open source project to ossium — check if your project qualifies and submit for review.",
        url: "https://ossium.in/eligibility",
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/eligibilty.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium – OSS Eligibility Criteria",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    twitter: {
        card: "summary_large_image",
        title: "Submit Your Open Source Project | Eligibility Criteria",
        description:
            "Learn the eligibility criteria to add your open source project to ossium, check if it qualifies, and submit for review.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/eligibilty.jpg?raw=true"],
    },

    alternates: {
        canonical: "https://ossium.in/eligibility",
    },
};

export default function EligibilityPage() {
    return <EligibilityClient />;
}
