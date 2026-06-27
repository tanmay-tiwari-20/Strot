import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Logo from "@/components/Logo";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Strot — Tech Communities Operating System",
  description: "Host, gather, and build. The sleek operating system for tech communities, hackathons, and developer meetups.",
  icons: { icon: "/strot-mark.png", shortcut: "/strot-mark.png", apple: "/strot-mark.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header />
        <main style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
        <footer style={{
          borderTop: '1px solid var(--border)',
          padding: '2.5rem 0 1.75rem 0',
          backgroundColor: 'var(--background)',
          color: 'var(--muted)',
          fontSize: '0.8rem',
          marginTop: 'auto',
        }}>
          <div className="container">
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.25rem',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid var(--border)',
              marginBottom: '1.25rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                <Logo size={18} />
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <Link href="/events" className="nav-link">Discover</Link>
                  <span style={{ color: 'var(--border)' }}>|</span>
                  <Link href="/calendars" className="nav-link">Calendars</Link>
                  <span style={{ color: 'var(--border)' }}>|</span>
                  <span style={{ color: 'var(--faint)', cursor: 'default' }}>Pricing</span>
                  <span style={{ color: 'var(--border)' }}>|</span>
                  <span style={{ color: 'var(--faint)', cursor: 'default' }}>Help</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1.25rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--faint)' }}>Host tech gatherings and build communities</span>
              </div>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.75rem',
              color: 'var(--faint)',
            }}>
              <div>&copy; {new Date().getFullYear()} Strot Inc. All rights reserved.</div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <span>Terms of Service</span>
                <span>&bull;</span>
                <span>Privacy Policy</span>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
