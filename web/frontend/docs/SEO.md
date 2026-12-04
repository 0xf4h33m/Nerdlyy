# Nerdlyy SEO

Nerdlyy uses the Next.js App Router metadata conventions. Search-facing metadata, canonical links, crawler files, and homepage JSON-LD are generated from the application source.

## Canonical production origin

The sole canonical origin is https://nerdlyy.tech (apex, HTTPS). The www hostname and nerdlyy.vercel.app hostname must redirect permanently to the matching path on the apex domain.

Keep NEXT_PUBLIC_SITE_URL=https://nerdlyy.tech in the Vercel Production, Preview, and Development environments. The SEO helper intentionally pins canonical metadata to the production apex so a stale or preview environment value cannot make www or a Vercel hostname canonical.

## Search engine endpoints

- /robots.txt — crawl policy and canonical sitemap location. Do not add a Host directive.
- /sitemap.xml — canonical public routes and curriculum lesson/lab/challenge URLs.
- /manifest.webmanifest — install metadata and Nerdlyy app icons.
- /opengraph-image and /twitter-image — generated social preview image.

## Brand identity

Use Nerdlyy as the visible brand name in page titles, Open Graph metadata, the PWA manifest, and structured data. Use nerdlyy.tech as the canonical hostname and as the fallback WebSite.alternateName.

The homepage is the only page that emits the WebSite site-name JSON-LD. It includes a single Organization, WebSite, and homepage WebPage graph. Do not add a second conflicting WebSite node or a generic search action.

## Indexing policy

Public subject catalogs, lessons, laboratories, coding challenges, the about page, and community guidelines are eligible for indexing. Authenticated spaces, admin pages, account flows, personal dashboards, live rooms, and interactive workbenches receive X-Robots-Tag: noindex, nofollow.

Do not add authenticated, session-specific, or noindex URLs to the sitemap. Keep public routes crawlable so search engines can read their canonical and indexing directives. API endpoints and OAuth callback paths are disallowed in robots.txt.

## After deployment

1. Verify https://nerdlyy.tech/robots.txt and /sitemap.xml return HTTP 200 and reference only https://nerdlyy.tech.
2. Verify the homepage has a self-referential canonical, title Nerdlyy | Interactive Learning Platform, the approved description, and one consistent WebSite JSON-LD node.
3. Confirm www.nerdlyy.tech returns a permanent 301/308 to the same path on nerdlyy.tech; confirm nerdlyy.vercel.app permanently redirects to the apex.
4. Submit https://nerdlyy.tech/sitemap.xml in Google Search Console and Bing Webmaster Tools.
5. Inspect the homepage and important subject/lesson URLs in Search Console, then request recrawling after the deployment.

SEO metadata and structured data help search engines understand the site; they do not guarantee rankings or force Google to display a particular title or snippet. Google may rewrite title links and snippets based on page content and search context.
