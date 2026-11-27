'use client';

import { type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from '../navigation/SiteHeader';
import { WelcomeScreen } from '../welcome/WelcomeScreen';
import styles from './SiteLayout.module.css';

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const classroomApp = pathname === '/classroom' || pathname === '/dashboard';
  const immersiveRoom = pathname === '/room' || pathname === '/classroom';
  const authTransition = pathname === '/auth/complete';
  const bare = classroomApp || immersiveRoom || authTransition;

  return (
    <div className={styles.site}>
      <WelcomeScreen />
      {!immersiveRoom && !authTransition && (
        <a className={styles.skipLink} href="#main">
          Skip to content
        </a>
      )}
      {!bare && <SiteHeader />}
      <main
        id="main"
        className={immersiveRoom || authTransition ? styles.immersiveMain : classroomApp ? styles.standaloneMain : styles.main}
        tabIndex={-1}
      >
        {children}
      </main>
      {!bare && <SiteFooter />}
    </div>
  );
}
