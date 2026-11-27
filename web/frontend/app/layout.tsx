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
  description: 'Learn through conversation, visual explanations, and a classroom built around Teacher, your robotic AI teacher.',
  icons: { icon: brandAssets.favicon.src },
};

const welcomeBootstrap = `try{if(location.pathname==='/'&&!window.localStorage.getItem('${welcomeStorageKey}')){document.documentElement.setAttribute('data-welcome','pending')}}catch(e){}`;
const themeBootstrap = `try{const t=localStorage.getItem('nerdlyy-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}}catch(e){}`;
const sidebarBootstrap = `try{if(localStorage.getItem('nerdlyy-sidebar-hidden')==='true'){document.documentElement.dataset.sidebarHidden='true'}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {themeBootstrap}
        </Script>
        <Script id="welcome-bootstrap" strategy="beforeInteractive">
          {welcomeBootstrap}
        </Script>
        <Script id="sidebar-bootstrap" strategy="beforeInteractive">
          {sidebarBootstrap}
        </Script>
        <SiteLayout>{children}</SiteLayout>
      </body>
    </html>
  );
}
