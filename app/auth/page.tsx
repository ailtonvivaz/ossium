import SignIn from '@/components/ui/Sign-in';
import { requireGuest } from "@/lib/session";
import { configuredSocialProviders } from "@/lib/auth";

export const dynamic = 'force-dynamic';
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Sign In / Sign Up | ossium – Access Your Open Source Hub",
    description:
        "Sign in or create an account on ossium to discover trending GitHub projects, search issues, manage bounties, and contribute to open source like never before.",

    // Consistent icons across the site
    icons: {
        icon: "/ossium_logo.webp",
        apple: "/ossium_logo_64.png",
        shortcut: "/ossium_logo.webp",
    },

    // Keywords optimized for auth page
    keywords: [
        "ossium sign in",
        "ossium login",
        "sign up ossium",
        "github open source account",
        "open source platform login",
        "developer tools sign in",
        "ossium auth",
        "access github projects",
        "open source platform login"
    ].join(", "),

    // Canonical URL
    alternates: {
        canonical: "https://ossium.in/auth",
    },

    // SEO robots – auth pages should NOT be indexed
    robots: {
        index: false,
        follow: false,
    },

    // Open Graph – using your provided screenshot as preview
    openGraph: {
        title: "Sign In to ossium | Your Open Source Base",
        description:
            "Log in or sign up to unlock bounties, leaderboards, alerts, and more on ossium.",
        url: "https://ossium.in/auth",
        siteName: "ossium",
        images: [
            {
                url: "https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/auth.jpg?raw=true",
                width: 1200,
                height: 630,
                alt: "ossium Authentication Page – Sign In or Sign Up to Discover Open Source",
            },
        ],
        locale: "en_US",
        type: "website",
    },

    // Twitter / X cards
    twitter: {
        card: "summary_large_image",
        title: "Sign In / Sign Up | ossium",
        description:
            "Join ossium to search issues, explore projects, and contribute to open source.",
        images: ["https://github.com/ig-imanish/FreeImageHosting/blob/main/ossium%20-%20assets/auth.jpg?raw=true"],
        creator: "@ossium",
        site: "@ossium",
    },
};

export default async function AuthPage() {
    await requireGuest();
    return (
        <div className="min-h-screen flex items-center justify-center bg-black">
            <SignIn providers={configuredSocialProviders} />
        </div>
    );
}
