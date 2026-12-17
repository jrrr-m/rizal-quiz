// Root App Router layout loading editorial typography, flash-free theme/motion init script, and MotionProvider.
import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Instrument_Sans, Newsreader } from 'next/font/google';
import React from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppProviders } from '@/components/layout/AppProviders';
import { Footer } from '@/components/layout/Footer';
import { MotionProvider, PageTransition } from '@/components/ui/MotionPrimitives';
import { getModuleRangeLabel } from '@/data/modules';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SOCS 005 — Rizal Course Reviewer',
  description: `Interactive study reviewer for SOCS 005 (${getModuleRangeLabel()}) featuring Identification recall, drag-and-drop Matching, Weak spots, and Coverage tracking.`,
  icons: {
    icon: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const THEME_INIT_SCRIPT = `(function(){try{var v2=JSON.parse(localStorage.getItem('rizal_socs005_m1_m3_v2')||'null');var v1=JSON.parse(localStorage.getItem('rizal_socs005_m1_m3_v1')||'null');var t=(v2&&v2.theme)||(v1&&v1.theme);if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);var anim=v2&&typeof v2.animationsEnabled==='boolean'?v2.animationsEnabled:null;var red=anim===false?true:anim===true?false:window.matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.setAttribute('data-motion',red?'reduced':'full');}catch(e){document.documentElement.setAttribute('data-theme','light');document.documentElement.setAttribute('data-motion','full');}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${instrumentSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-bg text-ink font-sans antialiased">
        <AppProviders>
          <MotionProvider>
            <AppHeader />
            <main className="flex-1 mx-auto w-full max-w-[1240px] pt-6 sm:pt-8 safe-px pb-12 sm:pb-16">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
          </MotionProvider>
        </AppProviders>
      </body>
    </html>
  );
}
