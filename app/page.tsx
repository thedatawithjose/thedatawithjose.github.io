'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import Header from '../components/Header';
import Footer from '../components/Footer';
import OptimizedVideoBackground from '../components/OptimizedVideoBackground';
import { ToastProvider } from '../components/ToastNotification';
import { useScrollTracking, useJourneyTracking } from '../hooks/useAnalyticsTracking';
import ContactTeaser from '../components/ContactTeaser';

const ServicesSection = dynamic(() => import('../components/ServicesSection'));
const AboutSection = dynamic(() => import('../components/AboutSection'));

export default function Home() {
  useScrollTracking('home');
  useJourneyTracking();

  return (
    <ToastProvider>
      <div className="min-h-screen max-w-full overflow-x-clip bg-[#050B14] text-[#E6EDF3]">
        <Header />
        <main id="main-content" tabIndex={-1}>
          <section className="relative isolate flex min-h-[min(34rem,75svh)] items-center overflow-hidden py-14 sm:py-24">
            <OptimizedVideoBackground />
            <div className="absolute inset-0 -z-10 bg-[#050B14]/85" aria-hidden="true" />
            <div className="container mx-auto px-5 sm:px-8">
              <p className="mb-3 font-semibold text-[#00E5A0]">AJ Trading Systems</p>
              <h1 className="text-4xl font-bold leading-tight sm:text-6xl">
                José Acosta, <span className="block">Quantitative Developer</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-gray-200">
                I build Python workflows for market data, historical backtesting, and trading automation.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/portfolio/" className="rounded-lg bg-[#00E5A0] px-5 py-3 font-bold text-[#050B14]">View Portfolio</Link>
                <Link href="/contact/" className="rounded-lg border border-gray-400 px-5 py-3 font-semibold text-white">Contact</Link>
              </div>
            </div>
          </section>
          <ServicesSection />
          <AboutSection />
          <ContactTeaser />
        </main>
        <Footer />
      </div>
    </ToastProvider>
  );
}
