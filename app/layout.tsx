import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./mobile-responsive-fixes.css";
import Script from "next/script";
import { generateMetadata } from "../lib/seo";
import { generatePersonSchema, generateWebsiteSchema } from "../lib/structured-data";
import StructuredData from "../components/StructuredData";

import ErrorBoundary from "../components/ErrorBoundary";
import ConsentManager from "../components/ConsentManager";
import CommercialTracking from "../components/CommercialTracking";
import WebVitalsTracker from "../components/WebVitalsTracker";
import CookieConsent from "../components/CookieConsent";
import NavigationHandler from "../components/NavigationHandler";
import LazyMotionProvider from "../components/LazyMotionProvider";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = generateMetadata({
  title: "AJ Trading Systems",
  description: "José Acosta, Quantitative Developer at AJ Trading Systems. Python, historical backtesting, market data, and trading automation.",
  keywords: [
    "Quantitative Developer",
    "Algorithmic Trading Systems",
    "Quant Developer",
    "Backtesting Infrastructure",
    "Trading Risk Management",
    "Python Quantitative Finance",
    "Time-Series Analysis",
    "Market Data Pipelines",
    "Systematic Trading",
    "Trading Algorithms",
    "Quantitative Research"
  ],
  ogType: "profile",
  canonical: "https://ajtradingsystems.com"
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050B14',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* DNS Prefetch for external resources */}
        <link rel="dns-prefetch" href="https://cdnjs.cloudflare.com" />
        <link rel="dns-prefetch" href="https://formsubmit.co" />

        {/* FontAwesome CSS with optimized loading */}
        <link
          rel="preload"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          as="style"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          crossOrigin="anonymous"
        />

        {/* Structured Data */}
        <StructuredData data={[generatePersonSchema(), generateWebsiteSchema()]} />

        {/* Google Analytics - Now loaded by ConsentManager after user consent */}

      </head>
      <body
        className={`${inter.variable} antialiased`}
      >

        {/* Navigation Handler */}
        <NavigationHandler />

        {/* Development-only components - removed to reduce bundle size */}

        {/* Consent Manager - Handles cookie consent and GA loading */}
        <ConsentManager>
          <CommercialTracking />
          <WebVitalsTracker />
          <LazyMotionProvider>
            {/* Error Boundary Wrapper */}
            <ErrorBoundary>
              <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-black focus:p-3">Skip to content</a>
              {children}
            </ErrorBoundary>

            {/* Cookie Consent Banner */}
            <CookieConsent />
          </LazyMotionProvider>
        </ConsentManager>

        <Script id="retire-legacy-sw" strategy="afterInteractive" dangerouslySetInnerHTML={{__html: `
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(async registrations => {
              for (const registration of registrations) {
                const worker = registration.active || registration.waiting || registration.installing;
                if (worker && new URL(worker.scriptURL).pathname === '/sw.js') {
                  await registration.unregister();
                }
              }
              if ('caches' in window) {
                for (const key of await caches.keys()) {
                  if (/^(portfolio|static|dynamic|pages)-v[0-9]+$/.test(key) || key === 'analytics-queue') await caches.delete(key);
                }
              }
            }).catch(() => {});
          }
        `}} />
      </body>
    </html>
  );
}
