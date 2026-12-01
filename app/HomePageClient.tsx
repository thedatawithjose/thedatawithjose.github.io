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
          <section className="relative isolate overflow-hidden bg-linear-to-br from-[#050B14] to-[#0A1520] py-12 sm:py-16 lg:py-20 lg:min-h-[max(34rem,90svh)] lg:flex lg:items-center">
            <OptimizedVideoBackground />
            <div className="relative container mx-auto px-5 sm:px-8">
              <div>
                <p className="mb-3 font-semibold text-[#00E5A0]">QUANTITATIVE DEVELOPMENT</p>
                <h1 className="text-4xl font-bold leading-tight sm:text-5xl xl:text-6xl">
                  José Acosta, <span className="block">Quantitative Developer</span>
                </h1>
                <p className="mt-5 max-w-xl text-lg text-gray-200">
                  I build Python systems for quantitative research, market data, backtesting, and trading automation.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/portfolio/" className="rounded-lg bg-[#00E5A0] px-5 py-3 font-bold text-[#050B14]">View Portfolio</Link>
                  <Link href="/contact/" className="rounded-lg border border-gray-400 px-5 py-3 font-semibold text-white">Contact</Link>
                </div>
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
