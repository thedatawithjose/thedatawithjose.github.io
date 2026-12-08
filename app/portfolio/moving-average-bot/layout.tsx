import type { ReactNode } from 'react';
import { generateMetadata } from '@/lib/seo';

// Retired project: the page only forwards old links to the portfolio.
export const metadata = generateMetadata({
  title: 'Project moved',
  description: 'This project was retired. See the current portfolio.',
  canonical: '/portfolio/',
  noindex: true,
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
