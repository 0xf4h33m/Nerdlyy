import Link from 'next/link';
import { footerNavigation } from '../../lib/navigation';
import { Logo } from '../ui/Logo';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo />
          <p className={styles.tagline}>A classroom for ideas that deserve a better explanation.</p>
        </div>

        <nav className={styles.nav} aria-label="Footer">
          {footerNavigation.map((item) => (
            <Link key={item.to} href={item.to} className={styles.link}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} Nerdlyy</p>
        <p>Learn at your own pace with Teacher.</p>
      </div>
      <nav className={styles.legalNav} aria-label="Legal">
        <Link href="/terms" className={styles.link}>Terms of Service</Link>
        <Link href="/cookies" className={styles.link}>Cookie Policy &amp; Settings</Link>
      </nav>
    </footer>
  );
}
