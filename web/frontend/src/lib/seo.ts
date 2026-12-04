import type { Metadata } from 'next';

// Nerdlyy has one permanent public origin. Keep canonical URLs independent of
// preview aliases and previously-used www / Vercel hostnames.
export const SITE_URL = 'https://nerdlyy.tech';
export const BRAND_NAME = 'Nerdlyy';
export const HOME_TITLE = 'Nerdlyy | Interactive Learning Platform';
export const HOME_DESCRIPTION =
  'Experience a new way to learn with Nerdlyy. Explore AI-powered teaching, immersive classrooms, interactive experiments, coding and Python tools, collaborative challenges, competitive learning, and a connected student community.';

type SeoPageOptions = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
};

export function createSeoMetadata({ title, description, path, keywords }: SeoPageOptions): Metadata {
  const canonicalUrl = new URL(path, SITE_URL).toString();
  const socialTitle = title === HOME_TITLE ? HOME_TITLE : title + ' | ' + BRAND_NAME;
  const socialImage = new URL('/opengraph-image', SITE_URL).toString();

  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website',
      siteName: BRAND_NAME,
      title: socialTitle,
      description,
      url: canonicalUrl,
      locale: 'en_PK',
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: 'Nerdlyy — interactive learning for Physics, Mathematics, and Computer Science',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [socialImage],
    },
  };
}

const organizationId = SITE_URL + '/#organization';
const websiteId = SITE_URL + '/#website';

export const siteStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: BRAND_NAME,
      alternateName: 'nerdlyy.tech',
      url: SITE_URL,
      description:
        'Nerdlyy is an interactive learning platform for Physics, Mathematics, and Computer Science, with AI-powered teaching, virtual classrooms, experiments, coding tools, and collaborative learning.',
      logo: {
        '@type': 'ImageObject',
        url: SITE_URL + '/nerdlyy/branding/nerdlyy-app-icon-512.png',
        width: 512,
        height: 512,
      },
    },
    {
      '@type': 'WebSite',
      '@id': websiteId,
      name: BRAND_NAME,
      alternateName: 'nerdlyy.tech',
      url: SITE_URL + '/',
      inLanguage: 'en-PK',
      publisher: { '@id': organizationId },
    },
    {
      '@type': 'WebPage',
      '@id': SITE_URL + '/#webpage',
      url: SITE_URL + '/',
      name: HOME_TITLE,
      description: HOME_DESCRIPTION,
      isPartOf: { '@id': websiteId },
      about: { '@id': organizationId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: SITE_URL + '/opengraph-image',
        width: 1200,
        height: 630,
      },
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
