import type { Metadata } from 'next';

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
export const SITE_URL = (configuredSiteUrl || 'https://nerdlyy.vercel.app').replace(/\/+$/, '');
export const HOME_TITLE = 'Nerdlyy: Interactive Physics, Maths & Computer Science';
export const HOME_DESCRIPTION = 'Learn Physics, Mathematics and Computer Science with interactive lessons, visual simulations, formula guides, Python practice and hands-on coding challenges.';

type SeoPageOptions = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
};

export function createSeoMetadata({
  title,
  description,
  path,
  keywords,
}: SeoPageOptions): Metadata {
  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: new URL(path, SITE_URL).toString() },
    openGraph: {
      type: 'website',
      siteName: 'Nerdlyy',
      title,
      description,
      url: new URL(path, SITE_URL).toString(),
      locale: 'en_PK',
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: 'Nerdlyy — interactive learning for Physics, Mathematics, and Computer Science',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/twitter-image'],
    },
  };
}

export const siteStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Nerdlyy',
      url: SITE_URL,
      description: 'A classroom for ideas that deserve a better explanation.',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/nerdlyy/branding/nerdlyy-app-icon-512.png`,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Nerdlyy',
      alternateName: 'Nerdlyy Learning',
      url: SITE_URL + '/',
      inLanguage: 'en-PK',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#application`,
      name: 'Nerdlyy',
      url: SITE_URL,
      applicationCategory: 'EducationalApplication',
      brand: { '@type': 'Brand', name: 'Nerdlyy' },
      slogan: 'A classroom for ideas that deserve a better explanation.',
      operatingSystem: 'Web',
      description:
        'A learning ecosystem for interactive lessons, hands-on experiments, coding, Arena challenges, and learner connections through Nerdlyy Connect.',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

export function noIndexMetadata(title: string): Metadata {
  return {
    title,
    robots: {
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    },
  };
}
