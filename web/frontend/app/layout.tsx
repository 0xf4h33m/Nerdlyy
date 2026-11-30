import type { Metadata } from 'next';
import Script from 'next/script';
import '@fontsource-variable/inter';
import '@nerdlyy/board/styles.css';
import '../src/styles/globals.css';
import { SiteLayout } from '../src/components/layout/SiteLayout';
import { welcomeStorageKey } from '../src/lib/welcome';
import { SITE_URL, siteStructuredData } from '../src/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Nerdlyy | Interactive Learning Platform',
    template: '%s | Nerdlyy',
  },
  description:
    'Learn, create, compete, and connect with Nerdlyy through interactive lessons, hands-on experiments, coding, Arena challenges, and a community for curious minds.',
  applicationName: 'Nerdlyy',
  verification: { google: 'T_Vd_WgNvWLv-MZGKfHiBa8Pjcg3VBZYA0eXex5OHJY' },
  category: 'education',
  creator: 'Nerdlyy',
  publisher: 'Nerdlyy',
  keywords: [
    'Nerdlyy',
    'interactive learning platform',
    'Class 11 Physics',
    'Class 11 Mathematics',
    'Class 11 Computer Science',
    'Python programming practice',
    'interactive science simulations',
  ],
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
    siteName: 'Nerdlyy',
    title: 'Nerdlyy | Interactive Learning Platform',
    description:
      'Learn, create, compete, and connect with Nerdlyy through interactive lessons, hands-on experiments, coding, Arena challenges, and a community for curious minds.',
    locale: 'en_PK',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nerdlyy | Interactive Learning Platform',
    description:
      'Learn, create, compete, and connect with Nerdlyy through interactive lessons, hands-on experiments, coding, Arena challenges, and a community for curious minds.',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64' },
      { url: '/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: '/nerdlyy/branding/nerdlyy-app-icon-512.png',
  },
};

const welcomeBootstrap = `if(location.pathname==='/'){try{document.documentElement.setAttribute('data-welcome',window.localStorage.getItem('${welcomeStorageKey}')===null?'pending':'seen')}catch(e){document.documentElement.setAttribute('data-welcome','seen')}}`;
const themeBootstrap = `try{const t=localStorage.getItem('nerdlyy-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}}catch(e){}`;
const settingsBootstrap = `try{const s=localStorage.getItem('nerdlyy-text-scale');if(s==='large'||s==='largest')document.documentElement.dataset.textScale=s;if(localStorage.getItem('nerdlyy-reduced-motion')==='on')document.documentElement.dataset.motion='reduced'}catch(e){}`;
const sidebarBootstrap = `try{if(localStorage.getItem('nerdlyy-sidebar-hidden')==='true'){document.documentElement.dataset.sidebarHidden='true'}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteStructuredData).replace(/</g, '\\u003c'),
          }}
        />
        <SiteLayout>{children}</SiteLayout>
      </body>
    </html>
  );
}
