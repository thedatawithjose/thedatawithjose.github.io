import type { ReactNode } from 'react';
import { generateMetadata } from '@/lib/seo';
import { getProject, projectPath } from '@/lib/projects';

const project = getProject('portfolio-risk-engine');

export const metadata = generateMetadata({
  title: project.title,
  description: project.seoDescription,
  canonical: projectPath(project.slug),
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
