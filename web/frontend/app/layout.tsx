import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import '@nerdlyy/board/styles.css';
import '../src/styles/globals.css';
import { SiteLayout } from '../src/components/layout/SiteLayout';
import { welcomeStorageKey } from '../src/lib/welcome';
import { BRAND_NAME, HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from '../src/lib/seo';

const astryxFigtree = localFont({
  src: [
    { path: '../node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-astryx-figtree',
  fallback: ['Segoe UI', 'system-ui', 'sans-serif'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: '%s | Nerdlyy',
  },
  description: HOME_DESCRIPTION,
  applicationName: BRAND_NAME,
  verification: { google: 'T_Vd_WgNvWLv-MZGKfHiBa8Pjcg3VBZYA0eXex5OHJY' },
  category: 'education',
  creator: BRAND_NAME,
  publisher: BRAND_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: BRAND_NAME,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    locale: 'en_PK',
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
  manifest: '/manifest.webmanifest',
  icons: {
    // Use one high-resolution, square Nerdlyy mark as the canonical favicon.
    // The legacy /favicon.ico file remains available for older clients, but
    // browsers and crawlers receive one unambiguous primary icon declaration.
    icon: [{ url: '/favicon.png', type: 'image/png', sizes: '512x512' }],
    shortcut: '/favicon.png',
    apple: '/nerdlyy/branding/nerdlyy-app-icon-512.png',
  },
};

const welcomeBootstrap = `if(location.pathname==='/'){try{document.documentElement.setAttribute('data-welcome',window.localStorage.getItem('${welcomeStorageKey}')===null?'pending':'seen')}catch(e){document.documentElement.setAttribute('data-welcome','seen')}}`;
const themeBootstrap = `try{const t=localStorage.getItem('nerdlyy-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}}catch(e){}`;
const settingsBootstrap = `try{const s=localStorage.getItem('nerdlyy-text-scale');if(s==='large'||s==='largest')document.documentElement.dataset.textScale=s;if(localStorage.getItem('nerdlyy-reduced-motion')==='on')document.documentElement.dataset.motion='reduced'}catch(e){}`;
const sidebarBootstrap = `try{if(localStorage.getItem('nerdlyy-sidebar-hidden')==='true'){document.documentElement.dataset.sidebarHidden='true'}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={astryxFigtree.variable} data-astryx-theme="nerdlyy" suppressHydrationWarning>
      <head>
        {/* This must execute synchronously during HTML parsing, before the homepage can paint. */}
        <script dangerouslySetInnerHTML={{ __html: welcomeBootstrap }} />
      </head>
      <body>
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {themeBootstrap}
        </Script>
        <Script id="settings-bootstrap" strategy="beforeInteractive">
          {settingsBootstrap}
        </Script>
        <Script id="sidebar-bootstrap" strategy="beforeInteractive">
          {sidebarBootstrap}
        </Script>
        <SiteLayout>{children}</SiteLayout>
      </body>
    </html>
  );
}
