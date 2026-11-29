import { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Jose Acosta - Quantitative Developer',
    short_name: 'Jose Acosta',
    description: 'Quantitative Developer building robust algorithmic trading systems — from research to execution.',
    start_url: '/',
    display: 'standalone',
    background_color: '#050B14',
    theme_color: '#050B14',
    orientation: 'portrait-primary',
    categories: ['business', 'productivity', 'portfolio'],
    lang: 'en-US',
    icons: [
      {
        src: '/images/aj-trading-systems.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/favicon.ico',
        sizes: '16x16 32x32',
        type: 'image/x-icon',
      },
    ],
  }
}