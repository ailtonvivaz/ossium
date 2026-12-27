import { Metadata } from 'next';
import { APP_URL } from '@/lib/constants';
import GsocOrgDetailClient from './GsocOrgDetailClient';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = `${slug} | GSoC Organization & Project Ideas | Ossium`;
  const description = `${slug}'s GSoC history — past accepted projects, project ideas, and mentors. Explore and prepare your proposal to contribute this summer.`;
  const ogImageUrl = `${APP_URL}/api/og/gsoc?slug=${slug}`;
  return {
    title,
    description,
    keywords: [
      `gsoc ${slug}`,
      'google summer of code',
      'gsoc organization',
      'gsoc project ideas',
      'open source contributions',
    ].join(', '),
    icons: { icon: '/ossium_logo.webp' },
    alternates: {
      canonical: `${APP_URL}/home/gsoc/${slug}`,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: `${APP_URL}/home/gsoc/${slug}`,
      siteName: 'ossium',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `ossium GSoC organization – ${slug}`,
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
      creator: '@ossium',
      site: '@ossium',
    },
  };
}

export default async function GSoCOrgDetailPage({ params }: Props) {
  const { slug } = await params;
  return <GsocOrgDetailClient slug={slug} />;
}
