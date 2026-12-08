import type { MetadataRoute } from 'next';
import { getAllArticleIds } from '../lib/articles';
import { siteConfig } from '../lib/seo';
import { projects, projectPath } from '../lib/projects';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/about/', '/portfolio/', '/services/', '/tools/strategy-validation/', '/contact/', '/blog/', '/privacy-policy/', '/terms-of-service/', ...projects.map(p => projectPath(p.slug)), ...getAllArticleIds().map(({ params }) => `/blog/${params.slug}/`)];
  return paths.map(path => ({ url: new URL(path, siteConfig.url).href }));
}
