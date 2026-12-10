'use client';

import { type CSSProperties, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { siteFeatureAssets } from '../../assets/generated/feature-assets/siteAssets.generated';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from '../navigation/SiteHeader';
import { WelcomeScreen } from '../welcome/WelcomeScreen';
import { FeedbackWidget } from '../../features/feedback/FeedbackWidget';
import { CookieConsent } from '../legal/CookieConsent';
import { NerdlyyAgent } from '../../features/agent/NerdlyyAgent';
import styles from './SiteLayout.module.css';

const siteBackgroundVariables = {
  '--asset-page-light': `url("${siteFeatureAssets.pageLight}")`,
  '--asset-page-dark': `url("${siteFeatureAssets.pageDark}")`,
  '--asset-hero-light': `url("${siteFeatureAssets.heroLight}")`,
  '--asset-hero-dark': `url("${siteFeatureAssets.heroDark}")`,
  '--asset-feature-light': `url("${siteFeatureAssets.featureLight}")`,
  '--asset-feature-dark': `url("${siteFeatureAssets.featureDark}")`,
  '--asset-learning-light': `url("${siteFeatureAssets.learningLight}")`,
  '--asset-learning-dark': `url("${siteFeatureAssets.learningDark}")`,
  '--asset-maths-light': `url("${siteFeatureAssets.mathsLight}")`,
  '--asset-physics-light': `url("${siteFeatureAssets.physicsLight}")`,
  '--asset-developer-light': `url("${siteFeatureAssets.developerLight}")`,
  '--asset-developer-dark': `url("${siteFeatureAssets.developerDark}")`,
  '--asset-account-light': `url("${siteFeatureAssets.accountLight}")`,
  '--asset-account-dark': `url("${siteFeatureAssets.accountDark}")`,
  '--asset-section-light': `url("${siteFeatureAssets.sectionLight}")`,
  '--asset-cta-light': `url("${siteFeatureAssets.ctaLight}")`,
  '--asset-banner-light': `url("${siteFeatureAssets.bannerLight}")`,
  '--asset-binary-grid': `url("${siteFeatureAssets.binaryGrid}")`,
  '--asset-plus-grid': `url("${siteFeatureAssets.plusGrid}")`,
  '--asset-navy-deep': `url("${siteFeatureAssets.navyDeep}")`,
} as CSSProperties;

function getSiteSurface(pathname: string | null): string {
  if (!pathname || pathname === '/') return 'home';
  if (pathname.startsWith('/maths')) return 'maths';
  if (pathname.startsWith('/physics')) return 'physics';
  if (pathname.startsWith('/computer-science') || pathname.startsWith('/python-track') || pathname.startsWith('/ide') || pathname.startsWith('/labs')) return 'developer';
  if (pathname.startsWith('/arena')) return 'arena';
  if (pathname.startsWith('/connect')) return 'community';
  if (pathname.startsWith('/profile') || pathname.startsWith('/settings') || pathname.startsWith('/auth') || pathname.startsWith('/signin') || pathname.startsWith('/sign-in') || pathname.startsWith('/account')) return 'account';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/subjects')) return 'learning';
  return 'general';
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The learning dashboard is a normal site page and must retain the shared
  // navigation. Only the dedicated classroom experience owns a standalone shell.
  const standaloneClassroom = pathname === '/classroom';
  const immersivePresentation = pathname === '/presentation';
  const immersiveRoom = pathname === '/room' || standaloneClassroom || immersivePresentation;
  const authTransition = pathname === '/auth/complete';
  const authenticationPage = pathname === '/signin'
    || pathname === '/signup'
    || pathname === '/forgot-password'
    || pathname === '/reset-password';
  const bare = standaloneClassroom || immersiveRoom || authTransition;
  // Each navigation replays the shared page entrance. The classroom owns
  // its own staged entry, and auth completion has its own handoff, so
  // those routes opt out.
  const pageEnterClassName = bare ? undefined : 'nerdlyy-motion-page-fade-up';

  return (
    <div className={styles.site} style={siteBackgroundVariables}>
      <WelcomeScreen />
      {!immersiveRoom && !authTransition && (
        <a className={styles.skipLink} href="#main">
          Skip to content
        </a>
      )}
      {!bare && <SiteHeader />}
      <main
        key={pathname ?? 'site'}
        id="main"
        className={`${immersiveRoom || authTransition ? styles.immersiveMain : standaloneClassroom ? styles.standaloneMain : styles.main} ${pageEnterClassName ?? ''}`}
        data-site-surface={getSiteSurface(pathname)}
        tabIndex={-1}
      >
        {children}
      </main>
      {!bare && <SiteFooter />}
      {!authTransition && !immersiveRoom && !authenticationPage && <NerdlyyAgent />}
      {!bare && !authenticationPage && <FeedbackWidget />}
      {!immersivePresentation && <CookieConsent />}
    </div>
  );
}
