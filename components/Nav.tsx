'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Nav.module.css';

const links = [
  { href: '/', label: 'الرئيسية', icon: '🏠' },
  { href: '/import', label: 'استيراد', icon: '📥' },
  { href: '/history', label: 'السجل', icon: '📊' },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <>
      {/* Bottom nav (mobile) */}
      <nav className={`${styles.nav} ${styles.bottom}`}>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`${styles.navLink} ${
              pathname === l.href ? styles.active : ''
            }`}
          >
            <span className={styles.icon}>{l.icon}</span>
            <span className={styles.label}>{l.label}</span>
          </Link>
        ))}
      </nav>

      {/* Top nav (desktop) */}
      <nav className={`${styles.nav} ${styles.top}`}>
        <div className={styles.topInner}>
          <span className={styles.brand}>📚 مذاكرتي</span>
          <div className={styles.topLinks}>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`${styles.topLink} ${
                  pathname === l.href ? styles.active : ''
                }`}
              >
                {l.icon} {l.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}
