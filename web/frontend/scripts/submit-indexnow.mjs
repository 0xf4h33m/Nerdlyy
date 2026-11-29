const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nerdlyy.vercel.app').replace(/\/+$/, '');
const INDEXNOW_KEY = '4efc08a5a7e964af9d070ecf4ab04926';
const KEY_LOCATION = SITE_URL + '/' + INDEXNOW_KEY + '.txt';
const SITEMAP_URL = SITE_URL + '/sitemap.xml';

const sitemapResponse = await fetch(SITEMAP_URL);
if (!sitemapResponse.ok) {
  throw new Error('Could not fetch sitemap: HTTP ' + sitemapResponse.status + ' from ' + SITEMAP_URL);
}

const sitemapXml = await sitemapResponse.text();
const urls = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/gs)]
  .map((match) => match[1].replaceAll('&amp;', '&').trim())
  .filter((url) => url.startsWith(SITE_URL + '/') || url === SITE_URL);

if (urls.length === 0) {
  throw new Error('The sitemap contained no URLs for the configured site origin.');
}

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: new URL(SITE_URL).host,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  }),
});

if (response.status !== 200) {
  const details = await response.text();
  throw new Error('IndexNow submission failed: HTTP ' + response.status + ' ' + details);
}

console.log('IndexNow acknowledged ' + urls.length + ' URLs for ' + new URL(SITE_URL).host + ' (HTTP ' + response.status + ').');
console.log('This notifies participating search engines; it does not submit URLs to Google.');
