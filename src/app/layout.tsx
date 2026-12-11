import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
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
        <Footer />
      </body>
    </html>
  );
}
