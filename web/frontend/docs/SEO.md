# Nerdlyy SEO

Nerdlyy uses the Next.js App Router metadata conventions so crawler-facing files are generated from the application at build time.

## Search engine endpoints

- /robots.txt — crawl policy and sitemap location.
- /sitemap.xml — public routes, plus lesson, laboratory, and coding-challenge URLs derived from the curriculum data.
- /manifest.webmanifest — install metadata and app icons.
- /opengraph-image and /twitter-image — generated social preview image.

## Canonical production origin

The canonical origin defaults to https://nerdlyy.vercel.app.

When Nerdlyy moves to a custom domain, set NEXT_PUBLIC_SITE_URL in the Vercel Production environment to the site's exact HTTPS origin (for example, https://www.example.com) and redeploy. Do not include a path after the hostname.

## Indexing policy

Public subject catalogs, lessons, labs, and challenge pages are eligible for indexing. Authenticated spaces, admin pages, sign-in flows, and interactive workbenches receive X-Robots-Tag: noindex, nofollow. API and OAuth callback endpoints are disallowed in robots.txt.

Do not add authenticated or session-specific URLs to the sitemap.

## After deployment

1. Open /robots.txt and /sitemap.xml on the production domain and verify they return 200.
2. Add the production domain to Google Search Console and Bing Webmaster Tools.
3. Submit the sitemap URL in both webmaster consoles.
4. Monitor indexing and crawl errors. Metadata and structured data improve discoverability signals; they do not guarantee rankings or rich results.

## Brand search and IndexNow

The homepage title, visible hero copy, Open Graph site name, and Organization/WebSite structured data explicitly identify Nerdlyy as the site brand. The WebSite node uses nerdlyy.vercel.app as the fallback alternate name recommended for domain recognition. Keep this exact spelling consistent across the page title, logo alt/accessibility labels, organization schema, and official profiles.

For participating search engines, submit the production sitemap URLs through IndexNow after deployment:

    npm run seo:indexnow

The public IndexNow verification key is hosted at the root of the site. IndexNow is a discovery notification protocol for participating engines; it does not submit URLs to Google.

## Google Search Console ownership

A person with control of the site must add the URL-prefix property https://nerdlyy.vercel.app/ in Google Search Console and complete one of Google's offered ownership-verification methods. Once verified, submit sitemap.xml and inspect the homepage URL. The HTML-tag verification method can be implemented by adding Google's provided verification token to the root metadata; never invent a token.
