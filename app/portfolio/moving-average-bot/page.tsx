import Link from 'next/link';

// Static export has no server redirects: a meta refresh forwards old links.
export default function RetiredProject() {
  return (
    <main className="min-h-screen bg-[#050B14] text-[#E6EDF3] flex items-center justify-center p-8">
      <meta httpEquiv="refresh" content="0; url=/portfolio/" />
      <p className="text-lg">
        This project was retired.{' '}
        <Link href="/portfolio/" className="text-[#00E5A0] underline">
          See the current portfolio
        </Link>
        .
      </p>
    </main>
  );
}
