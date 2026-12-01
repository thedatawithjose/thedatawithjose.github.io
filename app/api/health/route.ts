import { NextResponse } from 'next/server';

export const dynamic = 'force-static';

export function GET() {
  // GitHub Pages serves this build marker as a static file.
  return NextResponse.json({
    kind: 'static-build',
    builtAt: new Date().toISOString(),
    revision: process.env.NEXT_PUBLIC_APP_VERSION ?? null,
  });
}
