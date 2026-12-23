import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { EarlySettings } from '@/components/site/early-settings';
import { Session } from '@/components/site/session';
import { NoticeRegion } from '@/components/ui/notice';
import { SITE } from '@/lib/site';
import '@/styles/tokens.css';
import '@/styles/base.css';

const geist = localFont({ src: '../../fonts/geist-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist' });
const geistMono = localFont({ src: '../../fonts/geist-mono-latin-wght-normal.woff2', weight: '100 900', variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // EarlySettings may change the theme before React starts.
    <html lang="en" data-theme="dark" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head><EarlySettings /></head>
      <body>
        {children}
        <Session />
        <NoticeRegion />
        <noscript>{SITE.name} needs JavaScript to run code and save progress.</noscript>
      </body>
    </html>
  );
}
