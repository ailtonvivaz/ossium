import { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import YCCompanyDetailClient from "./YCCompanyDetailClient";

interface Props {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const title = `${slug} | YC Open Source Company | Ossium`;
    const description = `${slug} is a Y Combinator-backed open source company. Explore its open source projects and contribution opportunities on Ossium.`;
    const ogImageUrl = `${APP_URL}/api/og/yc?slug=${slug}`;
    return {
        title,
        description,
        keywords: [
            `${slug} yc`,
            "yc open source",
            "y combinator open source",
            "yc companies",
            "yc oss",
        ].join(", "),
        icons: { icon: "/ossium_logo.webp" },
        alternates: {
            canonical: `${APP_URL}/home/yc-oss/${slug}`,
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
            title,
            description,
            url: `${APP_URL}/home/yc-oss/${slug}`,
            siteName: "ossium",
            images: [
                {
                    url: ogImageUrl,
                    width: 1200,
                    height: 630,
                    alt: `ossium YC Open Source – ${slug}`,
                },
            ],
            locale: "en_US",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [ogImageUrl],
            creator: "@ossium",
            site: "@ossium",
        },
    };
}

export default async function YCCompanyDetailPage({ params }: Props) {
    const { slug } = await params;
    return <YCCompanyDetailClient slug={slug} />;
}
