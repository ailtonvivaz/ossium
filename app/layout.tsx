import Script from "next/script";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { SessionProvider } from "@/lib/session-context";
import ConsentManager from "@/components/providers/ConsentManager";
import NavigationProgress from "@/components/ui/NavigationProgress";
import PageTransition from "@/components/ui/PageTransition";
import TawkToWidget from "@/components/analytics/TawkToWidget";
import UmamiScript from "@/components/analytics/UmamiScript";
import DatasiteScript from "@/components/analytics/DatasiteScript";
import AuthAnalytics from "@/components/analytics/AuthAnalytics";
import WebMcpProvider from "@/components/providers/WebMcpProvider";
import SmoothScrollProvider from "@/components/providers/SmoothScrollProvider";
import { APP_URL } from "@/lib/constants";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Serif, Inter, VT323 } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: "ossium | The True OSS Helper",
  description:
    "ossium helps developers discover high-quality open source projects in seconds, find contribution opportunities, and explore GSoC and other OSS programs. Free core platform — no login required for most features. Fast GitHub repository discovery and contribution tools.",
  icons: {
    icon: [
      { url: "/ossium_logo.webp", type: "image/webp", sizes: "128x128" },
      { url: "/ossium_logo_64.png", type: "image/png", sizes: "64x64" },
    ],
    apple: [{ url: "/ossium_logo_64.png", type: "image/png", sizes: "64x64" }],
    shortcut: "/ossium_logo.webp",
  },
  keywords:
    "open source projects, github search, find github projects, github trending, github repositories, open source software, oss discovery, github explorer, free developer tools, open source contribution, github project finder, oss platform, github trending projects, best open source projects, github repo search, gsoc finder, open source tools, developer tools, open source contributions, github discovery tool, open source directory, trending repositories, ossium, find projects fast, discover open source, contribution helper",
  // openGraph and twitter meta tags are now set per-page. Only generic site-wide metadata remains here.

  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Additional metadata for better SEO
  alternates: {
    canonical: APP_URL,
    // Helps AI agents and generative engines discover the LLM-optimized plain text summary
    languages: {},
  },
  // App-specific metadata
  applicationName: "ossium - The True OSS Helper",
  category: "Technology",
  // llms.txt / llms-full.txt / ai.txt for AEO & generative engine optimization
  other: {
    "llms-txt": `${APP_URL}/llms.txt`,
    "llms-full-txt": `${APP_URL}/llms-full.txt`,
    "ai-txt": `${APP_URL}/ai.txt`,
  },
};
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-instrument-serif",
});
const vt323 = VT323({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-vt323",
});
const inter = Inter({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  variable: "--font-inter",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${APP_URL}/#organization`,
        name: "ossium",
        alternateName: "Ossium - The True OSS Helper",
        url: APP_URL,
        logo: `${APP_URL}/ossium_logo_trans.png`,
        description:
          "Free platform for discovering open source projects and contribution workflows for developers. Open source under the MIT License.",
        sameAs: [
          "https://x.com/ossium_inc",
          "https://www.instagram.com/manixh.dev/",
          "https://www.linkedin.com/company/mxcorpin",
          "https://github.com/MxCorpIn",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          email: "help@ossium.in",
          contactType: "customer support",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${APP_URL}/#website`,
        url: APP_URL,
        name: "ossium",
        description:
          "Discover the best open source projects fast. Trending repos, GSoC finder, and contribution tools.",
        publisher: {
          "@id": `${APP_URL}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${APP_URL}/home?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${APP_URL}/#software`,
        name: "ossium",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: APP_URL,
        description:
          "ossium is a fast, free platform for discovering open source GitHub projects, finding contribution opportunities, and exploring GSoC and other OSS programs. Core features require no login.",
        offers: [
          {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            description:
              "Free tier with core discovery, tracking, GSoC, trending, and contribution tools",
          },
        ],
        author: {
          "@id": `${APP_URL}/#organization`,
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${instrumentSerif.variable} ${vt323.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Critical above-the-fold paint (avoids white flash before main CSS) */}
        <style
          dangerouslySetInnerHTML={{
            __html:
              "html,body{background:#0E0F10;color:#E5E5E5}body{margin:0}",
          }}
        />
        {/* dns-prefetch only — scripts themselves load after idle when consented */}
        <link rel="dns-prefetch" href="https://cloud.umami.is" />
        <link rel="dns-prefetch" href="https://app.datasite.sh" />
        <link rel="dns-prefetch" href="https://embed.tawk.to" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.clarity.ms" />
        <link rel="preconnect" href="https://fonts.cdnfonts.com" crossOrigin="anonymous" />
        <link href="https://fonts.cdnfonts.com/css/satoshi" rel="stylesheet" />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-T2KHK7QW"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <SmoothScrollProvider />
        <QueryProvider>
          <SessionProvider>
            <ConsentManager />
            <AuthAnalytics />
            <UmamiScript />
            <DatasiteScript />
            <NavigationProgress />
            <PageTransition>{children}</PageTransition>
          </SessionProvider>
        </QueryProvider>
        <Toaster
          richColors
          theme="dark"
          position="bottom-right"
          closeButton
          toastOptions={{
            closeButton: true,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Script
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtag/js?id=G-ZGE6YBQ7W6"
        />
        <Script
          id="ga-gtag"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-ZGE6YBQ7W6');`,
          }}
        />
        {/* Google Tag Manager */}
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-T2KHK7QW');`,
          }}
        />
        {/* End Google Tag Manager */}
        {/* Microsoft Clarity */}
        <Script
          id="ms-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "y5oznieltf");`,
          }}
        />
        {/* End Microsoft Clarity */}
        {/* WebMCP: expose site tools to browser AI agents on page load */}
        <WebMcpProvider />
        <TawkToWidget />
      </body>
    </html>
  );
}
