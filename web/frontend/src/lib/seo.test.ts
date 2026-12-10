import { describe, expect, it } from 'vitest';
import {
  BRAND_NAME,
  HOME_TITLE,
  SITE_URL,
  createSeoMetadata,
  siteStructuredData,
} from './seo';

describe('Nerdlyy search identity', () => {
  it('publishes one preferred brand name and a useful alternate site name', () => {
    const website = siteStructuredData['@graph'].find(
      (node) => node['@type'] === 'WebSite',
    );

    expect(website).toMatchObject({
      name: 'Nerdlyy',
      alternateName: 'Nerdlyy Learning',
      url: SITE_URL + '/',
    });
    expect(BRAND_NAME).toBe('Nerdlyy');
  });

  it('uses a descriptive homepage title without replacing the site name', () => {
    const metadata = createSeoMetadata({
      title: HOME_TITLE,
      description: 'Nerdlyy learning platform.',
      path: '/',
    });

    expect(HOME_TITLE).toBe('Nerdlyy — Interactive Learning Platform');
    expect(metadata.title).toBe(HOME_TITLE);
    expect(metadata.openGraph?.siteName).toBe('Nerdlyy');
    expect(metadata.alternates?.canonical).toBe(SITE_URL + '/');
  });
});
