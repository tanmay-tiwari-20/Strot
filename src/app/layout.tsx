import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";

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
          padding: '2rem 0',
          backgroundColor: 'var(--background)',
          color: 'var(--muted)',
          fontSize: '0.8rem',
        }}>
          <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>&copy; {new Date().getFullYear()} Strot Inc. All rights reserved.</div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <a href="/api/seed?force=true" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Seed Database</a>
              <span>&bull;</span>
              <span>Built like a startup product</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
