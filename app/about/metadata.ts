import { Metadata } from 'next';
import { generateMetadata } from '../../lib/seo';

export const metadata: Metadata = generateMetadata({
  title: "About Jose Acosta - Quantitative Developer",
  description: "José Acosta, Quantitative Developer at AJ Trading Systems. Python, market data workflows, historical backtesting, and trading automation.",
  keywords: [
    "Jose Acosta",
    "Quantitative Developer Experience",
    "Algorithmic Trading Systems",
    "Backtesting & Validation",
    "Systematic Strategy Development",
    "Automated Execution Systems",
    "Trading Risk Management",
    "Python Quant Developer",
    "About Quantitative Developer"
  ],
  canonical: "/about"
});

export { default } from './page';
