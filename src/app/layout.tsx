import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import Header, { Brand } from '@/components/Header';
import './globals.css';
import './header.css';

const geist = localFont({ src: './fonts/Geist.woff2', variable: '--font-geist', weight: '100 900', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Strot | Events for people who build', template: '%s | Strot' },
  description: 'Discover hackathons, workshops, and meetups. Join a team or host your next event on Strot.',
  icons: { icon: '/strot-mark.png', apple: '/strot-mark.png' },
};

const appearance = "try{document.documentElement.dataset.theme=localStorage.getItem('strot-theme')==='light'?'light':'dark'}catch{}";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: appearance }} /></head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="shell footer-grid">
            <div><Brand /><p>Hackathons, workshops and meetups for people who like to build together.</p></div>
            <div><h2>Explore</h2><Link href="/events">Events</Link><Link href="/archive">Past events</Link><Link href="/dashboard">My Programs</Link></div>
            <div><h2>For organizers</h2><Link href="/host">Host an event</Link><Link href="/organizer">Organizer console</Link></div>
            <div><h2>Community</h2><Link href="/calendars">Community calendars</Link><Link href="/signup">Create an account</Link></div>
          </div>
          <div className="shell footer-bottom">
            <span>© {new Date().getFullYear()} Strot</span>
            <a href="https://hack-shastra.vercel.app/">Built by HackShastra</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
