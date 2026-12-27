import type { MetadataRoute } from 'next';
import { APP_URL } from '@/lib/constants';

function hostFromAppUrl(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return 'ossium.in';
  }
}

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/home/admin'],
        },
        sitemap: `${APP_URL}/sitemap.xml`,
        // Host directive expects hostname only (not full URL with protocol)
        host: hostFromAppUrl(APP_URL),
    };
}