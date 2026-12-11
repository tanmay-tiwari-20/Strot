import Link from 'next/link';
import { ArrowUpRight, Camera } from 'lucide-react';
import { Brand } from './Header';
import ThemeToggle from './ThemeToggle';
import styles from './Footer.module.css';

const hackShastra = 'https://hack-shastra.vercel.app';
const email = 'thehackshastra@gmail.com';

const footerGroups = [
  {
    title: 'Explore',
    links: [
      { href: '/', label: 'Home' },
      { href: '/events', label: 'Events' },
      { href: '/archive', label: 'Past events' },
      { href: '/dashboard', label: 'My Programs' },
    ],
  },
  {
    title: 'For organizers',
    links: [
      { href: '/host', label: 'Host an event' },
      { href: '/organizer/new', label: 'Create an event' },
      { href: '/organizer', label: 'Organizer console' },
    ],
  },
  {
    title: 'Community',
    links: [
      { href: '/calendars', label: 'Community calendars' },
      { href: '/signup', label: 'Create an account' },
      { href: hackShastra + '/about', label: 'About HackShastra' },
    ],
  },
];

export default function Footer() {
  return (
    <footer id="site-footer" className={'site-footer ' + styles.footer}>
      <div className={'shell ' + styles.card}>
        <div className={styles.grid}>
          <div className={styles.identity}>
            <Brand />
            <p>Discover hackathons, workshops and meetups. Find your next event, meet your team, or host your own on Strot.</p>
            <a className={styles.email} href={'mailto:' + email}>
              <span>{email}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <div className={styles.socials}>
              <a href="https://linkedin.com/company/hackshastraa" aria-label="HackShastra on LinkedIn" title="LinkedIn">
                <span className={styles.linkedin} aria-hidden="true">in</span>
              </a>
              <a href="https://instagram.com/hackshastra" aria-label="HackShastra on Instagram" title="Instagram">
                <Camera size={17} strokeWidth={1.8} aria-hidden="true" />
              </a>
            </div>
          </div>

          <nav className={styles.navigation} aria-label="Footer navigation">
            {footerGroups.map(group => (
              <div key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className={styles.bottom}>
          <small>© {new Date().getFullYear()} Strot</small>
          <div className={styles.utilities}>
            <a href={hackShastra}>Built by HackShastra</a>
            <a href={hackShastra + '/contact'}>Contact</a>
            <ThemeToggle className={styles.appearance} label="Appearance" />
          </div>
        </div>
      </div>
      <div className={styles.wordmark} aria-hidden="true">Strot.</div>
    </footer>
  );
}
