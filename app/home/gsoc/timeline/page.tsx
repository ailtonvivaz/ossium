import { Metadata } from 'next';
import { APP_URL } from '@/lib/constants';
import TimelineClient from './TimelineClient';

export const metadata: Metadata = {
  title: 'GSoC Timeline | ossium',
  description: 'Track your GSoC season progress with key dates and personal milestones.',
  keywords: [
    'gsoc timeline',
    'google summer of code dates',
    'gsoc milestones',
    'gsoc schedule',
    'gsoc season tracker',
  ].join(', '),
  alternates: {
    canonical: `${APP_URL}/home/gsoc/timeline`,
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
    title: 'GSoC Timeline | ossium',
    description: 'Track your GSoC season progress with key dates and personal milestones.',
    url: `${APP_URL}/home/gsoc/timeline`,
    siteName: 'ossium',
    images: [
      {
        url: 'https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png',
        width: 1200,
        height: 630,
        alt: 'ossium GSoC Timeline – track your season milestones',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GSoC Timeline | ossium',
    description: 'Track your GSoC season progress with key dates and personal milestones.',
    images: [
      'https://res.cloudinary.com/duwlje1nq/image/upload/v1783349752/user-projects/project-NJMEpiYvua18NdrcVfWyYKSgiRIBTvwr-1783349755687.png',
    ],
    creator: '@ossium',
    site: '@ossium',
  },
};

export default function GSoCTimelinePage() {
  return <TimelineClient />;
}
