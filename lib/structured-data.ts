import { siteConfig } from './seo';

const personId = `${siteConfig.url}/#person`;

// Esquema principal de la persona/profesional
export function generatePersonSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: siteConfig.author,
    jobTitle: 'Quantitative Developer',
    description: siteConfig.description,
    url: siteConfig.url,
    image: `${siteConfig.url}/images/profile-jose.png`,
    email: siteConfig.social.email,
    sameAs: [
      siteConfig.social.linkedin,
      siteConfig.social.github,
      siteConfig.social.instagram
    ],
    knowsAbout: [
      'Quantitative Development',
      'Algorithmic Trading Systems',
      'Trading Automation',
      'Backtesting and Quantitative Validation',
      'Python',
      'Financial Market Data',
      'Trading APIs',
      'TradingView Pine Script'
    ],
  };
}

// Esquema para el sitio web profesional
export function generateWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${siteConfig.url}/#aj-trading-systems`,
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    logo: `${siteConfig.url}/images/aj-trading-systems.png`,
    image: `${siteConfig.url}/images/profile-jose.png`,
    serviceType: 'Quantitative Development and Algorithmic Trading Systems',
    areaServed: 'Worldwide',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Quantitative Development Services',
      itemListElement: [
        {
          '@type': 'Offer',
          name: 'Algorithmic Trading System Development',
          description: 'Python trading system development and automation, scoped to the project.'
        },
        {
          '@type': 'Offer',
          name: 'Backtesting Infrastructure',
          description: 'Historical backtesting, market data validation, and reproducible research workflows.'
        },
        {
          '@type': 'Offer',
          name: 'Trading API Integrations',
          description: 'Integration with trading APIs according to agreed execution and monitoring requirements.'
        },
        {
          '@type': 'Offer',
          name: 'Strategy Implementation & Research Tooling',
          description: 'Implementation of explicit trading rules and tooling for quantitative validation.'
        }
      ]
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      email: siteConfig.social.email,
      availableLanguage: ['English', 'Spanish']
    }
  };
}

// Esquema para proyectos/portfolio
export function generatePortfolioSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: 'Quantitative Development Portfolio',
    author: {
      '@type': 'Person',
      '@id': personId,
      name: siteConfig.author
    },
    description: 'Portfolio of quantitative development projects for historical backtesting and financial data ingestion.',
    url: `${siteConfig.url}/portfolio`,
    workExample: [
      {
        '@type': 'SoftwareApplication',
        name: 'Mean Reversion OU Research',
        url: `${siteConfig.url}/portfolio/mean-reversion-ou/`,
        description: 'In-sample historical backtest and demo notebook for Ornstein–Uhlenbeck mean-reversion signals.',
        applicationCategory: 'Financial Technology',
        programmingLanguage: 'Python'
      },
      {
        '@type': 'SoftwareApplication',
        name: 'Financial Data Pipeline',
        url: `${siteConfig.url}/portfolio/financial-data-pipeline/`,
        description: 'Bybit spot data extraction, validation and optional PostgreSQL storage.',
        applicationCategory: 'Financial Technology',
        programmingLanguage: ['Python', 'SQL']
      }
    ]
  };
}

// Esquema para artículos/blog
export function generateArticleSchema(article: {
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  url: string;
  image?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    author: {
      '@type': 'Person',
      '@id': personId,
      name: siteConfig.author,
      url: siteConfig.url
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
      logo: {
        '@type': 'ImageObject',
        url: `${siteConfig.url}/images/aj-trading-systems.png`
      }
    },
    datePublished: article.datePublished,
    dateModified: article.dateModified || article.datePublished,
    url: article.url,
    image: article.image ? `${siteConfig.url}${article.image}` : `${siteConfig.url}/images/profile-jose.png`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': article.url
    }
  };
}

// Esquema FAQ para la página de servicios
export function generateFAQSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What quantitative development services do you offer?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'I offer Python trading system development, trading automation, backtesting and quantitative validation, financial data workflows, and trading API integrations.'
        }
      },
      {
        '@type': 'Question',
        name: 'What technologies do you specialize in?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'I work primarily with Python for backtesting, trading automation, and market data workflows. I also work with trading APIs and TradingView Pine Script.'
        }
      },
      {
        '@type': 'Question',
        name: 'Do you build complete trading systems, not just strategies?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Projects can include backtesting, broker integration, risk controls, and monitoring. Live deployment is scoped and verified separately.'
        }
      },
      {
        '@type': 'Question',
        name: 'What is your typical project timeline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Project timelines depend on scope, data availability and technical constraints. Estimates are agreed after discovery.'
        }
      }
    ]
  };
}
