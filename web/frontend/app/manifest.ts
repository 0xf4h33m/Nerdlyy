import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Nerdlyy — Interactive Learning',
    short_name: 'Nerdlyy',
    description:
      'Experience a new way to learn with AI-powered teaching, interactive Physics and Mathematics experiments, Computer Science lessons, and Python coding practice.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f7f8fb',
    theme_color: '#17213a',
    lang: 'en-PK',
    icons: [
      {
        src: '/nerdlyy/branding/nerdlyy-app-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/nerdlyy/branding/nerdlyy-app-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    categories: ['education', 'productivity'],
  };
}
