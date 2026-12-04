import type { MetadataRoute } from 'next';
import { SITE_URL } from '../src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // API endpoints and OAuth callbacks are not indexable documents.
        // Private app pages use X-Robots-Tag so crawlers can still read the directive.
        disallow: ['/api/', '/auth/callback/'],
      },
    ],
    sitemap: new URL('/sitemap.xml', SITE_URL).toString(),
  };
}
