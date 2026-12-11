import Link from 'next/link';
import { footerGroups } from '../../lib/navigation';
import { Logo } from '../ui/Logo';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo />
          <p className={styles.tagline}>Physics, mathematics, computer science, and Python practice.</p>
        </div>

        <nav className={styles.nav} aria-label="Footer">
          {footerGroups.map((group) => (
            <div className={styles.col} key={group.title}>
              <p className={styles.colTitle}>{group.title}</p>
              {group.items.map((item) => (
                <Link key={item.to} href={item.to} className={styles.link}>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} Nerdlyy</p>
        <p>Lessons · labs · practice</p>
      </div>
      <nav className={styles.legalNav} aria-label="Legal">
        <Link href="/terms" className={styles.link}>Terms of Service</Link>
        <Link href="/privacy" className={styles.link}>Privacy Policy</Link>
        <Link href="/cookies" className={styles.link}>Cookie Policy &amp; Settings</Link>
      </nav>
    </footer>
  );
}
