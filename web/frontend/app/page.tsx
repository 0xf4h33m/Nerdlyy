import type { Metadata } from 'next';
import HomePage from '../src/features/home/pages/HomePage';
import { createSeoMetadata, HOME_DESCRIPTION, HOME_TITLE, siteStructuredData } from '../src/lib/seo';

const homeMetadata = createSeoMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: '/',
});

export const metadata: Metadata = {
  ...homeMetadata,
  // Do not let the shared page-title template duplicate the brand on the homepage.
  title: { absolute: HOME_TITLE },
};

export default function Page() {
  const jsonLd = JSON.stringify(siteStructuredData).replace(/</g, '\\u003c');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <HomePage />
    </>
  );
}
