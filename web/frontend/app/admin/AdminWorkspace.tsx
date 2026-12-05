'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity, ArrowUpRight, BookOpen, Bot, LayoutDashboard, MessageSquare,
  Shield, ShieldCheck, Swords, Users, UserCog, HeartPulse,
} from 'lucide-react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { TopNav } from '@astryxdesign/core/TopNav';
import { Badge } from '@astryxdesign/core/Badge';
import styles from './AdminWorkspace.module.css';

const groups = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview', href: '/admin', icon: LayoutDashboard },
      { label: 'Users & accounts', href: '/admin/users', icon: Users },
      { label: 'Messages & feedback', href: '/admin/messages', icon: MessageSquare },
    ],
  },
  {
    title: 'Platform operations',
    items: [
      { label: 'AI controls', href: '/admin/ai', icon: Bot },
      { label: 'Arena operations', href: '/admin/arena', icon: Swords },
      { label: 'Connect moderation', href: '/admin/connect', icon: ShieldCheck },
      { label: 'Test Yourself bank', href: '/admin/test-yourself', icon: BookOpen },
    ],
  },
  {
    title: 'Governance',
    items: [
      { label: 'Admin access', href: '/admin/access', icon: UserCog },
      { label: 'Audit log', href: '/admin/audit', icon: Activity },
      { label: 'System health', href: '/admin/health', icon: HeartPulse },
    ],
  },
] as const;

function pageLabel(pathname: string) {
  for (const group of groups) {
    const match = group.items.find((item) =>
      item.href === '/admin' ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/'),
    );
    if (match) return match.label;
  }
  return 'Admin workspace';
}

export function AdminWorkspace({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname() || '/admin';
  const currentPage = pageLabel(pathname);

  return (
    <div className={styles.workspace} data-astryx-theme="nerdlyy">
      <AppShell
        height="auto"
        variant="wash"
        contentPadding={3}
        topNav={
          <TopNav
            heading={
              <Link href="/admin" className={styles.topBrand} aria-label="Nerdlyy admin home">
                <span className={styles.brandMark}><Shield size={17} aria-hidden="true" /></span>
                <span><strong>Nerdlyy</strong><small>ADMIN CONSOLE</small></span>
              </Link>
            }
            endContent={
              <div className={styles.topActions}>
                <span className={styles.adminBadge}><Badge label="Administrator" variant="info" /></span>
                <span className={styles.topEmail} title={email}>{email}</span>
                <Link href="/" className={styles.siteLink}><span className={styles.siteLinkLabel}>View site</span><ArrowUpRight size={14} /></Link>
              </div>
            }
          />
        }
        sideNav={
          <SideNav
            header={
              <SideNavHeading
                heading="Control center"
                superheading="Nerdlyy"
                subheading="Platform administration"
                icon={<ShieldCheck size={19} />}
                headingHref="/admin"
              />
            }
            collapsible
            footer={
              <div className={styles.sideIdentity}>
                <span className={styles.identityAvatar}>{(email[0] || 'A').toUpperCase()}</span>
                <span><strong>Signed in</strong><small title={email}>{email}</small></span>
              </div>
            }
          >
            {groups.map((group) => (
              <SideNavSection key={group.title} title={group.title}>
                {group.items.map(({ label, href, icon: Icon }) => (
                  <SideNavItem
                    key={href}
                    as={Link}
                    href={href}
                    label={label}
                    icon={<Icon size={17} strokeWidth={1.8} />}
                    isSelected={href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(href + '/')}
                  />
                ))}
              </SideNavSection>
            ))}
          </SideNav>
        }
      >
        <div className={styles.pageFrame}>
          <div className={styles.pageContext}>
            <div><span>Nerdlyy / ADMIN</span><strong>{currentPage}</strong></div>
            <Badge label="Secure workspace" variant="success" icon={<ShieldCheck size={12} />} />
          </div>
          {children}
        </div>
      </AppShell>
    </div>
  );
}
