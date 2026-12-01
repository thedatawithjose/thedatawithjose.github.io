import type { Metadata, ResolvingMetadata } from 'next';
import HomePageClient from './HomePageClient';

const title = 'José Acosta — Quantitative Developer | AJ Trading Systems';

export async function generateMetadata(_: PageProps<'/'>, parent: ResolvingMetadata): Promise<Metadata> {
  const { openGraph, twitter } = await parent;

  return {
    title,
    openGraph: { ...openGraph, title },
    twitter: { ...twitter, title },
  };
}

export default function HomePage() {
  return <HomePageClient />;
}
