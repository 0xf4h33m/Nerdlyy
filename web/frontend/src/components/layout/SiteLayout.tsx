'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from '../navigation/SiteHeader';
import { WelcomeScreen } from '../welcome/WelcomeScreen';
import styles from './SiteLayout.module.css';

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const classroomApp = pathname === '/classroom' || pathname === '/dashboard';
  const immersiveRoom = pathname === '/room';
  return (
    <div className={styles.site}>
      <WelcomeScreen />
      {!immersiveRoom && <a className={styles.skipLink} href="#main">Skip to content</a>}
      {!classroomApp && !immersiveRoom && <SiteHeader />}
      <main
        id="main"
        className={immersiveRoom ? styles.immersiveMain : styles.main}
        tabIndex={-1}
      >
        {children}
      </main>
      {!classroomApp && !immersiveRoom && <SiteFooter />}
    </div>
  );
}
