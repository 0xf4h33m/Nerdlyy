import type { Metadata } from 'next';
import Script from 'next/script';
import '@fontsource-variable/inter';
import '@nerdlyy/board/styles.css';
import '../src/styles/globals.css';
import { SiteLayout } from '../src/components/layout/SiteLayout';
import { brandAssets } from '../src/assets/assetRegistry';
import { welcomeStorageKey } from '../src/lib/welcome';

export const metadata: Metadata = {
  title: { default: 'Nerdlyy — A classroom that answers back', template: '%s — Nerdlyy' },
  description: 'Learn through conversation, visual explanations, and a classroom built around NOVA, your robotic AI teacher.',
  icons: { icon: brandAssets.favicon.src },
};

const welcomeBootstrap = `try{if(location.pathname!=='/room'&&!window.localStorage.getItem('${welcomeStorageKey}')){document.documentElement.setAttribute('data-welcome','pending')}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="welcome-bootstrap" strategy="beforeInteractive">
          {welcomeBootstrap}
        </Script>
        <SiteLayout>{children}</SiteLayout>
      </body>
    </html>
  );
}
