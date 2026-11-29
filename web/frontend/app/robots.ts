import type { MetadataRoute } from 'next';
import { SITE_URL } from '../src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // APIs and OAuth callbacks are not pages for search engines.
      disallow: ['/api/', '/auth/callback/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
