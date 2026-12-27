import type { Metadata } from "next";
import UnderConstruction from "@/components/ui/UnderConstruction";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Reviews | ossium",
    description:
        "See what developers are saying about ossium — real reviews and testimonials from the open-source community.",
    keywords: [
        "ossium reviews",
        "ossium testimonials",
        "open source platform reviews",
        "developer testimonials",
        "ossium feedback",
    ].join(", "),
    alternates: { canonical: `${APP_URL}/reviews` },
    robots: {
        index: false,
        follow: false,
        googleBot: {
            index: false,
            follow: false,
        },
    },
    openGraph: {
        title: "Reviews | ossium",
        description:
            "See what developers are saying about ossium — real reviews and testimonials from the open-source community.",
        url: `${APP_URL}/reviews`,
        siteName: "ossium",
        images: [
            {
                url: "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
                width: 1200,
                height: 630,
                alt: "ossium reviews – what developers say about the platform",
            },
        ],
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Reviews | ossium",
        description:
            "See what developers are saying about ossium — real reviews and testimonials from the open-source community.",
        images: [
            "https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png",
        ],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default function ReviewsPage() {
    return (
        <UnderConstruction
            pageName="Reviews"
            description="We're gathering amazing testimonials from our community. This page will showcase real experiences from developers who use Ossium daily to find and contribute to open-source projects."
        />
    );
}
