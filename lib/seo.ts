import { Metadata } from 'next';

export interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  author?: string;
  ogType?: 'website' | 'article' | 'profile';
  twitterCard?: 'summary' | 'summary_large_image';
  canonical?: string;
  noindex?: boolean;
  nofollow?: boolean;
}

const siteConfig = {
  name: 'Jose Acosta - Quantitative Developer',
  description: 'Quantitative Developer building robust algorithmic trading systems — from research to execution. Python, backtesting infrastructure, live trading systems, and risk management with real-market experience.',
  url: 'https://ajtradingsystems.com',
  author: 'Jose Acosta',
  keywords: [
    'Quantitative Developer',
    'Algorithmic Trading Systems',
    'Quant Developer',
    'Backtesting Infrastructure',
    'Trading System Development',
    'Python Quantitative Finance',
    'Live Trading Execution',
    'Trading Risk Management',
    'Time-Series Analysis',
    'Market Data Pipelines',
    'Quantitative Research',
    'Systematic Trading',
    'Trading Algorithms',
    'Financial Engineering',
    'Python Developer'
  ],
  social: {
    linkedin: 'https://www.linkedin.com/in/jacosta-ve/',
    github: 'https://github.com/thedatawithjose',
    instagram: 'https://www.instagram.com/ajtradingsystems/',
    email: 'datawithjose@outlook.com'
  }
};

export const socialImage = {
  url: new URL('/images/social-preview.jpg', siteConfig.url).href,
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'AJ Trading Systems logo',
};

export function generateMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    author = siteConfig.author,
    ogType = 'website',
    twitterCard = 'summary_large_image',
    canonical,
    noindex = false,
    nofollow = false
  } = config;

  const fullTitle = title === siteConfig.name ? title : `${title} | ${siteConfig.name}`;
  const canonicalUrl = canonical ? new URL(canonical, siteConfig.url).href : siteConfig.url;
  const allKeywords = [...new Set([...siteConfig.keywords, ...keywords])];

  return {
    metadataBase: new URL(siteConfig.url),
    title: fullTitle,
    description,
    keywords: allKeywords.join(', '),
    authors: [{ name: author }],
    creator: author,
    publisher: author,
    
    icons: {
      icon: { url: '/images/aj-trading-systems.png', sizes: '256x256', type: 'image/png' },
      shortcut: '/favicon.ico',
      apple: '/images/aj-trading-systems.png',
    },
    
    // Open Graph
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [socialImage],
      locale: 'en_US',
      type: ogType,
    },

    // Twitter
    twitter: {
      card: twitterCard,
      title: fullTitle,
      description,
      images: [socialImage],
      creator: '@datawithjose',
    },

    // Robots
    robots: {
      index: !noindex,
      follow: !nofollow,
      googleBot: {
        index: !noindex,
        follow: !nofollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },

    // Additional metadata
    category: 'Technology',
    classification: 'Quantitative Development and Algorithmic Trading Systems',
    
    // Verification and analytics
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
      yandex: process.env.YANDEX_VERIFICATION,
    },

    // Canonical URL
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export { siteConfig };